import type { Metadata } from "next";
import DashboardView from "@/components/dashboard/DashboardView";

export const metadata: Metadata = { title: "Admin dashboard", description: "A preview of your gym management workspace." };
export default function AdminPage() { return <DashboardView role="admin" />; }
