
import dotenv from "dotenv";
import path from "path";

dotenv.config({
  path: path.join(process.cwd(), ".env"),
});

const databaseUrl = process.env.DATABASE_URL;
const jwtSecret = process.env.JWT_SECRET;

if (!databaseUrl) {
  throw new Error("DATABASE_URL is not configured");
}

if (!jwtSecret) {
  throw new Error("JWT_SECRET is not configured");
}

const config = {
  port: Number(process.env.PORT) || 5000,
  connection_string: databaseUrl,
  jwt_secret: jwtSecret,
  jwt_expires_in: process.env.JWT_EXPIRES_IN || "7d",
};

export default config;
