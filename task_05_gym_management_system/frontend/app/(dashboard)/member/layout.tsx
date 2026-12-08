import type { ReactNode } from "react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";

export default function MemberLayout({ children }: { children: ReactNode }) {
  return <DashboardLayout role="member">{children}</DashboardLayout>;
}
