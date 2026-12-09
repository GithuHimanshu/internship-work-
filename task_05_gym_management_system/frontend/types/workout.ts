export type WorkoutExercise = {
  id: string;
  day_label: string;
  name: string;
  sets: number;
  reps: string;
  rest_seconds: number | null;
  notes: string | null;
};

export type WorkoutPlan = {
  id: string;
  member_id: string;
  member_name: string;
  trainer_id: string;
  trainer_name: string;
  title: string;
  notes: string | null;
  exercises: WorkoutExercise[];
  created_at: string;
  updated_at: string;
};

export type WorkoutPlanHistoryExercise = Omit<WorkoutExercise, "id">;

export type WorkoutPlanHistory = {
  id: string;
  workout_plan_id: string;
  member_id: string;
  trainer_id: string;
  trainer_name: string;
  title: string;
  notes: string | null;
  exercises: WorkoutPlanHistoryExercise[];
  saved_at: string;
};

export type WorkoutExerciseInput = Omit<WorkoutExercise, "id">;

export type WorkoutPlanInput = {
  title: string;
  notes: string | null;
  exercises: WorkoutExerciseInput[];
};
