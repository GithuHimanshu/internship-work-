export type MembershipPlan = {
  id: string;
  name: string;
  duration_days: number;
  price_inr: number | string;
  description: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type MembershipPlanInput = {
  name: string;
  duration_days: number;
  price_inr: number;
  description?: string | null;
};

export type MembershipPlanUpdateInput = Partial<MembershipPlanInput> & {
  is_active?: boolean;
};

export type MembershipSubscriptionStatus =
  | "pending"
  | "active"
  | "rejected"
  | "cancelled"
  | "expired";

export type MembershipSubscription = {
  id: string;
  member_id: string;
  member_name: string;
  plan_id: string;
  renewal_of_subscription_id: string | null;
  plan_name: string;
  duration_days: number;
  price_inr: number | string;
  status: MembershipSubscriptionStatus;
  created_at: string;
  activated_at: string | null;
  expires_at: string | null;
};
