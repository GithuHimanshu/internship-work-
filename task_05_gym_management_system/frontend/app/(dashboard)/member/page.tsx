import type { Metadata } from "next";
import DashboardView from "@/components/dashboard/DashboardView";

export const metadata: Metadata = {
  title: "Member dashboard",
  description: "Review your profile and account details.",
};
export default function MemberPage() { return <DashboardView role="member" />; }
