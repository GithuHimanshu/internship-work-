import type { Metadata } from "next";
import ChatDashboard from "@/components/dashboard/ChatDashboard";

export const metadata: Metadata = {
  title: "Member chat",
  description: "Private messages with members assigned to you.",
};

export default function TrainerChatPage() {
  return <ChatDashboard role="trainer" />;
}
