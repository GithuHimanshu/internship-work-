import type { Metadata } from "next";
import DashboardView from "@/components/dashboard/DashboardView";

export const metadata: Metadata = { title: "Member dashboard", description: "Your membership, classes and next steps at a glance." };
export default function MemberPage() { return <DashboardView role="member" />; }
