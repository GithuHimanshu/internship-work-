import type { Metadata } from "next";
import DashboardView from "@/components/dashboard/DashboardView";

export const metadata: Metadata = { title: "My profile", description: "Review your member profile details." };
export default function MemberProfilePage() { return <DashboardView role="member" section="profile" />; }
