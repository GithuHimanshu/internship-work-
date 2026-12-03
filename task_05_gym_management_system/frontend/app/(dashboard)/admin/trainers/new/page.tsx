import type { Metadata } from "next";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import TrainerRegistrationForm from "@/components/dashboard/TrainerRegistrationForm";
export const metadata: Metadata = { title: "Add a trainer", description: "Create a trainer profile from the gym admin workspace." };
export default function Page() { return <DashboardLayout role="admin"><TrainerRegistrationForm /></DashboardLayout>; }
