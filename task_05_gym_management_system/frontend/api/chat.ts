import Joi from "joi";
import { gymApi } from "@/api/client";
import { validateApiResponse, validateForm } from "@/lib/validation";
import type { ChatConversation, ChatMessage } from "@/types/chat";

const uuidSchema = Joi.string().guid().required();
const chatMessageSchema = Joi.object({
  id: uuidSchema,
  sender_role: Joi.string().valid("member", "trainer").required(),
  sender_name: Joi.string().required(),
  body: Joi.string().required(),
  created_at: Joi.string().isoDate().required(),
}).required();
const conversationSchema = Joi.object({
  member_id: uuidSchema,
  member_name: Joi.string().required(),
  trainer_id: uuidSchema.allow(null).required(),
  trainer_name: Joi.string().allow(null).required(),
  messages: Joi.array().items(chatMessageSchema.optional()).required(),
}).required();
const messageInputSchema = Joi.object({
  body: Joi.string().trim().min(1).max(2000).required(),
}).required();

export async function getMyChat(): Promise<ChatConversation> {
  const { data } = await gymApi.get<unknown>("/api/v1/chat/me");
  return validateApiResponse<ChatConversation>(
    conversationSchema,
    data,
    "Chat",
  );
}

export async function getTrainerMemberChat(
  memberId: string,
): Promise<ChatConversation> {
  const id = validateForm<string>(uuidSchema, memberId);
  const { data } = await gymApi.get<unknown>(
    `/api/v1/chat/members/${id}`,
  );
  return validateApiResponse<ChatConversation>(
    conversationSchema,
    data,
    "Chat",
  );
}

export async function sendChatMessage(
  path: string,
  body: string,
): Promise<ChatMessage> {
  const values = validateForm<{ body: string }>(messageInputSchema, { body });
  const { data } = await gymApi.post<unknown>(path, values);
  return validateApiResponse<ChatMessage>(
    chatMessageSchema,
    data,
    "Chat message",
  );
}

export function sendMemberChatMessage(body: string): Promise<ChatMessage> {
  return sendChatMessage("/api/v1/chat/me/messages", body);
}

export function sendTrainerChatMessage(
  memberId: string,
  body: string,
): Promise<ChatMessage> {
  const id = validateForm<string>(uuidSchema, memberId);
  return sendChatMessage(`/api/v1/chat/members/${id}/messages`, body);
}
