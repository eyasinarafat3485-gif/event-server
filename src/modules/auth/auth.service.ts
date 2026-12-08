
import bcrypt from "bcrypt";
import jwt, { type SignOptions } from "jsonwebtoken";

import { pool } from "../../db/index.js";
import config from "../../config/index.js";
import { AppError } from "../../utils/appError.js";

import type {
  ILoginPayload,
  ILoginResult,
  ILoginDatabaseUser,
  ISignupPayload,
  ISignupResult,
  UserRole,
} from "./auth.interface.js";

// Check email format
const checkEmailFormat = (email: string): boolean => {
  const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailPattern.test(email);
};

// Register a new user
const registerUser = async (
  input: ISignupPayload,
): Promise<ISignupResult> => {
  const { name, email, password, role } = input ?? {};

  // Check required fields
  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    !name.trim() ||
    !email.trim() ||
    !password.trim()
  ) {
    throw new AppError(
      400,
      "Name, email and password are required",
    );
  }

  const normalizedName = name.trim();
  const normalizedEmail = email.trim().toLowerCase();

  // Validate email
  if (!checkEmailFormat(normalizedEmail)) {
    throw new AppError(400, "Invalid email format");
  }

  // Validate role
  if (
    role !== undefined &&
    role !== "attendee" &&
    role !== "organizer"
  ) {
    throw new AppError(400, "Invalid user role");
  }

  const selectedRole: UserRole = role ?? "attendee";

  // Secure password before database insertion
  const encryptedPassword = await bcrypt.hash(password, 10);

  try {
    const result = await pool.query<ISignupResult>(
      `
        INSERT INTO users (name, email, password, role)
        VALUES ($1, $2, $3, $4)
        RETURNING id, name, email, role, created_at, updated_at
      `,
      [
        normalizedName,
        normalizedEmail,
        encryptedPassword,
        selectedRole,
      ],
    );

    const createdUser = result.rows[0];

    if (!createdUser) {
      throw new AppError(500, "Unable to register user");
    }

    return createdUser;
  } catch (error: unknown) {
    // Handle duplicate email
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      error.code === "23505"
    ) {
      throw new AppError(409, "Email already registered");
    }

    throw error;
  }
};

// Authenticate an existing user
const authenticateUser = async (
  input: ILoginPayload,
): Promise<ILoginResult> => {
  const { email, password } = input ?? {};

  // Validate login input
  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password
  ) {
    throw new AppError(
      400,
      "Email and password are required",
    );
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (!checkEmailFormat(normalizedEmail)) {
    throw new AppError(400, "Invalid email format");
  }

  // Find account by email
  const result = await pool.query<ILoginDatabaseUser>(
    `
      SELECT id, name, email, password, role
      FROM users
      WHERE email = $1
    `,
    [normalizedEmail],
  );

  const account = result.rows[0];

  if (!account) {
    throw new AppError(401, "Invalid email or password");
  }

  // Verify password
  const passwordMatches = await bcrypt.compare(
    password,
    account.password,
  );

  if (!passwordMatches) {
    throw new AppError(401, "Invalid email or password");
  }

  // Generate JWT
  const tokenOptions: SignOptions = {
  expiresIn: config.jwt_expires_in as NonNullable<
    SignOptions["expiresIn"]
  >,
};

  const token = jwt.sign(
    {
      id: account.id,
      role: account.role,
    },
    config.jwt_secret,
    tokenOptions,
  );

  // Return authenticated user data
  return {
    token,
    user: {
      id: account.id,
      name: account.name,
      email: account.email,
      role: account.role,
    },
  };
};

export const authService = {
  registerUser,
  authenticateUser,
};
