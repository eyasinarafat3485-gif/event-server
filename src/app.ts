import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import authRoutes from "./modules/auth/auth.route.js";
import { globalErrorHandler } from "./middleware/error.middleware.js";
import { eventRoute } from "./modules/event/event.route.js";
import { bookingRoute } from "./modules/booking/booking.route.js";
const app: Application = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoute);
app.use("/api/v1/bookings", bookingRoute);

app.get("/", (req: Request, res: Response) => {
  // console.log(req);
  res.status(200).json({
    success: true,
    message: "This is root route",
    author: "Eyasin Arafat",
  });
});

app.use(globalErrorHandler);

export default app;