import type { Metadata } from "next";
import DashboardView from "@/components/dashboard/DashboardView";
export const metadata: Metadata = {
  title: "Class schedule",
  description: "Class scheduling is not connected in this workspace yet.",
};
export default function Page() { return <DashboardView role="trainer" section="classes" />; }
