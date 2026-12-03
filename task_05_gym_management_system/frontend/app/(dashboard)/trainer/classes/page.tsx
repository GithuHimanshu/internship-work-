import type { Metadata } from "next";
import DashboardView from "@/components/dashboard/DashboardView";
export const metadata: Metadata = { title: "My classes", description: "Your upcoming coaching sessions." };
export default function Page() { return <DashboardView role="trainer" section="classes" />; }
