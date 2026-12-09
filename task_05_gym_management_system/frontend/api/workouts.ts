import Joi from "joi";
import { gymApi } from "@/api/client";
import { validateApiResponse, validateForm } from "@/lib/validation";
import type {
  WorkoutPlan,
  WorkoutPlanHistory,
  WorkoutPlanInput,
} from "@/types/workout";

const uuidSchema = Joi.string().guid().required();
const exerciseSchema = Joi.object({
  id: uuidSchema,
  day_label: Joi.string().min(1).max(60).required(),
  name: Joi.string().min(1).max(100).required(),
  sets: Joi.number().integer().min(1).max(30).required(),
  reps: Joi.string().min(1).max(30).required(),
  rest_seconds: Joi.number().integer().min(0).max(1800).allow(null).required(),
  notes: Joi.string().allow(null).required(),
}).required();
const workoutPlanSchema = Joi.object({
  id: uuidSchema,
  member_id: uuidSchema,
  member_name: Joi.string().required(),
  trainer_id: uuidSchema,
  trainer_name: Joi.string().required(),
  title: Joi.string().required(),
  notes: Joi.string().allow(null).required(),
  exercises: Joi.array().items(exerciseSchema.optional()).required(),
  created_at: Joi.string().isoDate().required(),
  updated_at: Joi.string().isoDate().required(),
}).required();
const optionalPlanSchema = Joi.alternatives()
  .try(workoutPlanSchema, Joi.valid(null))
  .required();
const workoutPlanHistorySchema = Joi.object({
  id: uuidSchema,
  workout_plan_id: uuidSchema,
  member_id: uuidSchema,
  trainer_id: uuidSchema,
  trainer_name: Joi.string().required(),
  title: Joi.string().required(),
  notes: Joi.string().allow(null).required(),
  exercises: Joi.array()
    .items(
      Joi.object({
        day_label: Joi.string().required(),
        name: Joi.string().required(),
        sets: Joi.number().integer().required(),
        reps: Joi.string().required(),
        rest_seconds: Joi.number().integer().allow(null).required(),
        notes: Joi.string().allow(null).required(),
      }).required(),
    )
    .required(),
  saved_at: Joi.string().isoDate().required(),
}).required();
const exerciseInputSchema = Joi.object({
  day_label: Joi.string().trim().min(1).max(60).required(),
  name: Joi.string().trim().min(1).max(100).required(),
  sets: Joi.number().integer().min(1).max(30).required(),
  reps: Joi.string().trim().min(1).max(30).required(),
  rest_seconds: Joi.number().integer().min(0).max(1800).allow(null),
  notes: Joi.string().trim().max(300).allow(null),
}).required();
const workoutPlanInputSchema = Joi.object({
  title: Joi.string().trim().min(2).max(100).required(),
  notes: Joi.string().trim().max(2000).allow(null),
  exercises: Joi.array().items(exerciseInputSchema.optional()).min(1).max(50).required(),
}).required();

async function getPlan(path: string): Promise<WorkoutPlan | null> {
  const { data } = await gymApi.get<unknown>(path);
  return validateApiResponse<WorkoutPlan | null>(
    optionalPlanSchema,
    data,
    "Workout plan",
  );
}

export function getMyWorkoutPlan(): Promise<WorkoutPlan | null> {
  return getPlan("/api/v1/workouts/me");
}

export function getMemberWorkoutPlan(memberId: string): Promise<WorkoutPlan | null> {
  const id = validateForm<string>(uuidSchema, memberId);
  return getPlan(`/api/v1/workouts/members/${id}`);
}

export async function getMemberWorkoutPlanHistory(
  memberId: string,
): Promise<WorkoutPlanHistory[]> {
  const id = validateForm<string>(uuidSchema, memberId);
  const { data } = await gymApi.get<unknown>(
    `/api/v1/workouts/members/${id}/history`,
  );
  return validateApiResponse<WorkoutPlanHistory[]>(
    Joi.array().items(workoutPlanHistorySchema),
    data,
    "Workout plan history",
  );
}

export async function saveMemberWorkoutPlan(
  memberId: string,
  values: WorkoutPlanInput,
): Promise<WorkoutPlan> {
  const id = validateForm<string>(uuidSchema, memberId);
  const body = validateForm<WorkoutPlanInput>(workoutPlanInputSchema, values);
  const { data } = await gymApi.patch<unknown>(
    `/api/v1/workouts/members/${id}`,
    body,
  );
  return validateApiResponse<WorkoutPlan>(
    workoutPlanSchema,
    data,
    "Workout plan",
  );
}
