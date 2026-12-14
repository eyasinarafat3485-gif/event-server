import type { Request, Response } from "express";
import { eventService } from "./event.service";
import { AppError } from "../../utils/appError";
import type { IUpdateEventPayload } from "./event.interface";

const createEvent = async (req: Request, res: Response) => {
  try {
    const organizerId = req.user!.id;
    const newEvent = await eventService.createEvent(req.body, organizerId);

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: newEvent,
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Internal Server Error",
    });
  }
};

const getAllEvents = async (req: Request, res: Response) => {
  try {
    const search = req.query.search;

    const events = await eventService.getAllEvents(
      typeof search === "string" ? search : undefined,
    );

    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: events,
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Internal Server Error",
    });
  }
};

const getEventById = async (req: Request, res: Response) => {
  try {
    const rawId = req.params.id;

    if (typeof rawId !== "string" || !/^[1-9]\d*$/.test(rawId)) {
      throw new AppError(400, "Invalid event ID");
    }

    const eventId = Number(rawId);

    if (!Number.isSafeInteger(eventId)) {
      throw new AppError(400, "Invalid event ID");
    }

    const event = await eventService.getEventById(eventId);

    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: event,
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Internal Server Error",
    });
  }
};

const updateEvent = async (req: Request, res: Response) => {
  try {
    const eventId = Number(req.params.id);

    if (!Number.isInteger(eventId) || eventId <= 0) {
      throw new AppError(400, "Invalid event ID");
    }

    const organizerId = Number(req.user!.id);

    const result = await eventService.updateEvent(
      eventId,
      organizerId,
      req.user!.role,
      req.body,
    );

    res.status(200).json({
      success: true,
      message: "Event updated successfully",
      data: result,
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Internal Server Error",
    });
  }
};

const deleteEvent = async (req: Request, res: Response) => {
  try {
    const eventId = Number(req.params.id);

    if (!Number.isInteger(eventId) || eventId <= 0) {
      throw new AppError(400, "Invalid event ID");
    }

    const organizerId = Number(req.user!.id);

    await eventService.deleteEvent(
      eventId,
      organizerId,
      req.user!.role
    );

    res.status(200).json({
      success: true,
      message: "Event deleted successfully",
      data: null
    });

  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Internal Server Error",
    });
  }
};

export const eventController = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent
};
