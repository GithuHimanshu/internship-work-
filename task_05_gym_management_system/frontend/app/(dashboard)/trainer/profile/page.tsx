import type { Metadata } from "next";
import TrainerProfile from "@/components/dashboard/TrainerProfile";

export const metadata: Metadata = {
  title: "My trainer profile",
  description: "View and update your trainer profile.",
};

export default function TrainerProfilePage() {
  return <TrainerProfile />;
}
