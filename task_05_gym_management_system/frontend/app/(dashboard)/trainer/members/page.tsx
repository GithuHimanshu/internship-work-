import type { Metadata } from "next";
import DashboardView from "@/components/dashboard/DashboardView";
export const metadata: Metadata = { title: "My members", description: "Your assigned members and coaching notes." };
export default function Page() { return <DashboardView role="trainer" section="members" />; }
