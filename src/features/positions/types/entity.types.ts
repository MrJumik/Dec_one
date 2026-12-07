export type RecruiterRole = "recruiter" | "team_lead";

export interface Recruiter {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  role: RecruiterRole;
}

export interface CreateRecruiterInput {
  fullName: string;
  email: string;
  phone: string;
  department: string;
  role: RecruiterRole;
}

export type EntityResult<T> =
  | { ok: true; entity: T }
  | { ok: false; error: string; field?: string };
