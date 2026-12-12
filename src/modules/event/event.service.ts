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


export const eventService = {
  createEvent,
  getAllEvents,
  getEventById,
};
