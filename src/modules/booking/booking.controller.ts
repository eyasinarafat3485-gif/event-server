import type { Request, Response } from "express";
import { bookingService } from "./booking.service";

const createBooking = async (req: Request, res: Response) => {
  try {
    const attendeeId = req.user!.id;

    const result = await bookingService.createBooking(
      req.body,
      attendeeId
    );

    res.status(201).json({
      success: true,
      message: "Tickets booked successfully",
      data: result,
    });
  } catch (error: any) {
  console.log("BOOKING ERROR:", error);

  res.status(error.statusCode || 500).json({
    success: false,
    message: error.statusCode
      ? error.message
      : "Internal Server Error"
  });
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
      message: error.statusCode
        ? error.message
        : "Internal Server Error",
    });
  }
};


const cancelBooking = async (req: Request, res: Response) => {
  try {
    const bookingId = Number(req.params.id);
    const userId = req.user!.id;

    const result = await bookingService.cancelBooking(
      bookingId,
      userId,
    );

    res.status(200).json({
      success: true,
      message: "Booking cancelled successfully",
      data: result,
    });
  } catch (error: any) {
    res.status(error.statusCode || 500).json({
      success: false,
      message: error.statusCode
        ? error.message
        : "Internal Server Error",
    });
  }
};


export const bookingController = {
  createBooking,
  myBookingsGet,
  cancelBooking
};
