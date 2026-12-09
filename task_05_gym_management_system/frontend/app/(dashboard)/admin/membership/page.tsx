import type { Metadata } from "next";
import DashboardView from "@/components/dashboard/DashboardView";

export const metadata: Metadata = {
  title: "Plans & subscriptions",
  description: "Manage gym plans and review member subscription requests.",
};

export default function Page() {
  return <DashboardView role="admin" section="membership" />;
}
