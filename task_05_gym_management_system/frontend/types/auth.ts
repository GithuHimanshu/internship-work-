export type UserRole = "admin" | "trainer" | "member";

export type User = {
  id: string;
  email: string;
  role: UserRole;
  is_active: boolean;
};

export type LoginResponse = {
  access_token: string;
  token_type: "bearer";
};

export type RegistrationResponse = {
  user: User;
  member_id: string;
};

export type LoginInput = {
  email: string;
  password: string;
};

export type SignupInput = {
  full_name: string;
  phone: string;
  email: string;
  password: string;
};
