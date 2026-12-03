import type { Metadata } from "next";
import DashboardView from "@/components/dashboard/DashboardView";
export const metadata: Metadata = { title: "Trainers", description: "Manage the trainers in your gym." };
export default function Page() { return <DashboardView role="admin" section="trainers" />; }
