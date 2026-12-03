import type { Metadata } from "next";
import DashboardView from "@/components/dashboard/DashboardView";

export const metadata: Metadata = { title: "Trainer dashboard", description: "Your coaching sessions and members in one focused workspace." };
export default function TrainerPage() { return <DashboardView role="trainer" />; }
