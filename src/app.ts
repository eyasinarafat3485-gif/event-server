import express, {
  type Application,
  type Request,
  type Response,
} from "express";
const app: Application = express();

app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));


app.get("/", (req: Request, res: Response) => {
  // console.log(req);
  res.status(200).json({
    success: true,
    message: "This is root route",
    author: "Eyasin Arafat",
  });
});

export default app;