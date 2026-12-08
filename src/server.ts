import { Pool } from "pg";
import app from "./app";
// import { pool } from "./db";
import config from "./config/index";

const main = async () => {
  const initDB = async () => {
  try {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users(
      id SERIAL PRIMARY KEY,
      name VARCHAR(255),
      email VARCHAR(255) UNIQUE NOT NULL,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(20) DEFAULT 'attendee',
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
      )
      `);

    console.log("DATABASE POSTGRESQL SUCCESSFULLY CONNECTED.");
  } catch (error) {
    console.log(error);
  }
};

  app.listen(config.port, () => {
    console.log(`Example App Run on PORT ${config.port}`);
  });
};

main();
