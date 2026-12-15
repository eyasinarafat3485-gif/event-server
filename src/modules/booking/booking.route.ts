
import { Router } from "express";
import { bookingController } from "./booking.controller";
import { authenticate } from "../../middleware/auth.middleware";

const router = Router();

router.post(
  "/",
  authenticate,
  bookingController.createBooking
);

export const bookingRoute = router;
