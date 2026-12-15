import type { Request, Response, NextFunction } from "express";
import { eventService } from "./event.service";
import { AppError } from "../../utils/appError";

const eventCreate = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const eventData = req.body;
    const userId = req.user!.id;

    const createdEvent = await eventService.createEvent(
      eventData,
      userId,
    );

    res.status(201).json({
      success: true,
      message: "Event created successfully",
      data: createdEvent,
    });
  } catch (err) {
    next(err);
  }
};

const allEventsGet = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const queryValue = req.query.search;

    const searchTerm =
      typeof queryValue === "string" ? queryValue : undefined;

    const eventList = await eventService.getAllEvents(searchTerm);

    res.status(200).json({
      success: true,
      message: "Events retrieved successfully",
      data: eventList,
    });
  } catch (err) {
    next(err);
  }
};

const eventGetById = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = req.params;

    if (typeof id !== "string" || !/^[1-9]\d*$/.test(id)) {
      throw new AppError(400, "Invalid event ID");
    }

    const eventId = Number(id);

    if (!Number.isSafeInteger(eventId)) {
      throw new AppError(400, "Invalid event ID");
    }

    const eventData = await eventService.getEventById(eventId);

    res.status(200).json({
      success: true,
      message: "Event retrieved successfully",
      data: eventData,
    });
  } catch (err) {
    next(err);
  }
};

const eventUpdate = async (req: Request, res: Response) => {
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

const eventDelete = async (req: Request, res: Response) => {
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
  eventCreate,
  allEventsGet,
  eventGetById,
  eventUpdate,
  eventDelete
};
