import express, {
    type Application,
    type Request,
    type Response,
} from "express";
import { Pool } from "pg"
const app: Application = express()
const port = 5000


app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({ extended: true }));


const pool = new Pool({
    connectionString: "postgresql://neondb_owner:npg_08bekwgQyKJG@ep-empty-mountain-biopo2cc-pooler.c-5.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
})
console.log(pool);
app.get("/", (req: Request, res: Response) => {
    // console.log(req);
    res.status(200).json({
        success: true,
        message: "This is root route",
        author: "Eyasin Arafat",
    });
});

app.listen(port, () => {
    console.log(`Example App Run on PORT ${port}`)
})