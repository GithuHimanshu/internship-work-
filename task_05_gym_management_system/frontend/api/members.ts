import Joi from "joi";
import { gymApi } from "@/api/client";
import {
  birthDateSchema,
  personNameSchema,
  validateApiResponse,
  validateForm,
} from "@/lib/validation";
import type {
  Member,
  MemberCreateInput,
  MemberListParams,
  MemberSelfUpdateInput,
  MemberUpdateInput,
  TrainerSummary,
} from "@/types/member";

const uuidSchema = Joi.string().guid().required();
const nullableText = (max: number) =>
  Joi.string().trim().max(max).allow(null).optional();

const trainerSummarySchema = Joi.object({
  id: uuidSchema,
  full_name: Joi.string().required(),
  phone: Joi.string().required(),
  email: Joi.string().email({ tlds: { allow: false } }).allow(null).required(),
  specialization: Joi.string().required(),
  experience_years: Joi.number().integer().min(0).required(),
}).required();

const memberSchema = Joi.object({
  id: uuidSchema,
  full_name: Joi.string().required(),
  phone: Joi.string().required(),
  email: Joi.string().email({ tlds: { allow: false } }).allow(null).required(),
  gender: Joi.string().allow(null).required(),
  date_of_birth: Joi.string().allow(null).required(),
  address: Joi.string().allow(null).required(),
  emergency_contact: Joi.string().allow(null).required(),
  joined_at: Joi.string().required(),
  is_active: Joi.boolean().required(),
  deleted_at: Joi.string().isoDate().allow(null).required(),
  trainer_id: Joi.string().guid().allow(null).required(),
  trainer: trainerSummarySchema.allow(null).required(),
}).required();

const memberListSchema = Joi.array().items(memberSchema.optional()).required();
const memberCreateSchema = Joi.object({
  full_name: personNameSchema.required(),
  phone: Joi.string().trim().pattern(/^\+?[0-9\s().-]{7,20}$/).required(),
  email: Joi.string().trim().email({ tlds: { allow: false } }).allow(null),
  gender: nullableText(10),
  date_of_birth: birthDateSchema,
  address: nullableText(255),
  emergency_contact: Joi.string()
    .trim()
    .pattern(/^\+?[0-9\s().-]{7,20}$/)
    .allow(null),
  trainer_id: Joi.string().guid().allow(null),
}).required();

const memberUpdateSchema = memberCreateSchema
  .fork(["full_name", "phone"], (schema) => schema.optional())
  .append({ is_active: Joi.boolean() })
  .min(1);

const memberSelfUpdateSchema = Joi.object({
  full_name: personNameSchema,
  phone: Joi.string().trim().pattern(/^\+?[0-9\s().-]{7,20}$/),
  gender: nullableText(10),
  date_of_birth: birthDateSchema,
  address: nullableText(255),
  emergency_contact: Joi.string()
    .trim()
    .pattern(/^\+?[0-9\s().-]{7,20}$/)
    .allow(null),
}).min(1);

const userResponseSchema = Joi.object({
  id: uuidSchema,
  email: Joi.string().email({ tlds: { allow: false } }).required(),
  role: Joi.string().valid("admin", "trainer", "member").required(),
  is_active: Joi.boolean().required(),
}).required();

const provisionAccountSchema = Joi.object({
  password: Joi.string().min(8).max(128).optional(),
}).required();

const assignmentSchema = Joi.object({
  member_id: uuidSchema,
  trainer_id: uuidSchema,
}).required();

export async function getMembers(
  params: MemberListParams = {},
): Promise<Member[]> {
  return getMembersFrom("/api/v1/members/", params);
}

async function getMembersFrom(
  path: string,
  params: MemberListParams = {},
): Promise<Member[]> {
  const { data } = await gymApi.get<unknown>(path, { params });
  return validateApiResponse<Member[]>(memberListSchema, data, "Members");
}

async function getAllMembersFrom(path: string): Promise<Member[]> {
  const pageSize = 100;
  const members: Member[] = [];

  for (let offset = 0; ; offset += pageSize) {
    const page = await getMembersFrom(path, { limit: pageSize, offset });
    members.push(...page);
    if (page.length < pageSize) {
      return members;
    }
  }
}

export async function getAllMembers(): Promise<Member[]> {
  return getAllMembersFrom("/api/v1/members/");
}

export async function getDeletedMembers(): Promise<Member[]> {
  return getAllMembersFrom("/api/v1/members/deleted");
}

export async function getMember(memberId: string): Promise<Member> {
  const id = validateForm<string>(uuidSchema, memberId);
  const { data } = await gymApi.get<unknown>(`/api/v1/members/${id}`);
  return validateApiResponse<Member>(memberSchema, data, "Member");
}

export async function getMyMemberProfile(): Promise<Member> {
  const { data } = await gymApi.get<unknown>("/api/v1/members/me");
  return validateApiResponse<Member>(memberSchema, data, "Member profile");
}

export async function createMember(
  values: MemberCreateInput,
): Promise<Member> {
  const body = validateForm<MemberCreateInput>(memberCreateSchema, values);
  const { data } = await gymApi.post<unknown>("/api/v1/members/", body);
  return validateApiResponse<Member>(memberSchema, data, "Member");
}

export async function updateMember(
  memberId: string,
  values: MemberUpdateInput,
): Promise<Member> {
  const id = validateForm<string>(uuidSchema, memberId);
  const body = validateForm<MemberUpdateInput>(memberUpdateSchema, values);
  const { data } = await gymApi.patch<unknown>(`/api/v1/members/${id}`, body);
  return validateApiResponse<Member>(memberSchema, data, "Member");
}

export async function updateMyMemberProfile(
  values: MemberSelfUpdateInput,
): Promise<Member> {
  const body = validateForm<MemberSelfUpdateInput>(
    memberSelfUpdateSchema,
    values,
  );
  const { data } = await gymApi.patch<unknown>(
    "/api/v1/members/me",
    body,
  );
  return validateApiResponse<Member>(memberSchema, data, "Member profile");
}

export async function provisionMemberAccount(
  memberId: string,
  password?: string,
): Promise<void> {
  const id = validateForm<string>(uuidSchema, memberId);
  const body = validateForm<{ password?: string }>(
    provisionAccountSchema,
    password ? { password } : {},
  );
  const { data } = await gymApi.post<unknown>(
    `/api/v1/members/${id}/account`,
    body,
  );
  validateApiResponse(userResponseSchema, data, "Member account");
}

export async function deleteMember(memberId: string): Promise<void> {
  const id = validateForm<string>(uuidSchema, memberId);
  await gymApi.delete(`/api/v1/members/${id}`);
}

export async function restoreMember(memberId: string): Promise<Member> {
  const id = validateForm<string>(uuidSchema, memberId);
  const { data } = await gymApi.post<unknown>(
    `/api/v1/members/${id}/restore`,
  );
  return validateApiResponse<Member>(memberSchema, data, "Member");
}

export async function assignTrainer(
  memberId: string,
  trainerId: string,
): Promise<void> {
  const body = validateForm<{ member_id: string; trainer_id: string }>(
    assignmentSchema,
    { member_id: memberId, trainer_id: trainerId },
  );
  await gymApi.patch(
    `/api/v1/trainers/members/${body.member_id}/assign-trainer`,
    { trainer_id: body.trainer_id },
  );
}
