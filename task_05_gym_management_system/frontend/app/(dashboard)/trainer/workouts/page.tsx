import type { Metadata } from "next";
import WorkoutDashboard from "@/components/dashboard/WorkoutDashboard";

export const metadata: Metadata = {
  title: "Workout plans",
  description: "Create and manage workout plans for assigned members.",
};

export default function TrainerWorkoutsPage() {
  return <WorkoutDashboard role="trainer" />;
}
