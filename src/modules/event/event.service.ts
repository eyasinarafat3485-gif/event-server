
import { pool } from "../../db";
import { AppError } from "../../utils/appError";
import type { CreateEventInput } from "./event.interface";

const createEvent = async (
  eventData: CreateEventInput,
  organizerId: number,
) => {
  // Validate request body
  if (
    !eventData ||
    typeof eventData !== "object" ||
    Array.isArray(eventData)
  ) {
    throw new AppError(400, "Invalid request body");
  }

  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
  } = eventData;

  // Validate required text fields
  const textFields = [
    title,
    description,
    category,
    date,
    location,
  ];

  if (
    textFields.some(
      (field) =>
        typeof field !== "string" || field.trim().length === 0,
    )
  ) {
    throw new AppError(400, "All required fields must be provided");
  }

  // Validate seat capacity
  if (!Number.isInteger(total_seats) || total_seats <= 0) {
    throw new AppError(400, "Total seats must be greater than zero");
  }

  // Validate ticket price
  if (
    typeof price !== "number" ||
    !Number.isFinite(price) ||
    price < 0
  ) {
    throw new AppError(400, "Price must be zero or greater");
  }

  // Validate event date
  const eventDate = new Date(date);

  if (Number.isNaN(eventDate.getTime())) {
    throw new AppError(400, "Invalid event date");
  }

  // Validate organizer ID
  if (!Number.isInteger(organizerId) || organizerId <= 0) {
    throw new AppError(401, "Authentication required");
  }

  // Insert event into database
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

export const eventService = {
  createEvent,
};
