import type { Metadata } from "next";
import DashboardView from "@/components/dashboard/DashboardView";
export const metadata: Metadata = { title: "My membership", description: "Your membership plan and renewal information." };
export default function Page() { return <DashboardView role="member" section="membership" />; }
