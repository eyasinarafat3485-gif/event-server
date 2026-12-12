import type { Request, Response } from "express";
import { eventService } from "./event.service";

const createEvent = async (req: Request, res: Response) => {
  const organizerId = req.user!.id;

  const newEvent = await eventService.createEvent(req.body, organizerId);

  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: newEvent,
  });
};

const getAllEvents = async (req: Request, res: Response) => {
  const search =
    typeof req.query.search === "string" ? req.query.search : undefined;

  const events = await eventService.getAllEvents(search);
  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: events,
  });
};

const getEventById = async (req: Request, res: Response) => {
  const eventId = Number(req.params.id);

  const event = await eventService.getEventById(eventId);

  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: event,
  });
};

export const eventController = {
  createEvent,
  getAllEvents,
  getEventById
};
