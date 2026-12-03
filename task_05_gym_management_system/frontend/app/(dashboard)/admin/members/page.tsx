import type { Metadata } from "next";
import DashboardView from "@/components/dashboard/DashboardView";
export const metadata: Metadata = { title: "Members", description: "Manage your gym members." };
export default function Page() { return <DashboardView role="admin" section="members" />; }
