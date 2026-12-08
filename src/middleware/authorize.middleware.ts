import type { RequestHandler } from "express";

import { AppError } from "../utils/appError.js";
import type { UserRole } from "../modules/auth/auth.interface.js";

export const authorize = (...roles: UserRole[]): RequestHandler => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError(401, "Authentication required"));
    }

    if (!roles.includes(req.user.role)) {
      return next(new AppError(403, "You are not authorized"));
    }

    next();
  };
};
