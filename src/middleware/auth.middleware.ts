import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";

import config from "../config/index.js";
import { AppError } from "../utils/appError.js";

export const authentication: RequestHandler = (req, res, next) => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return next(
      new AppError(401, "Authentication token is required"),
    );
  }

  // Accept Bearer & raw token
  const token = authHeader.replace(/^Bearer\s+/i, "").trim();

  if (!token) {
    return next(
      new AppError(401, "Authentication token is required"),
    );
  }

  try {
    const decoded = jwt.verify(token, config.jwt_secret);

    if (
      typeof decoded !== "object" ||
      decoded === null ||
      typeof decoded.id !== "number" ||
      !Number.isInteger(decoded.id) ||
      decoded.id <= 0 ||
      (decoded.role !== "attendee" &&
        decoded.role !== "organizer")
    ) {
      return next(
        new AppError(401, "Invalid authentication token"),
      );
    }

    req.user = {
      id: decoded.id,
      role: decoded.role,
    };

    next();
  } catch {
    return next(
      new AppError(401, "Invalid or expired authentication token"),
    );
  }
};
