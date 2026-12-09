import type { Metadata } from "next";
import WorkoutDashboard from "@/components/dashboard/WorkoutDashboard";

export const metadata: Metadata = {
  title: "My workout plan",
  description: "View your trainer-assigned workout routine.",
};

export default function MemberWorkoutsPage() {
  return <WorkoutDashboard role="member" />;
}
