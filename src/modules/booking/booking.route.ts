
import { Router } from "express";
import { bookingController } from "./booking.controller";
import { authentication } from "../../middleware/auth.middleware";

const router = Router();

router.post(
  "/",
  authentication,
  bookingController.eventBooking
);

router.get(
  "/",
  authentication,
  bookingController.myBookingsGet
);

router.patch(
  "/:id/cancel",
  authentication,
  bookingController.bookingCancel,
);

export const bookingRoute = router;
