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
  let query = `SELECT * FROM events ORDER BY created_at DESC`;
  let values: string[] = [];

  if (search) {
    query = `
        SELECT * FROM events
        WHERE title ILIKE $1 OR description ILIKE $1
        ORDER BY created_at DESC
        `;
    values = [`%${search}%`];
  }
  const { rows } = await pool.query(query, values);
  return rows;
};

const getEventById = async (id: number) => {
  if (!Number.isInteger(id) || id <= 0) {
    throw new AppError(400, "Invalid event ID");
  }

  const { rows } = await pool.query(
    `SELECT
       e.*,
       json_build_object(
         'id', u.id,
         'name', u.name,
         'email', u.email
       ) AS organizer
     FROM events e
     JOIN users u ON e.organizer_id = u.id
     WHERE e.id = $1`,
    [id],
  );

  if (rows.length === 0) {
    throw new AppError(404, "Event not found");
  }

  return rows[0];
};

export const eventService = {
  createEvent,
  getAllEvents,
  getEventById,
};
