import type { Metadata } from "next";
import DashboardView from "@/components/dashboard/DashboardView";

export const metadata: Metadata = {
  title: "Member requests",
  description: "Review trainer and membership plan change requests.",
};

export default function Page() {
  return <DashboardView role="admin" section="requests" />;
}
