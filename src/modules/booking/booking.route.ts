
import { Router } from "express";
import { bookingController } from "./booking.controller";
import { authentication } from "../../middleware/auth.middleware";

const router = Router();

router.post(
  "/",
  authentication,
  bookingController.createBooking
);

router.get(
  "/",
  authentication,
  bookingController.myBookingsGet
);

router.patch(
  "/:id/cancel",
  authentication,
  bookingController.cancelBooking,
);

export const bookingRoute = router;
