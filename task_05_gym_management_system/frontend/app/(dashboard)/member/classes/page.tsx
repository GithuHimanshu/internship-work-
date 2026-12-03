import type { Metadata } from "next";
import DashboardView from "@/components/dashboard/DashboardView";
export const metadata: Metadata = { title: "My classes", description: "Your upcoming classes and training sessions." };
export default function Page() { return <DashboardView role="member" section="classes" />; }
