import { Router } from "express";
import { authentication } from "../../middleware/auth.middleware";
import { authorize } from "../../middleware/authorize.middleware";
import { eventController } from "./event.controller";

const router = Router();

router.post(
  "/",
  authentication,
  authorize("organizer"),
  eventController.eventCreate,
);

router.get("/", eventController.allEventsGet);
router.get("/:id", eventController.eventGetById);
router.patch(
  "/:id",
  authentication,
  eventController.eventUpdate
);

router.delete(
  "/:id",
  authentication,
  eventController.eventDelete
);

export const eventRoute = router;
