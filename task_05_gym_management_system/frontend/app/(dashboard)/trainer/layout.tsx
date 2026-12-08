import type { ReactNode } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";

export default function TrainerLayout({ children }: { children: ReactNode }) {
  return <DashboardLayout role="trainer">{children}</DashboardLayout>;
}
