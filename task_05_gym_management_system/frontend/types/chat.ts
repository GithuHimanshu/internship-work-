export type ChatMessage = {
  id: string;
  sender_role: "member" | "trainer";
  sender_name: string;
  body: string;
  created_at: string;
};

export type ChatConversation = {
  member_id: string;
  member_name: string;
  trainer_id: string | null;
  trainer_name: string | null;
  messages: ChatMessage[];
};
