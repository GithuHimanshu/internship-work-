import type { Metadata } from "next";
import DashboardView from "@/components/dashboard/DashboardView";
export const metadata: Metadata = {
  title: "Membership",
  description: "Membership management is not connected in this workspace yet.",
};
export default function Page() { return <DashboardView role="member" section="membership" />; }
