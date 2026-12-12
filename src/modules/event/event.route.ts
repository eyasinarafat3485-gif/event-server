import { Router } from "express";
import { authenticate } from "../../middleware/auth.middleware";
import { authorize } from "../../middleware/authorize.middleware";
import { eventController } from "./event.controller";

const router = Router();

router.post(
  "/",
  authenticate,
  authorize("organizer"),
  eventController.createEvent,
);

router.get("/", eventController.getAllEvents)

export const eventRoute = router;
