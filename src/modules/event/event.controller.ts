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

export const eventController = {
  createEvent,
};
