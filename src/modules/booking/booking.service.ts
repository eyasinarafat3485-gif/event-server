import { pool } from "../../db";
import { AppError } from "../../utils/appError";
import type { ICreateBookingPayload } from "./booking.interface";

const bookingevent = async (
  payload: ICreateBookingPayload,
  attendeeId: number,
) => {
  // Validate booking payload
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new AppError(400, "Booking information is required");
  }

  const { event_id, tickets_booked } = payload;

  // Validate event ID
  if (!Number.isSafeInteger(event_id) || event_id <= 0) {
    throw new AppError(400, "Invalid event ID");
  }

  // Validate ticket quantity
  if (!Number.isSafeInteger(tickets_booked) || tickets_booked <= 0) {
    throw new AppError(400, "Tickets booked must be a positive integer");
  }

  // Validate authenticated user
  if (!Number.isSafeInteger(attendeeId) || attendeeId <= 0) {
    throw new AppError(401, "Authentication required");
  }

  const client = await pool.connect();
  let transactionStarted = false;

  try {
    // Start transaction
    await client.query("BEGIN");
    transactionStarted = true;

    // Find and lock event
    const eventResult = await client.query(
      `SELECT id, organizer_id, date, available_seats
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [event_id],
    );

    if (eventResult.rows.length === 0) {
      throw new AppError(404, "Event not found");
    }

    const event = eventResult.rows[0];

    // Prevent organizer from booking own event
    if (Number(event.organizer_id) === attendeeId) {
      throw new AppError(403, "You cannot book tickets for your own event");
    }

    // Check event date
    const eventTime = new Date(event.date).getTime();

    if (!Number.isFinite(eventTime) || eventTime <= Date.now()) {
      throw new AppError(
        400,
        "Cannot book tickets for an event that has already started",
      );
    }

    // Check available seats
    const availableSeats = Number(event.available_seats);

    if (availableSeats < tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    // Update available seats
    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1,
           updated_at = NOW()
       WHERE id = $2`,
      [tickets_booked, event_id],
    );

    // Create booking using current event price
    const bookingResult = await client.query(
      `
     INSERT INTO bookings (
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
      price * $3::INTEGER,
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
      updated_at
    `,
      [event_id, attendeeId, tickets_booked],
    );

    // Commit transaction
    await client.query("COMMIT");
    transactionStarted = false;

    return bookingResult.rows[0];
  } catch (error) {
    console.error("CREATE BOOKING DATABASE ERROR:", error);

    if (transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch (rollbackError) {
        console.error("ROLLBACK ERROR:", rollbackError);
      }
    }

    throw error;
  }
};


const fetchUserBookings = async (userId: number) => {
  // authenticated user
  if (!Number.isSafeInteger(userId) || userId <= 0) {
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
  if (!Number.isSafeInteger(bookingId) || bookingId <= 0) {
    throw new AppError(400, "Invalid booking ID");
  }

  if (!Number.isSafeInteger(userId) || userId <= 0) {
    throw new AppError(401, "Authentication required");
  }

  const connection = await pool.connect();
  let transactionStarted = false;

  try {
    await connection.query("BEGIN");
    transactionStarted = true;

    // Find booking
    const {
      rows: [booking],
    } = await connection.query(
      `SELECT id, event_id, attendee_id
       FROM bookings
       WHERE id = $1`,
      [bookingId],
    );

    if (!booking) {
      throw new AppError(404, "Booking not found");
    }

    // Verify booking owner
    if (Number(booking.attendee_id) !== userId) {
      throw new AppError(
        403,
        "You are not allowed to cancel this booking",
      );
    }

    // Lock related event first
    const {
      rows: [event],
    } = await connection.query(
      `SELECT id, date
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [booking.event_id],
    );

    if (!event) {
      throw new AppError(404, "Event not found");
    }

    const {
      rows: [currentBooking],
    } = await connection.query(
      `SELECT id, event_id, attendee_id, tickets_booked, status
       FROM bookings
       WHERE id = $1
       FOR UPDATE`,
      [bookingId],
    );

    if (!currentBooking) {
      throw new AppError(404, "Booking not found");
    }

    if (Number(currentBooking.attendee_id) !== userId) {
      throw new AppError(
        403,
        "You are not allowed to cancel this booking",
      );
    }

    if (currentBooking.status === "cancelled") {
      throw new AppError(409, "Booking has already been cancelled");
    }

    // Check event date
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(
        400,
        "Cannot cancel booking after the event has started",
      );
    }

    // Update booking status
    const {
      rows: [cancelledBooking],
    } = await connection.query(
      `UPDATE bookings
       SET status = $1,
           updated_at = NOW()
       WHERE id = $2
       RETURNING *`,
      ["cancelled", bookingId],
    );

    // Restore available seats
    await connection.query(
      `UPDATE events
       SET available_seats = available_seats + $1,
           updated_at = NOW()
       WHERE id = $2`,
      [currentBooking.tickets_booked, currentBooking.event_id],
    );

    await connection.query("COMMIT");
    transactionStarted = false;

    return cancelledBooking;
  } catch (error) {
    if (transactionStarted) {
      try {
        await connection.query("ROLLBACK");
      } catch {
        // Preserve original error
      }
    }

    throw error;
  } finally {
    connection.release();
  }
};


export const bookingService = {
  bookingevent,
  fetchUserBookings,
  cancelBooking,
};
