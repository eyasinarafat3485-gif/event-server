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

  const eventResult = await pool.query(
    `SELECT * FROM events WHERE id = $1`,
    [id],
  );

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
  payload: unknown
) => {
  if (!Number.isInteger(eventId) || eventId <= 0) {
    throw new AppError(400, "Invalid event ID");
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // 1. Find the event
    const eventResult = await client.query(
      "SELECT * FROM events WHERE id = $1 FOR UPDATE",
      [eventId]
    );

    if (eventResult.rows.length === 0) {
      throw new AppError(404, "Event not found");
    }

    const event = eventResult.rows[0];

    // 2. Check user role and ownership
    if (userRole !== "organizer") {
      throw new AppError(403, "Only organizers can update events");
    }

    if (Number(event.organizer_id) !== organizerId) {
      throw new AppError(
        403,
        "You are not authorized to update this event"
      );
    }

    // 3. Check request body
    if (
      payload === null ||
      typeof payload !== "object" ||
      Array.isArray(payload)
    ) {
      throw new AppError(400, "Request body is required");
    }

    const data = payload as Record<string, unknown>;
    const fields = Object.keys(data);

    if (fields.length === 0) {
      throw new AppError(400, "At least one field is required");
    }

    // 4. Check allowed fields
    const allowedFields = [
      "title",
      "description",
      "category",
      "date",
      "location",
      "total_seats",
      "price"
    ];

    for (const field of fields) {
      if (!allowedFields.includes(field)) {
        throw new AppError(400, `Invalid update field: ${field}`);
      }

      if (data[field] === null) {
        throw new AppError(400, `${field} cannot be null`);
      }
    }

    // 5. Get updated text values
    const title =
      data.title !== undefined ? data.title : event.title;

    const description =
      data.description !== undefined
        ? data.description
        : event.description;

    const category =
      data.category !== undefined
        ? data.category
        : event.category;

    const location =
      data.location !== undefined
        ? data.location
        : event.location;

    // 6. Validate text fields
    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof description !== "string" ||
      !description.trim() ||
      typeof category !== "string" ||
      !category.trim() ||
      typeof location !== "string" ||
      !location.trim()
    ) {
      throw new AppError(400, "Invalid or empty text field");
    }

    // 7. Validate event date
    let eventDate = event.date;

    if (data.date !== undefined) {
      if (
        typeof data.date !== "string" ||
        Number.isNaN(Date.parse(data.date))
      ) {
        throw new AppError(400, "Invalid event date");
      }

      eventDate = new Date(data.date).toISOString();
    }

    // 8. Validate ticket price
    const priceValue =
      data.price !== undefined ? data.price : event.price;

    const priceNumber = Number(priceValue);

    if (
      (data.price !== undefined && typeof data.price !== "number") ||
      !Number.isFinite(priceNumber) ||
      priceNumber <= 0
    ) {
      throw new AppError(400, "Price must be greater than 0");
    }

    // 9. Validate total seats
    const totalSeats =
      data.total_seats !== undefined
        ? data.total_seats
        : Number(event.total_seats);

    if (
      typeof totalSeats !== "number" ||
      !Number.isInteger(totalSeats) ||
      totalSeats <= 0
    ) {
      throw new AppError(
        400,
        "Total seats must be a positive integer"
      );
    }

    // 10. Calculate available seats
    let availableSeats = Number(event.available_seats);

    if (data.total_seats !== undefined) {
      const bookingResult = await client.query(
        `SELECT COALESCE(SUM(tickets_booked), 0) AS sold_tickets
         FROM bookings
         WHERE event_id = $1 AND status = $2`,
        [eventId, "confirmed"]
      );

      const soldTickets = Number(
        bookingResult.rows[0].sold_tickets
      );

      if (totalSeats < soldTickets) {
        throw new AppError(
          400,
          "Total seats cannot be less than tickets already sold"
        );
      }

      availableSeats = totalSeats - soldTickets;
    }

    // 11. Save updated event
    const result = await client.query(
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
        title,
        description,
        category,
        eventDate,
        location,
        totalSeats,
        availableSeats,
        priceValue,
        eventId
      ]
    );

    await client.query("COMMIT");

    return result.rows[0];

  } catch (error) {
    await client.query("ROLLBACK");
    throw error;

  } finally {
    client.release();
  }
};

const deleteEvent = async (
  eventId: number,
  organizerId: number,
  userRole: string
) => {
  if (!Number.isInteger(eventId) || eventId <= 0) {
    throw new AppError(400, "Invalid event ID");
  }

  const client = await pool.connect();
  let isTransactionActive = false;

  try {
    await client.query("BEGIN");
    isTransactionActive = true;

    // 1. Locate the event and lock it
    const event = await client.query(
      `SELECT id, organizer_id
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [eventId]
    );

    if (event.rowCount === 0) {
      throw new AppError(404, "Event not found");
    }

    // 2. Verify organizer permission
    if (userRole !== "organizer") {
      throw new AppError(
        403,
        "Only organizers can delete events"
      );
    }

    // 3. Verify event ownership
    const ownerId = Number(event.rows[0].organizer_id);

    if (ownerId !== organizerId) {
      throw new AppError(
        403,
        "You are not authorized to delete this event"
      );
    }

    // 4. Check whether any confirmed booking exists
    const hasConfirmedBooking = await client.query(
      `SELECT EXISTS (
        SELECT 1
        FROM bookings
        WHERE event_id = $1
        AND status = 'confirmed'
      ) AS has_booking`,
      [eventId]
    );

    if (hasConfirmedBooking.rows[0].has_booking) {
      throw new AppError(
        400,
        "Cannot delete event because confirmed bookings exist"
      );
    }

    // 5. Remove the event
    const deletedEvent = await client.query(
      `DELETE FROM events
       WHERE id = $1
       RETURNING id`,
      [eventId]
    );

    if (deletedEvent.rowCount === 0) {
      throw new AppError(404, "Event not found");
    }

    await client.query("COMMIT");
    isTransactionActive = false;

    return null;

  } catch (error) {
    if (isTransactionActive) {
      await client.query("ROLLBACK");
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
  deleteEvent
};
