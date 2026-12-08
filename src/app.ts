import express, {
  type Application,
  type Request,
  type Response,
} from "express";
import authRoutes from "./modules/auth/auth.route.js";
import { globalErrorHandler } from "./middleware/error.middleware.js";
const app: Application = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));


app.use("/api/v1/auth", authRoutes);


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