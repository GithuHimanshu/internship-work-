import Joi from "joi";
import { gymApi } from "@/api/client";
import { validateApiResponse, validateForm } from "@/lib/validation";
import type {
  MembershipPlan,
  MembershipPlanInput,
  MembershipPlanUpdateInput,
  MembershipSubscription,
  MembershipSubscriptionStatus,
} from "@/types/membership";

const uuidSchema = Joi.string().guid().required();
const priceResponseSchema = Joi.alternatives()
  .try(
    Joi.number().min(0).precision(2),
    Joi.string().pattern(/^\d+(?:\.\d{1,2})?$/),
  )
  .required();
const planSchema = Joi.object({
  id: uuidSchema,
  name: Joi.string().min(2).max(100).required(),
  duration_days: Joi.number().integer().min(1).max(3650).required(),
  price_inr: priceResponseSchema,
  description: Joi.string().allow(null).required(),
  is_active: Joi.boolean().required(),
  created_at: Joi.string().required(),
  updated_at: Joi.string().required(),
}).required();
const plansSchema = Joi.array().items(planSchema.optional()).required();
const plansEnvelopeSchema = Joi.object({
  message: Joi.string().optional(),
  data: plansSchema,
  total_count: Joi.number().integer().min(0).optional(),
}).required();
const namedPlansEnvelopeSchema = Joi.object({
  plans: plansSchema,
}).required();
const subscriptionSchema = Joi.object({
  id: uuidSchema,
  member_id: uuidSchema,
  member_name: Joi.string().required(),
  plan_id: uuidSchema,
  renewal_of_subscription_id: Joi.string().guid().allow(null).required(),
  plan_name: Joi.string().required(),
  duration_days: Joi.number().integer().min(1).required(),
  price_inr: priceResponseSchema,
  status: Joi.string()
    .valid("pending", "active", "rejected", "cancelled", "expired")
    .required(),
  created_at: Joi.string().required(),
  activated_at: Joi.string().allow(null).required(),
  expires_at: Joi.string().allow(null).required(),
}).required();
const subscriptionsSchema = Joi.object({
  subscriptions: Joi.array().items(subscriptionSchema.optional()).required(),
}).required();
const subscriptionsDataEnvelopeSchema = Joi.object({
  message: Joi.string().optional(),
  data: Joi.array().items(subscriptionSchema.optional()).required(),
  total_count: Joi.number().integer().min(0).optional(),
}).required();
const subscriptionsArraySchema = Joi.array()
  .items(subscriptionSchema.optional())
  .required();
const planInputSchema = Joi.object({
  name: Joi.string().trim().min(2).max(100).required(),
  duration_days: Joi.number().integer().min(1).max(3650).required(),
  price_inr: Joi.number().min(0).precision(2).required(),
  description: Joi.string().trim().max(1000).allow(null, ""),
}).required();
const planUpdateSchema = planInputSchema
  .fork(["name", "duration_days", "price_inr"], (schema) => schema.optional())
  .append({ is_active: Joi.boolean() })
  .min(1)
  .required();
const subscriptionRequestSchema = Joi.object({
  plan_id: uuidSchema,
}).required();
const reviewSchema = Joi.object({
  decision: Joi.string().valid("active", "rejected").required(),
}).required();

export async function getMembershipPlans(
  includeInactive = false,
): Promise<MembershipPlan[]> {
  const { data } = await gymApi.get<unknown>("/api/v1/membership/plans", {
    params: { include_inactive: includeInactive },
  });
  const result = validateApiResponse<
    MembershipPlan[] | { data: MembershipPlan[] } | { plans: MembershipPlan[] }
  >(
    Joi.alternatives().try(
      plansSchema,
      plansEnvelopeSchema,
      namedPlansEnvelopeSchema,
    ),
    data,
    "Plans",
  );
  if (Array.isArray(result)) return result;
  if ("plans" in result) return result.plans;
  return result.data;
}

export async function createMembershipPlan(
  values: MembershipPlanInput,
): Promise<MembershipPlan> {
  const body = validateForm<MembershipPlanInput>(planInputSchema, values);
  const { data } = await gymApi.post<unknown>(
    "/api/v1/membership/plans",
    body,
  );
  return validateApiResponse<MembershipPlan>(planSchema, data, "Plan");
}

export async function updateMembershipPlan(
  planId: string,
  values: MembershipPlanUpdateInput,
): Promise<MembershipPlan> {
  const id = validateForm<string>(uuidSchema, planId);
  const body = validateForm<MembershipPlanUpdateInput>(
    planUpdateSchema,
    values,
  );
  const { data } = await gymApi.patch<unknown>(
    `/api/v1/membership/plans/${id}`,
    body,
  );
  return validateApiResponse<MembershipPlan>(planSchema, data, "Plan");
}

async function getSubscriptions(path: string): Promise<MembershipSubscription[]> {
  const subscriptions: MembershipSubscription[] = [];
  const pageSize = 100;
  for (let offset = 0; ; offset += pageSize) {
    const { data } = await gymApi.get<unknown>(path, {
      params: { limit: pageSize, offset },
    });
    const result = validateApiResponse<
      | MembershipSubscription[]
      | { subscriptions: MembershipSubscription[] }
      | { data: MembershipSubscription[] }
    >(
      Joi.alternatives().try(
        subscriptionsSchema,
        subscriptionsDataEnvelopeSchema,
        subscriptionsArraySchema,
      ),
      data,
      "Subscriptions",
    );
    const page = Array.isArray(result)
      ? result
      : "subscriptions" in result
        ? result.subscriptions
        : result.data;
    subscriptions.push(...page);
    if (page.length < pageSize) return subscriptions;
  }
}

export async function getMyMembershipSubscriptions(): Promise<
  MembershipSubscription[]
> {
  return getSubscriptions("/api/v1/membership/subscriptions/me");
}

export async function getMembershipSubscriptions(): Promise<
  MembershipSubscription[]
> {
  return getSubscriptions("/api/v1/membership/subscriptions");
}

export async function requestMembershipSubscription(
  planId: string,
): Promise<MembershipSubscription> {
  const body = validateForm<{ plan_id: string }>(
    subscriptionRequestSchema,
    { plan_id: planId },
  );
  const { data } = await gymApi.post<unknown>(
    "/api/v1/membership/subscriptions/me",
    body,
  );
  return validateApiResponse<MembershipSubscription>(
    subscriptionSchema,
    data,
    "Subscription",
  );
}

export async function reviewMembershipSubscription(
  subscriptionId: string,
  decision: Extract<MembershipSubscriptionStatus, "active" | "rejected">,
): Promise<MembershipSubscription> {
  const id = validateForm<string>(uuidSchema, subscriptionId);
  const body = validateForm<{ decision: string }>(
    reviewSchema,
    { decision },
  );
  const { data } = await gymApi.post<unknown>(
    `/api/v1/membership/subscriptions/${id}/review`,
    body,
  );
  return validateApiResponse<MembershipSubscription>(
    subscriptionSchema,
    data,
    "Subscription",
  );
}

export async function cancelMembershipSubscription(
  subscriptionId: string,
): Promise<MembershipSubscription> {
  const id = validateForm<string>(uuidSchema, subscriptionId);
  const { data } = await gymApi.post<unknown>(
    `/api/v1/membership/subscriptions/me/${id}/cancel`,
  );
  return validateApiResponse<MembershipSubscription>(
    subscriptionSchema,
    data,
    "Subscription",
  );
}
