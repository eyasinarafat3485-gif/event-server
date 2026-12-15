import type { Request, Response, NextFunction } from "express";
import { bookingService } from "./booking.service";
import { AppError } from "../../utils/appError";

const createBooking = async (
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

const myBookingsGet = async (req: Request, res: Response) => {
  try {
    const userId = req.user!.id;

    const bookings = await bookingService.fetchUserBookings(userId);

    res.status(200).json({
      success: true,
      message: "Bookings retrieved successfully",
      data: bookings,
    });
  } catch (error: any) {
    console.log("GET BOOKINGS ERROR:", error);

    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Internal Server Error",
    });
  }
};

const cancelBooking = async (req: Request, res: Response) => {
  try {
    const bookingId = Number(req.params.id);
    const userId = req.user!.id;

    const result = await bookingService.cancelBooking(bookingId, userId);

    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result,
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode ? error.message : "Internal Server Error",
    });
  }
};

export const bookingController = {
  eventBooking: createBooking,
  myBookingsGet,
  bookingCancel: cancelBooking,
};
