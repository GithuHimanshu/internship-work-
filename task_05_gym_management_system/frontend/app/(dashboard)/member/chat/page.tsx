import type { Metadata } from "next";
import ChatDashboard from "@/components/dashboard/ChatDashboard";

export const metadata: Metadata = {
  title: "Chat with your trainer",
  description: "Private messages with your assigned trainer.",
};

export default function MemberChatPage() {
  return <ChatDashboard role="member" />;
}
