
import { Router } from "express";
import { bookingController } from "./booking.controller";
import { authenticate } from "../../middleware/auth.middleware";

const router = Router();

router.post(
  "/",
  authenticate,
  bookingController.createBooking
);

router.get(
  "/",
  authenticate,
  bookingController.myBookingsGet
);

router.patch(
  "/:id/cancel",
  authenticate,
  bookingController.cancelBooking,
);

export const bookingRoute = router;
