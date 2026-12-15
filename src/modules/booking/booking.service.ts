import { pool } from "../../db";
import { AppError } from "../../utils/appError";
import type { ICreateBookingPayload } from "./booking.interface";

const createBooking = async (
  payload: ICreateBookingPayload,
  attendeeId: number,
) => {
  // Step 1: Validate booking information
  if (!payload || typeof payload !== "object") {
    throw new AppError(400, "Booking information is required");
  }

  const { event_id, tickets_booked } = payload;

  if (!Number.isInteger(event_id) || event_id <= 0) {
    throw new AppError(400, "Invalid event ID");
  }

  if (!Number.isInteger(tickets_booked) || tickets_booked <= 0) {
    throw new AppError(400, "Tickets booked must be a positive integer");
  }

  if (!Number.isInteger(attendeeId) || attendeeId <= 0) {
    throw new AppError(401, "Authentication required");
  }

  const client = await pool.connect();

  try {
    // Step 2: Start database transaction
    await client.query("BEGIN");

    // Step 3: Find and lock the requested event
    const eventQuery = await client.query(
      `SELECT id, organizer_id, date, available_seats
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [event_id],
    );

    const event = eventQuery.rows[0];

    // Step 4: Check event existence
    if (!event) {
      throw new AppError(404, "Event not found");
    }

    // Step 5: Prevent organizer from booking own event
    if (Number(event.organizer_id) === attendeeId) {
      throw new AppError(403, "You cannot book tickets for your own event");
    }

    // Step 6: Check whether event has already started
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(
        400,
        "Cannot book tickets for an event that has already started",
      );
    }

    // Step 7: Check seat availability
    if (Number(event.available_seats) < tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    // Step 8: Reserve the requested seats
    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1,
           updated_at = NOW()
       WHERE id = $2`,
      [tickets_booked, event_id],
    );

    // Step 9: Insert booking and calculate price in PostgreSQL
    const bookingQuery = await client.query(
      `INSERT INTO bookings (
         event_id,
         attendee_id,
         tickets_booked,
         total_price,
         status
      )
      SELECT
        id,
        $2,
        $3::INTEGER,
        price * $3::NUMERIC,
        'confirmed'
      FROM events
      WHERE id = $1
       RETURNING
         id,
         event_id,
         attendee_id,
         tickets_booked,
         total_price,
         status,
         created_at,
         updated_at`,
      [event_id, attendeeId, tickets_booked],
    );

    // Step 10: Save both database changes
    await client.query("COMMIT");

    return bookingQuery.rows[0];
  } catch (error) {
    // Undo all changes if anything fails
    try {
      await client.query("ROLLBACK");
    } catch {
      // Preserve the original error
    }

    throw error;
  } finally {
    client.release();
  }
};

const fetchUserBookings = async (userId: number) => {
  if (!Number.isInteger(userId) || userId <= 0) {
    throw new AppError(401, "Authentication required");
  }

  const { rows } = await pool.query(
    `SELECT
       b.id,
       b.event_id,
       b.attendee_id,
       b.tickets_booked,
       b.total_price,
       b.status,
       b.created_at,
       b.updated_at,
       jsonb_build_object(
         'id', e.id,
         'title', e.title,
         'date', e.date,
         'location', e.location
       ) AS event
     FROM bookings b
     JOIN events e
       ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [userId],
  );

  return rows;
};


const cancelBooking = async (bookingId: number, userId: number) => {
  if (!Number.isSafeInteger(bookingId) || bookingId < 1) {
    throw new AppError(400, "Invalid booking ID");
  }

  if (!Number.isSafeInteger(userId) || userId < 1) {
    throw new AppError(401, "Authentication required");
  }

  const connection = await pool.connect();

  try {
    await connection.query("BEGIN");

    // Find the booking and verify its owner
    const { rows: [booking] } = await connection.query(
      `SELECT id, event_id, attendee_id, tickets_booked, status
       FROM bookings
       WHERE id = $1`,
      [bookingId],
    );

    if (!booking) {
      throw new AppError(404, "Booking not found");
    }

    if (Number(booking.attendee_id) !== userId) {
      throw new AppError(403, "You are not allowed to cancel this booking");
    }

    // Lock the booking before changing its status
    const lockedBooking = await connection.query(
      `SELECT id, event_id, tickets_booked, status
       FROM bookings
       WHERE id = $1
       FOR UPDATE`,
      [bookingId],
    );

    const currentBooking = lockedBooking.rows[0];

    if (currentBooking.status === "cancelled") {
      throw new AppError(409, "Booking has already been cancelled");
    }

    // Lock the related event and check its date
    const { rows: [event] } = await connection.query(
      `SELECT id, date
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [currentBooking.event_id],
    );

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "Cannot cancel booking after the event has started");
    }

    // Cancel the booking
    const { rows: [cancelledBooking] } = await connection.query(
      `UPDATE bookings
       SET status = $1,
           updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      ["cancelled", bookingId],
    );

    // Return the booked tickets to the event
    await connection.query(
      `UPDATE events
       SET available_seats = available_seats + $1,
           updated_at = NOW()
       WHERE id = $2`,
      [currentBooking.tickets_booked, currentBooking.event_id],
    );

    await connection.query("COMMIT");

    return cancelledBooking;
  } catch (error) {
    try {
      await connection.query("ROLLBACK");
    } catch {
      // Keep the original error
    }

    throw error;
  } finally {
    connection.release();
  }
};


export const bookingService = {
  createBooking,
  fetchUserBookings,
  cancelBooking
};
