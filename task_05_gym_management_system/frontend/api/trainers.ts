import Joi from "joi";
import { gymApi } from "@/api/client";
import {
  birthDateSchema,
  personNameSchema,
  phoneNumberSchema,
  specializationSchema,
  validateApiResponse,
  validateForm,
} from "@/lib/validation";
import type {
  Trainer,
  TrainerCreateInput,
  TrainerListParams,
  TrainerListResponse,
  TrainerMember,
  TrainerSelfProfile,
  TrainerSelfUpdateInput,
  TrainerUpdateInput,
} from "@/types/trainer";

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
  deleted_at: Joi.string().isoDate().allow(null).required(),
}).required();

const trainerListSchema = Joi.object({
  message: Joi.string().required(),
  data: Joi.array().items(trainerSchema.optional()).required(),
  total_count: Joi.number().integer().min(0).required(),
}).required();

const trainerMemberSchema = Joi.object({
  id: uuidSchema,
  full_name: Joi.string().required(),
  phone: Joi.string().required(),
  email: Joi.string().allow(null).required(),
  is_active: Joi.boolean().required(),
  joined_at: Joi.string().allow(null).optional(),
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
  full_name: personNameSchema.required(),
  phone: phoneNumberSchema.required(),
  email: Joi.string().trim().email({ tlds: { allow: false } }).required(),
  password: Joi.string().min(8).max(128).required(),
  specialization: specializationSchema.required(),
  experience_years: Joi.number().integer().min(0).max(80).required(),
  gender: Joi.string().trim().max(10).allow(null),
  date_of_birth: birthDateSchema,
  emergency_contact: phoneNumberSchema.allow(null),
}).required();

const trainerUpdateSchema = trainerCreateSchema
  .fork(["full_name", "phone", "email", "specialization", "experience_years"], (
    schema,
  ) => schema.optional())
  .fork(["password"], (schema) => schema.forbidden())
  .append({ is_active: Joi.boolean() })
  .min(1);

const trainerSelfUpdateSchema = Joi.object({
  full_name: personNameSchema,
  phone: phoneNumberSchema,
  specialization: specializationSchema,
  experience_years: Joi.number().integer().min(0).max(80),
  gender: Joi.string().trim().max(10).allow(null),
  date_of_birth: birthDateSchema,
  emergency_contact: phoneNumberSchema.allow(null),
})
  .min(1)
  .required();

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

export async function getTrainersPage(
  params: TrainerListParams = {},
  deleted = false,
): Promise<TrainerListResponse> {
  const path = deleted ? "/api/v1/trainers/deleted" : "/api/v1/trainers/";
  const { data } = await gymApi.get<unknown>(path, { params });
  return validateApiResponse<TrainerListResponse>(
    trainerListSchema,
    data,
    "Trainers",
  );
}

export async function getTrainerCount(): Promise<number> {
  const { total_count } = await getTrainersPage({ limit: 1 });
  return total_count;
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

export async function updateMyTrainerProfile(
  values: TrainerSelfUpdateInput,
): Promise<TrainerSelfProfile> {
  const body = validateForm<TrainerSelfUpdateInput>(
    trainerSelfUpdateSchema,
    values,
  );
  const { data } = await gymApi.patch<unknown>("/api/v1/trainers/me", body);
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

export async function restoreTrainer(trainerId: string): Promise<Trainer> {
  const id = validateForm<string>(uuidSchema, trainerId);
  const { data } = await gymApi.post<unknown>(
    `/api/v1/trainers/${id}/restore`,
  );
  return validateApiResponse<Trainer>(trainerSchema, data, "Trainer");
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
