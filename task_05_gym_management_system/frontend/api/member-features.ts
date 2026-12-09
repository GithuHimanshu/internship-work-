import Joi from "joi";
import { gymApi } from "@/api/client";
import { validateApiResponse, validateForm } from "@/lib/validation";
import type {
  FitnessGoal,
  FitnessGoalInput,
  FitnessGoalStatus,
  FitnessMetric,
  FitnessProgress,
  FitnessProgressEntry,
  FitnessProgressEntryInput,
  MembershipPlanChangeRequest,
  RequestStatus,
  TrainerChangeRequest,
  TrainerOption,
  WorkoutCompletion,
} from "@/types/member-features";

const uuid = Joi.string().guid().required();
const metric = Joi.string()
  .valid("weight_kg", "waist_cm", "body_fat_percent")
  .required();
const requestStatus = Joi.string()
  .valid("pending", "approved", "rejected")
  .required();
const fitnessGoalSchema = Joi.object({
  id: uuid,
  title: Joi.string().min(2).max(100).required(),
  metric,
  target_value: Joi.alternatives().try(Joi.number(), Joi.string()).required(),
  target_direction: Joi.string().valid("at_most", "at_least").required(),
  target_date: Joi.string().isoDate().allow(null).required(),
  status: Joi.string().valid("active", "completed", "archived").required(),
  created_at: Joi.string().required(),
}).required();
const progressEntrySchema = Joi.object({
  id: uuid,
  metric,
  value: Joi.alternatives().try(Joi.number(), Joi.string()).required(),
  recorded_on: Joi.string().isoDate().required(),
  note: Joi.string().allow(null).required(),
  created_at: Joi.string().required(),
}).required();
const progressSchema = Joi.object({
  goals: Joi.array().items(fitnessGoalSchema.optional()).required(),
  entries: Joi.array().items(progressEntrySchema.optional()).required(),
}).required();
const trainerOptionSchema = Joi.object({
  id: uuid,
  full_name: Joi.string().required(),
  email: Joi.string().email().allow(null).required(),
  specialization: Joi.string().required(),
  experience_years: Joi.number().integer().min(0).required(),
})
  .unknown(true)
  .required();
const trainerChangeRequestSchema = Joi.object({
  id: uuid,
  member_id: uuid,
  member_name: Joi.string().required(),
  current_trainer_id: Joi.string().guid().allow(null).required(),
  current_trainer_name: Joi.string().allow(null).required(),
  requested_trainer_id: uuid,
  requested_trainer_name: Joi.string().required(),
  message: Joi.string().allow(null).required(),
  status: requestStatus,
  created_at: Joi.string().required(),
  reviewed_at: Joi.string().allow(null).required(),
}).required();
const planChangeRequestSchema = Joi.object({
  id: uuid,
  member_id: uuid,
  member_name: Joi.string().required(),
  active_subscription_id: uuid,
  current_plan_name: Joi.string().required(),
  requested_plan_id: uuid,
  requested_plan_name: Joi.string().required(),
  requested_price_inr: Joi.alternatives()
    .try(Joi.number().min(0), Joi.string().pattern(/^\d+(?:\.\d{1,2})?$/))
    .required(),
  status: requestStatus,
  created_at: Joi.string().required(),
  reviewed_at: Joi.string().allow(null).required(),
}).required();
const completionSchema = Joi.object({
  id: uuid,
  plan_id: uuid,
  plan_title: Joi.string().required(),
  day_label: Joi.string().required(),
  completion_date: Joi.string().isoDate().required(),
  completed_at: Joi.string().isoDate().required(),
}).required();

export async function getMyFitnessProgress(): Promise<FitnessProgress> {
  const { data } = await gymApi.get<unknown>("/api/v1/progress/me");
  return validateApiResponse<FitnessProgress>(
    progressSchema,
    data,
    "Fitness progress",
  );
}

export async function createFitnessGoal(
  input: FitnessGoalInput,
): Promise<FitnessGoal> {
  const body = validateForm<FitnessGoalInput>(
    Joi.object({
      title: Joi.string().trim().min(2).max(100).required(),
      metric,
      target_value: Joi.number().positive().precision(2).required(),
      target_direction: Joi.string().valid("at_most", "at_least").required(),
      target_date: Joi.string().isoDate().allow(null),
    }).required(),
    input,
  );
  const { data } = await gymApi.post<unknown>(
    "/api/v1/progress/me/goals",
    body,
  );
  return validateApiResponse<FitnessGoal>(
    fitnessGoalSchema,
    data,
    "Fitness goal",
  );
}

export async function updateFitnessGoalStatus(
  goalId: string,
  status: FitnessGoalStatus,
): Promise<FitnessGoal> {
  const id = validateForm<string>(uuid, goalId);
  const body = validateForm<{ status: FitnessGoalStatus }>(
    Joi.object({
      status: Joi.string().valid("active", "completed", "archived").required(),
    }).required(),
    { status },
  );
  const { data } = await gymApi.patch<unknown>(
    `/api/v1/progress/me/goals/${id}`,
    body,
  );
  return validateApiResponse<FitnessGoal>(
    fitnessGoalSchema,
    data,
    "Fitness goal",
  );
}

export async function createFitnessProgressEntry(
  input: FitnessProgressEntryInput,
): Promise<FitnessProgressEntry> {
  const body = validateForm<FitnessProgressEntryInput>(
    Joi.object({
      metric,
      value: Joi.number().positive().max(1000).precision(2).required(),
      recorded_on: Joi.string().isoDate().required(),
      note: Joi.string().trim().max(300).allow(null),
    }).required(),
    input,
  );
  const { data } = await gymApi.post<unknown>(
    "/api/v1/progress/me/entries",
    body,
  );
  return validateApiResponse<FitnessProgressEntry>(
    progressEntrySchema,
    data,
    "Progress entry",
  );
}

export async function getAvailableTrainers(): Promise<TrainerOption[]> {
  const { data } = await gymApi.get<unknown>("/api/v1/trainers/available");
  return validateApiResponse<TrainerOption[]>(
    Joi.array().items(trainerOptionSchema.optional()).required(),
    data,
    "Available trainers",
  );
}

export async function getMyTrainerChangeRequests(): Promise<
  TrainerChangeRequest[]
> {
  const { data } = await gymApi.get<unknown>(
    "/api/v1/member-requests/trainer-change/me",
  );
  return validateApiResponse<TrainerChangeRequest[]>(
    Joi.array().items(trainerChangeRequestSchema.optional()).required(),
    data,
    "Trainer change requests",
  );
}

export async function requestTrainerChange(
  trainerId: string,
  message: string | null,
): Promise<TrainerChangeRequest> {
  const body = validateForm<{ requested_trainer_id: string; message: string | null }>(
    Joi.object({
      requested_trainer_id: uuid,
      message: Joi.string().trim().max(500).allow(null),
    }).required(),
    { requested_trainer_id: trainerId, message },
  );
  const { data } = await gymApi.post<unknown>(
    "/api/v1/member-requests/trainer-change/me",
    body,
  );
  return validateApiResponse<TrainerChangeRequest>(
    trainerChangeRequestSchema,
    data,
    "Trainer change request",
  );
}

export async function getAdminTrainerChangeRequests(): Promise<
  TrainerChangeRequest[]
> {
  const { data } = await gymApi.get<unknown>(
    "/api/v1/member-requests/trainer-change",
  );
  return validateApiResponse<TrainerChangeRequest[]>(
    Joi.array().items(trainerChangeRequestSchema.optional()).required(),
    data,
    "Trainer change requests",
  );
}

export async function reviewTrainerChangeRequest(
  requestId: string,
  decision: Extract<RequestStatus, "approved" | "rejected">,
): Promise<TrainerChangeRequest> {
  const id = validateForm<string>(uuid, requestId);
  const body = validateForm<{ decision: string }>(
    Joi.object({
      decision: Joi.string().valid("approved", "rejected").required(),
    }).required(),
    { decision },
  );
  const { data } = await gymApi.post<unknown>(
    `/api/v1/member-requests/trainer-change/${id}/review`,
    body,
  );
  return validateApiResponse<TrainerChangeRequest>(
    trainerChangeRequestSchema,
    data,
    "Trainer change request",
  );
}

export async function getMyMembershipPlanChangeRequests(): Promise<
  MembershipPlanChangeRequest[]
> {
  const { data } = await gymApi.get<unknown>(
    "/api/v1/member-requests/membership-change/me",
  );
  return validateApiResponse<MembershipPlanChangeRequest[]>(
    Joi.array().items(planChangeRequestSchema.optional()).required(),
    data,
    "Membership plan change requests",
  );
}

export async function requestMembershipPlanChange(
  requestedPlanId: string,
): Promise<MembershipPlanChangeRequest> {
  const body = validateForm<{ requested_plan_id: string }>(
    Joi.object({ requested_plan_id: uuid }).required(),
    { requested_plan_id: requestedPlanId },
  );
  const { data } = await gymApi.post<unknown>(
    "/api/v1/member-requests/membership-change/me",
    body,
  );
  return validateApiResponse<MembershipPlanChangeRequest>(
    planChangeRequestSchema,
    data,
    "Membership plan change request",
  );
}

export async function getAdminMembershipPlanChangeRequests(): Promise<
  MembershipPlanChangeRequest[]
> {
  const { data } = await gymApi.get<unknown>(
    "/api/v1/member-requests/membership-change",
  );
  return validateApiResponse<MembershipPlanChangeRequest[]>(
    Joi.array().items(planChangeRequestSchema.optional()).required(),
    data,
    "Membership plan change requests",
  );
}

export async function reviewMembershipPlanChangeRequest(
  requestId: string,
  decision: Extract<RequestStatus, "approved" | "rejected">,
): Promise<MembershipPlanChangeRequest> {
  const id = validateForm<string>(uuid, requestId);
  const body = validateForm<{ decision: string }>(
    Joi.object({
      decision: Joi.string().valid("approved", "rejected").required(),
    }).required(),
    { decision },
  );
  const { data } = await gymApi.post<unknown>(
    `/api/v1/member-requests/membership-change/${id}/review`,
    body,
  );
  return validateApiResponse<MembershipPlanChangeRequest>(
    planChangeRequestSchema,
    data,
    "Membership plan change request",
  );
}

export async function getMyWorkoutCompletions(): Promise<WorkoutCompletion[]> {
  const { data } = await gymApi.get<unknown>(
    "/api/v1/workouts/me/completions",
  );
  return validateApiResponse<WorkoutCompletion[]>(
    Joi.array().items(completionSchema.optional()).required(),
    data,
    "Workout history",
  );
}

export async function markWorkoutDayComplete(
  dayLabel: string,
): Promise<WorkoutCompletion> {
  const body = validateForm<{ day_label: string }>(
    Joi.object({
      day_label: Joi.string().trim().min(1).max(60).required(),
    }).required(),
    { day_label: dayLabel },
  );
  const { data } = await gymApi.post<unknown>(
    "/api/v1/workouts/me/completions",
    body,
  );
  return validateApiResponse<WorkoutCompletion>(
    completionSchema,
    data,
    "Workout completion",
  );
}

export function fitnessMetricLabel(value: FitnessMetric): string {
  const labels: Record<FitnessMetric, string> = {
    weight_kg: "Weight",
    waist_cm: "Waist",
    body_fat_percent: "Body fat",
  };
  return labels[value];
}

export function fitnessMetricUnit(value: FitnessMetric): string {
  const units: Record<FitnessMetric, string> = {
    weight_kg: "kg",
    waist_cm: "cm",
    body_fat_percent: "%",
  };
  return units[value];
}
