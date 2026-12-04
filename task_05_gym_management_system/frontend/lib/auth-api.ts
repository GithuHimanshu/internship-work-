import Joi from "joi";
import { gymApi, clearAccessToken } from "@/lib/gym-api";
import { validateApiResponse, validateForm } from "@/lib/validation";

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

type LoginInput = {
  email: string;
  password: string;
};

type SignupInput = {
  full_name: string;
  phone: string;
  email: string;
  password: string;
};

const emailSchema = Joi.string()
  .trim()
  .email({ tlds: { allow: false } })
  .required()
  .messages({
    "string.email": "Enter a valid email address.",
    "string.empty": "Email is required.",
  });

const loginSchema = Joi.object({
  email: emailSchema,
  password: Joi.string().min(1).max(128).required().messages({
    "string.empty": "Password is required.",
  }),
});

const signupSchema = Joi.object({
  full_name: Joi.string().trim().min(1).max(100).required().messages({
    "string.empty": "Name is required.",
    "string.max": "Name must be 100 characters or fewer.",
  }),
  phone: Joi.string()
    .trim()
    .pattern(/^\+?[0-9\s().-]{7,20}$/)
    .required()
    .messages({
      "string.pattern.base": "Enter a valid phone number.",
      "string.empty": "Phone number is required.",
    }),
  email: emailSchema,
  password: Joi.string().min(8).max(128).required().messages({
    "string.min": "Use at least 8 characters.",
    "string.max": "Password must be 128 characters or fewer.",
    "string.empty": "Password is required.",
  }),
});

const loginResponseSchema = Joi.object({
  access_token: Joi.string().required(),
  token_type: Joi.string().valid("bearer").required(),
}).required();

const userSchema = Joi.object({
  id: Joi.string().guid().required(),
  email: Joi.string().email({ tlds: { allow: false } }).required(),
  role: Joi.string().valid("admin", "trainer", "member").required(),
  is_active: Joi.boolean().required(),
}).required();

const registrationResponseSchema = Joi.object({
  user: userSchema,
  member_id: Joi.string().guid().required(),
}).required();

export async function submitLogin(values: LoginInput): Promise<LoginResponse> {
  const body = validateForm<LoginInput>(loginSchema, values);
  const { data } = await gymApi.post<unknown>("/api/v1/auth/login", body);
  return validateApiResponse<LoginResponse>(
    loginResponseSchema,
    data,
    "Login",
  );
}

export async function submitSignup(
  values: SignupInput,
): Promise<RegistrationResponse> {
  const body = validateForm<SignupInput>(signupSchema, values);
  const { data } = await gymApi.post<unknown>(
    "/api/v1/auth/register",
    body,
  );
  return validateApiResponse<RegistrationResponse>(
    registrationResponseSchema,
    data,
    "Registration",
  );
}

export async function getCurrentUser(): Promise<User> {
  const { data } = await gymApi.get<unknown>("/api/v1/auth/me");
  return validateApiResponse<User>(userSchema, data, "Account");
}

export async function submitLogout(): Promise<void> {
  try {
    await gymApi.post("/api/v1/auth/logout");
  } finally {
    clearAccessToken();
  }
}

export function dashboardPathForRole(role: UserRole): string {
  return `/${role}`;
}
