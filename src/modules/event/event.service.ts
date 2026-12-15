import { pool } from "../../db";
import { AppError } from "../../utils/appError";
import type { CreateEventInput } from "./event.interface";

const createEvent = async (
  eventData: CreateEventInput,
  organizerId: number,
) => {
  if (!eventData || typeof eventData !== "object" || Array.isArray(eventData)) {
    throw new AppError(400, "Invalid request body");
  }

  const { title, description, category, date, location, total_seats, price } =
    eventData;

  const textFields = [title, description, category, date, location];

  if (
    textFields.some(
      (field) => typeof field !== "string" || field.trim().length === 0,
    )
  ) {
    throw new AppError(400, "All required fields must be provided");
  }

  if (!Number.isInteger(total_seats) || total_seats <= 0) {
    throw new AppError(400, "Total seats must be greater than zero");
  }

  if (typeof price !== "number" || !Number.isFinite(price) || price < 0) {
    throw new AppError(400, "Price must be zero or greater");
  }

  const eventDate = new Date(date);

  if (Number.isNaN(eventDate.getTime())) {
    throw new AppError(400, "Invalid event date");
  }

  if (!Number.isInteger(organizerId) || organizerId <= 0) {
    throw new AppError(401, "Authentication required");
  }

  const { rows } = await pool.query(
    `INSERT INTO events (
      title,
      description,
      category,
      date,
      location,
      total_seats,
      available_seats,
      price,
      organizer_id
    )
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
    RETURNING *`,
    [
      title.trim(),
      description.trim(),
      category.trim(),
      eventDate.toISOString(),
      location.trim(),
      total_seats,
      total_seats,
      price,
      organizerId,
    ],
  );

  return rows[0];
};

const getAllEvents = async (search?: string) => {
  const searchTerm = search?.trim();

  const query = searchTerm
    ? {
        text: `
          SELECT *
          FROM events
          WHERE title ILIKE $1
             OR description ILIKE $1
          ORDER BY created_at DESC
        `,
        values: [`%${searchTerm}%`],
      }
    : {
        text: `
          SELECT *
          FROM events
          ORDER BY created_at DESC
        `,
        values: [],
      };

  const result = await pool.query(query.text, query.values);

  return result.rows;
};

const getEventById = async (id: number) => {
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new AppError(400, "Invalid event ID");
  }

  const eventResult = await pool.query(`SELECT * FROM events WHERE id = $1`, [
    id,
  ]);

  if (eventResult.rowCount === 0) {
    throw new AppError(404, "Event not found");
  }

  const event = eventResult.rows[0];

  const organizerResult = await pool.query(
    `SELECT id, name, email FROM users WHERE id = $1`,
    [event.organizer_id],
  );

  const organizer = organizerResult.rows[0];

  return {
    ...event,
    organizer: {
      id: organizer.id,
      name: organizer.name,
      email: organizer.email,
    },
  };
};


const updateEvent = async (
  eventId: number,
  organizerId: number,
  userRole: string,
  payload: unknown,
) => {
  // Validate IDs
  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    throw new AppError(400, "Invalid event ID");
  }

  if (!Number.isSafeInteger(organizerId) || organizerId <= 0) {
    throw new AppError(401, "Authentication required");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Find event and lock the row
    const eventResult = await client.query(
      `SELECT * FROM events WHERE id = $1 FOR UPDATE`,
      [eventId],
    );

    if (eventResult.rows.length === 0) {
      throw new AppError(404, "Event not found");
    }

    const currentEvent = eventResult.rows[0];

    // Check organizer permission
    if (userRole !== "organizer") {
      throw new AppError(403, "Only organizers can update events");
    }

    if (Number(currentEvent.organizer_id) !== organizerId) {
      throw new AppError(403, "You are not authorized to update this event");
    }

    // Validate request body
    if (
      !payload ||
      typeof payload !== "object" ||
      Array.isArray(payload)
    ) {
      throw new AppError(400, "Request body is required");
    }

    const changes = payload as Record<string, unknown>;
    const submittedKeys = Object.keys(changes);

    if (submittedKeys.length === 0) {
      throw new AppError(400, "At least one field is required");
    }

    // Allowed update fields
    const permittedKeys = new Set([
      "title",
      "description",
      "category",
      "date",
      "location",
      "total_seats",
      "price",
    ]);

    for (const key of submittedKeys) {
      if (!permittedKeys.has(key)) {
        throw new AppError(400, `Invalid update field: ${key}`);
      }

      if (changes[key] === null) {
        throw new AppError(400, `${key} cannot be null`);
      }
    }

    // Prepare text values
    const title = changes.title ?? currentEvent.title;
    const description = changes.description ?? currentEvent.description;
    const category = changes.category ?? currentEvent.category;
    const location = changes.location ?? currentEvent.location;

    // Validate text fields
    const textValues = [title, description, category, location];

    if (
      textValues.some(
        (value) => typeof value !== "string" || !value.trim(),
      )
    ) {
      throw new AppError(400, "Invalid or empty text field");
    }

    // Validate event date
    let eventDate = currentEvent.date;

    if (changes.date !== undefined) {
      if (
        typeof changes.date !== "string" ||
        !changes.date.trim() ||
        Number.isNaN(new Date(changes.date).getTime())
      ) {
        throw new AppError(400, "Invalid event date");
      }

      eventDate = new Date(changes.date).toISOString();
    }

    // Validate ticket price
    const priceValue =
      changes.price !== undefined
        ? changes.price
        : currentEvent.price;

    const updatedPrice = Number(priceValue);

    if (
      (changes.price !== undefined && typeof changes.price !== "number") ||
      !Number.isFinite(updatedPrice) ||
      updatedPrice < 0
    ) {
      throw new AppError(400, "Price must be zero or greater");
    }

    // Validate total seats
    const updatedTotalSeats =
      changes.total_seats !== undefined
        ? changes.total_seats
        : Number(currentEvent.total_seats);

    if (
      typeof updatedTotalSeats !== "number" ||
      !Number.isSafeInteger(updatedTotalSeats) ||
      updatedTotalSeats <= 0
    ) {
      throw new AppError(400, "Total seats must be a positive integer");
    }

    // Keep available seats unchanged unless total seats are updated
    let updatedAvailableSeats = Number(currentEvent.available_seats);

    if (changes.total_seats !== undefined) {
      const confirmedBookings = await client.query(
        `SELECT COALESCE(SUM(tickets_booked), 0) AS sold_tickets
         FROM bookings
         WHERE event_id = $1 AND status = $2`,
        [eventId, "confirmed"],
      );

      const soldTickets = Number(
        confirmedBookings.rows[0].sold_tickets,
      );

      if (updatedTotalSeats < soldTickets) {
        throw new AppError(
          400,
          "Total seats cannot be less than tickets already sold",
        );
      }

      updatedAvailableSeats = updatedTotalSeats - soldTickets;
    }

    // Update event
    const updatedResult = await client.query(
      `UPDATE events
       SET title = $1,
           description = $2,
           category = $3,
           date = $4,
           location = $5,
           total_seats = $6,
           available_seats = $7,
           price = $8,
           updated_at = NOW()
       WHERE id = $9
       RETURNING *`,
      [
        title.trim(),
        description.trim(),
        category.trim(),
        eventDate,
        location.trim(),
        updatedTotalSeats,
        updatedAvailableSeats,
        updatedPrice,
        eventId,
      ],
    );

    await client.query("COMMIT");

    return updatedResult.rows[0];
  } catch (error) {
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


const deleteEvent = async (
  eventId: number,
  organizerId: number,
  userRole: string,
) => {
  // Validate event ID
  if (!Number.isSafeInteger(eventId) || eventId <= 0) {
    throw new AppError(400, "Invalid event ID");
  }

  // Validate authenticated user ID
  if (!Number.isSafeInteger(organizerId) || organizerId <= 0) {
    throw new AppError(401, "Authentication required");
  }

  const client = await pool.connect();
  let transactionStarted = false;

  try {
    await client.query("BEGIN");
    transactionStarted = true;

    // Find the event and lock its row
    const eventResult = await client.query(
      `SELECT organizer_id
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [eventId],
    );

    // Check event existence first
    if (eventResult.rows.length === 0) {
      throw new AppError(404, "Event not found");
    }

    // Verify user role
    if (userRole !== "organizer") {
      throw new AppError(403, "Only organizers can delete events");
    }

    // Verify event ownership
    const eventOwnerId = Number(eventResult.rows[0].organizer_id);

    if (eventOwnerId !== organizerId) {
      throw new AppError(403, "You are not authorized to delete this event");
    }

    // Check for confirmed bookings
    const bookingCheck = await client.query(
      `SELECT EXISTS (
         SELECT 1
         FROM bookings
         WHERE event_id = $1
           AND status = $2
       ) AS has_confirmed_booking`,
      [eventId, "confirmed"],
    );

    const hasConfirmedBooking =
      bookingCheck.rows[0].has_confirmed_booking;

    if (hasConfirmedBooking) {
      throw new AppError(
        400,
        "Cannot delete event because confirmed bookings exist",
      );
    }

    // Delete the event
    // Cancelled bookings will be removed by ON DELETE CASCADE
    const deleteResult = await client.query(
      `DELETE FROM events
       WHERE id = $1
       RETURNING id`,
      [eventId],
    );

    if (deleteResult.rows.length === 0) {
      throw new AppError(404, "Event not found");
    }

    await client.query("COMMIT");
    transactionStarted = false;

    return null;
  } catch (error) {
    if (transactionStarted) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Preserve the original error
      }
    }

    throw error;
  } finally {
    client.release();
  }
};


export const eventService = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
