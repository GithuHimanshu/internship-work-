import Joi from "joi";
import { gymApi } from "@/lib/gym-api";
import { validateApiResponse, validateForm } from "@/lib/validation";

export type Trainer = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  specialization: string;
  experience_years: number;
  gender: string | null;
  date_of_birth: string | null;
  emergency_contact: string | null;
  joining_date: string;
  is_active: boolean;
};

export type TrainerMember = {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
};

export type TrainerCreateInput = {
  full_name: string;
  phone: string;
  email: string;
  password: string;
  specialization: string;
  experience_years: number;
  gender?: string | null;
  date_of_birth?: string | null;
  emergency_contact?: string | null;
};

export type TrainerUpdateInput = Partial<
  Omit<TrainerCreateInput, "password">
> & {
  is_active?: boolean;
};

export type TrainerSelfProfile = Trainer;

const uuidSchema = Joi.string().guid().required();
const trainerSchema = Joi.object({
  id: uuidSchema,
  full_name: Joi.string().required(),
  phone: Joi.string().required(),
  email: Joi.string().email({ tlds: { allow: false } }).allow(null).required(),
  specialization: Joi.string().required(),
  experience_years: Joi.number().integer().min(0).required(),
  gender: Joi.string().allow(null).required(),
  date_of_birth: Joi.string().allow(null).required(),
  emergency_contact: Joi.string().allow(null).required(),
  joining_date: Joi.string().required(),
  is_active: Joi.boolean().required(),
}).required();

const trainerListSchema = Joi.object({
  message: Joi.string().required(),
  data: Joi.array().items(trainerSchema.optional()).required(),
}).required();

const trainerMemberSchema = Joi.object({
  id: uuidSchema,
  full_name: Joi.string().required(),
  phone: Joi.string().required(),
  email: Joi.string().allow(null).required(),
}).required();

const trainerMembersSchema = Joi.object({
  total_members: Joi.number().integer().min(0).required(),
  members: Joi.array().items(trainerMemberSchema.optional()).required(),
}).required();

const trainerMemberCountSchema = Joi.object({
  trainer_id: uuidSchema,
  total_members: Joi.number().integer().min(0).required(),
}).required();

const trainerCreateSchema = Joi.object({
  full_name: Joi.string().trim().min(1).max(100).required(),
  phone: Joi.string().trim().pattern(/^\+?[0-9\s().-]{7,20}$/).required(),
  email: Joi.string().trim().email({ tlds: { allow: false } }).required(),
  password: Joi.string().min(8).max(128).required(),
  specialization: Joi.string().trim().min(2).max(100).required(),
  experience_years: Joi.number().integer().min(0).max(80).required(),
  gender: Joi.string().trim().max(10).allow(null),
  date_of_birth: Joi.string().isoDate().allow(null),
  emergency_contact: Joi.string()
    .trim()
    .pattern(/^\+?[0-9\s().-]{7,20}$/)
    .allow(null),
}).required();

const trainerUpdateSchema = trainerCreateSchema
  .fork(["full_name", "phone", "email", "specialization", "experience_years"], (
    schema,
  ) => schema.optional())
  .fork(["password"], (schema) => schema.forbidden())
  .append({ is_active: Joi.boolean() })
  .min(1);

const trainerSelfSummarySchema = Joi.object({
  id: uuidSchema,
  full_name: Joi.string().required(),
  phone: Joi.string().required(),
  email: Joi.string().allow(null).required(),
}).required();

const userResponseSchema = Joi.object({
  id: uuidSchema,
  email: Joi.string().email({ tlds: { allow: false } }).required(),
  role: Joi.string().valid("admin", "trainer", "member").required(),
  is_active: Joi.boolean().required(),
}).required();

const provisionAccountSchema = Joi.object({
  password: Joi.string().min(8).max(128).optional(),
}).required();

export async function getTrainers(): Promise<Trainer[]> {
  const { data } = await gymApi.get<unknown>("/api/v1/trainers/");
  const result = validateApiResponse<{
    message: string;
    data: Trainer[];
  }>(trainerListSchema, data, "Trainers");
  return result.data;
}

export async function getAllTrainers(): Promise<Trainer[]> {
  const pageSize = 100;
  const trainers: Trainer[] = [];

  for (let offset = 0; ; offset += pageSize) {
    const { data } = await gymApi.get<unknown>("/api/v1/trainers/", {
      params: { limit: pageSize, offset },
    });
    const page = validateApiResponse<{
      message: string;
      data: Trainer[];
    }>(trainerListSchema, data, "Trainers");
    trainers.push(...page.data);
    if (page.data.length < pageSize) {
      return trainers;
    }
  }
}

export async function getTrainer(trainerId: string): Promise<Trainer> {
  const id = validateForm<string>(uuidSchema, trainerId);
  const { data } = await gymApi.get<unknown>(`/api/v1/trainers/${id}`);
  return validateApiResponse<Trainer>(trainerSchema, data, "Trainer");
}

export async function getMyTrainerProfile(): Promise<TrainerSelfProfile> {
  const { data } = await gymApi.get<unknown>("/api/v1/trainers/me");
  return validateApiResponse<TrainerSelfProfile>(
    trainerSchema,
    data,
    "Trainer profile",
  );
}

export async function getMyTrainerMembers(): Promise<TrainerMember[]> {
  const { data } = await gymApi.get<unknown>("/api/v1/trainers/me/members");
  const result = validateApiResponse<{
    total_members: number;
    members: TrainerMember[];
  }>(trainerMembersSchema, data, "Trainer members");
  return result.members;
}

export async function getMyTrainerMemberCount(): Promise<number> {
  const { data } = await gymApi.get<unknown>(
    "/api/v1/trainers/me/members/count",
  );
  const result = validateApiResponse<{
    trainer_id: string;
    total_members: number;
  }>(trainerMemberCountSchema, data, "Trainer member count");
  return result.total_members;
}

export async function createTrainer(
  values: TrainerCreateInput,
): Promise<Trainer> {
  const body = validateForm<TrainerCreateInput>(trainerCreateSchema, values);
  const { data } = await gymApi.post<unknown>("/api/v1/trainers/", body);
  return validateApiResponse<Trainer>(trainerSchema, data, "Trainer");
}

export async function updateTrainer(
  trainerId: string,
  values: TrainerUpdateInput,
): Promise<Trainer> {
  const id = validateForm<string>(uuidSchema, trainerId);
  const body = validateForm<TrainerUpdateInput>(trainerUpdateSchema, values);
  const { data } = await gymApi.patch<unknown>(`/api/v1/trainers/${id}`, body);
  return validateApiResponse<Trainer>(trainerSchema, data, "Trainer");
}

export async function deleteTrainer(trainerId: string): Promise<void> {
  const id = validateForm<string>(uuidSchema, trainerId);
  await gymApi.delete(`/api/v1/trainers/${id}`);
}

export async function provisionTrainerAccount(
  trainerId: string,
  password?: string,
): Promise<void> {
  const id = validateForm<string>(uuidSchema, trainerId);
  const body = validateForm<{ password?: string }>(
    provisionAccountSchema,
    password ? { password } : {},
  );
  const { data } = await gymApi.post<unknown>(
    `/api/v1/trainers/${id}/account`,
    body,
  );
  validateApiResponse(userResponseSchema, data, "Trainer account");
}
