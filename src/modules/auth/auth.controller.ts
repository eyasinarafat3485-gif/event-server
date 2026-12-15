import type { Request, Response, NextFunction } from "express";
import { authService } from "./auth.service.js";

const register = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const user = await authService.registerUser(req.body);

    res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: user,
    });
  } catch (err) {
    next(err);
  }
};


const login = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const userData = await authService.authenticateUser(req.body);

    res.status(200).json({
      success: true,
      message: "Login successful",
      data: userData,
    });
  } catch (err) {
    next(err);
  }
};


export const authController = {
  register,
  login,
};
