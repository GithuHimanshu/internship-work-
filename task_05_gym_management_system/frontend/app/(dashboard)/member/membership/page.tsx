import type { Metadata } from "next";
import DashboardView from "@/components/dashboard/DashboardView";
export const metadata: Metadata = {
  title: "Plans & subscription",
  description: "Browse gym membership plans and manage your subscription.",
};
export default function Page() {
  return <DashboardView role="member" section="membership" />;
}
