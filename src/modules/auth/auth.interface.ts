
export type UserRole = "attendee" | "organizer";

export interface ISignupPayload {
  name: string;
  email: string;
  password: string;
  role?: UserRole;
}

export interface ILoginPayload {
  email: string;
  password: string;
}

export interface IAuthUser {
  id: number;
  name: string;
  email: string;
  role: UserRole;
}

export interface ISignupResult extends IAuthUser {
  created_at: Date;
  updated_at: Date;
}

export interface ILoginResult {
  token: string;
  user: IAuthUser;
}

export interface ILoginDatabaseUser {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
}
