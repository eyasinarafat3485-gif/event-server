import { Router } from "express";
import { authentication } from "../../middleware/auth.middleware";
import { authorize } from "../../middleware/authorize.middleware";
import { eventController } from "./event.controller";

const router = Router();

router.post(
  "/",
  authentication,
  authorize("organizer"),
  eventController.createEvent,
);

router.get("/", eventController.getAllEvents);
router.get("/:id", eventController.getEventById);
router.patch(
  "/:id",
  authentication,
  eventController.updateEvent
);

router.delete(
  "/:id",
  authentication,
  eventController.deleteEvent
);

export const eventRoute = router;
