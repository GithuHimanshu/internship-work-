export type FitnessMetric = "weight_kg" | "waist_cm" | "body_fat_percent";
export type FitnessGoalStatus = "active" | "completed" | "archived";
export type RequestStatus = "pending" | "approved" | "rejected";

export type WorkoutCompletion = {
  id: string;
  plan_id: string;
  plan_title: string;
  day_label: string;
  completion_date: string;
  completed_at: string;
};

export type FitnessGoal = {
  id: string;
  title: string;
  metric: FitnessMetric;
  target_value: number | string;
  target_direction: "at_most" | "at_least";
  target_date: string | null;
  status: FitnessGoalStatus;
  created_at: string;
};

export type FitnessProgressEntry = {
  id: string;
  metric: FitnessMetric;
  value: number | string;
  recorded_on: string;
  note: string | null;
  created_at: string;
};

export type FitnessProgress = {
  goals: FitnessGoal[];
  entries: FitnessProgressEntry[];
};

export type FitnessGoalInput = {
  title: string;
  metric: FitnessMetric;
  target_value: number;
  target_direction: "at_most" | "at_least";
  target_date: string | null;
};

export type FitnessProgressEntryInput = {
  metric: FitnessMetric;
  value: number;
  recorded_on: string;
  note: string | null;
};

export type TrainerOption = {
  id: string;
  full_name: string;
  email: string | null;
  specialization: string;
  experience_years: number;
};

export type TrainerChangeRequest = {
  id: string;
  member_id: string;
  member_name: string;
  current_trainer_id: string | null;
  current_trainer_name: string | null;
  requested_trainer_id: string;
  requested_trainer_name: string;
  message: string | null;
  status: RequestStatus;
  created_at: string;
  reviewed_at: string | null;
};

export type MembershipPlanChangeRequest = {
  id: string;
  member_id: string;
  member_name: string;
  active_subscription_id: string;
  current_plan_name: string;
  requested_plan_id: string;
  requested_plan_name: string;
  requested_price_inr: number | string;
  status: RequestStatus;
  created_at: string;
  reviewed_at: string | null;
};
