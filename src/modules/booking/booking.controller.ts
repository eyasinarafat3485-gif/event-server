import type { Request, Response, NextFunction } from "express";
import { bookingService } from "./booking.service";
import { AppError } from "../../utils/appError";

const eventBooking = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    // Get authenticated user ID
    const attendeeId = Number(req.user!.id);

    if (!Number.isSafeInteger(attendeeId) || attendeeId <= 0) {
      throw new AppError(401, "Authentication required");
    }

    // Create booking
    const bookingData = await bookingService.bookingevent(req.body, attendeeId);

    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: bookingData,
    });
  } catch (error) {
    next(error);
  }
};

const myBookingsGet = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = Number(req.user!.id);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      throw new AppError(401, "Authentication required");
    }

    const bookings = await bookingService.fetchUserBookings(userId);

    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: bookings,
    });
  } catch (error) {
    next(error);
  }
};

const bookingCancel = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = req.params;

    // Validate booking ID
    if (typeof id !== "string" || !/^[1-9]\d*$/.test(id)) {
      throw new AppError(400, "Invalid booking ID");
    }

    const bookingId = Number(id);

    if (!Number.isSafeInteger(bookingId)) {
      throw new AppError(400, "Invalid booking ID");
    }

    // Validate authenticated user ID
    const userId = Number(req.user!.id);

    if (!Number.isSafeInteger(userId) || userId <= 0) {
      throw new AppError(401, "Authentication required");
    }

    const result = await bookingService.cancelBooking(
      bookingId,
      userId,
    );

    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const bookingController = {
  eventBooking,
  myBookingsGet,
  bookingCancel,
};
