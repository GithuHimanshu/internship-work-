"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { MessageCircle, Send, UserRound } from "lucide-react";
import useSWR from "swr";
import { getApiErrorMessage } from "@/api/errors";
import {
  getMyChat,
  getTrainerMemberChat,
  sendMemberChatMessage,
  sendTrainerChatMessage,
} from "@/api/chat";
import { getMyTrainerMembers } from "@/api/trainers";
import type { ChatConversation } from "@/types/chat";
import type { TrainerMember } from "@/types/trainer";

type Role = "member" | "trainer";

const fieldClass =
  "min-h-11 w-full rounded-lg border border-[#dfe6dc] bg-white px-3 text-sm text-[#1a1c17] outline-none placeholder:text-[#73796b] focus:border-[#416827] focus:ring-2 focus:ring-[#b4f179]/60";

function messageTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    hour: "numeric",
    minute: "2-digit",
    day: "numeric",
    month: "short",
  }).format(date);
}

function ConversationPanel({
  conversation,
  role,
  loading,
  error,
  sending,
  sendError,
  notice,
  onRetry,
  onSend,
}: {
  conversation?: ChatConversation;
  role: Role;
  loading: boolean;
  error?: unknown;
  sending: boolean;
  sendError: string;
  notice: string;
  onRetry: () => void;
  onSend: (body: string) => Promise<boolean>;
}) {
  const [body, setBody] = useState("");
  const messagesRef = useRef<HTMLDivElement>(null);
  const messageInputRef = useRef<HTMLTextAreaElement>(null);
  const otherName =
    role === "member"
      ? conversation?.trainer_name
      : conversation?.member_name;
  const canSend = Boolean(
    conversation &&
      (role === "member" ? conversation.trainer_id : conversation.member_id),
  );
  const isEmptyConversation =
    role === "member" && !conversation?.trainer_id;

  useEffect(() => {
    const list = messagesRef.current;
    if (!list) return;
    const nearBottom =
      list.scrollHeight - list.scrollTop - list.clientHeight < 120;
    if (!nearBottom && notice !== "Message sent.") return;
    list.scrollTo({
      top: list.scrollHeight,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  }, [conversation?.messages.length, loading, notice]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = body.trim();
    if (!message || !canSend || sending) return;
    if (await onSend(message)) setBody("");
  }

  return (
    <section
      aria-label="Private trainer chat"
      className="flex min-h-[min(70vh,680px)] flex-col overflow-hidden rounded-2xl border border-[#dfe6dc] bg-white"
    >
      <header className="flex items-center gap-3 border-b border-[#e3e9df] px-4 py-4 sm:px-5">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#edf4e7] text-[#416827]">
          <UserRound size={18} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="truncate text-sm font-semibold text-[#1a1c17]">
            {loading ? "Loading conversation…" : otherName ?? "Your trainer"}
          </h2>
          <p className="mt-0.5 text-xs text-[#596653]">
            Private member–trainer conversation
          </p>
        </div>
        <MessageCircle
          size={18}
          className="ml-auto shrink-0 text-[#416827]"
          aria-hidden="true"
        />
      </header>

      <div
        ref={messagesRef}
        aria-live="polite"
        aria-label="Conversation messages"
        className="flex-1 space-y-3 overflow-y-auto bg-[#f9faf1] px-3 py-4 sm:px-5"
      >
        {loading ? (
          <div role="status" className="space-y-3">
            {[0, 1, 2].map((item) => (
              <div
                key={item}
                className={`h-14 max-w-[80%] animate-pulse rounded-xl bg-[#edf2e9] ${
                  item % 2 ? "ml-auto" : ""
                }`}
              />
            ))}
            <span className="sr-only">Loading messages…</span>
          </div>
        ) : error ? (
          <div
            role="alert"
            className="rounded-xl border border-[#f1c7c2] bg-[#fff4f2] px-4 py-3 text-sm text-[#842b22]"
          >
            {getApiErrorMessage(error, "The conversation could not be loaded.")}
            <button
              type="button"
              onClick={onRetry}
              className="ml-2 min-h-9 font-semibold underline underline-offset-4"
            >
              Try again
            </button>
          </div>
        ) : isEmptyConversation ? (
          <div className="mx-auto my-auto max-w-sm py-12 text-center">
            <span className="mx-auto grid size-11 place-items-center rounded-full bg-white text-[#416827]">
              <MessageCircle size={18} aria-hidden="true" />
            </span>
            <h3 className="mt-3 text-sm font-semibold text-[#1a1c17]">
              Your trainer chat will appear here
            </h3>
            <p className="mt-1.5 text-sm leading-6 text-[#596653]">
              Ask your gym admin to assign an active trainer before starting a
              private conversation.
            </p>
          </div>
        ) : !conversation?.messages.length ? (
          <div className="mx-auto my-auto max-w-sm py-12 text-center">
            <h3 className="text-sm font-semibold text-[#1a1c17]">
              Start the conversation
            </h3>
            <p className="mt-1.5 text-sm leading-6 text-[#596653]">
              Share a question about your plan or training with{" "}
              {otherName ?? "your coaching partner"}.
            </p>
            {role === "member" && (
              <div className="mt-5 flex flex-wrap justify-center gap-2">
                {[
                  "Can you explain my next workout?",
                  "Could you review my form?",
                  "How should I pace my recovery?",
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => {
                      setBody(prompt);
                      messageInputRef.current?.focus();
                    }}
                    className="min-h-9 rounded-full border border-[#dfe6dc] bg-white px-3 text-xs font-medium text-[#3f4b3b] transition-colors hover:bg-[#edf4e7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            )}
          </div>
        ) : (
          conversation.messages.map((message) => {
            const isOwnMessage = message.sender_role === role;
            return (
              <article
                key={message.id}
                className={`flex ${isOwnMessage ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 sm:max-w-[75%] ${
                    isOwnMessage
                      ? "rounded-br-md bg-[#d5e9c2] text-[#1a1c17]"
                      : "rounded-bl-md border border-[#e3e9df] bg-white text-[#1a1c17]"
                  }`}
                >
                  <p className="whitespace-pre-wrap break-words text-sm leading-5">
                    {message.body}
                  </p>
                  <p
                    className={`mt-1.5 text-right text-[10px] ${
                      isOwnMessage ? "text-[#3f4b3b]" : "text-[#596653]"
                    }`}
                  >
                    {isOwnMessage ? "You" : message.sender_name}
                    {messageTime(message.created_at)
                      ? ` · ${messageTime(message.created_at)}`
                      : ""}
                  </p>
                </div>
              </article>
            );
          })
        )}
      </div>

      {(sendError || notice) && (
        <p
          role={sendError ? "alert" : "status"}
          className={`border-t px-4 py-2 text-xs ${
            sendError
              ? "border-[#f1c7c2] bg-[#fff4f2] text-[#842b22]"
              : "border-[#e3e9df] bg-[#edf4e7] text-[#416827]"
          }`}
        >
          {sendError || notice}
        </p>
      )}
      <form
        onSubmit={submit}
        className="flex items-end gap-2 border-t border-[#e3e9df] bg-white p-3 sm:p-4"
      >
        <label htmlFor="chat-message" className="sr-only">
          Write a message
        </label>
        <textarea
          ref={messageInputRef}
          id="chat-message"
          value={body}
          onChange={(event) => setBody(event.target.value.slice(0, 2000))}
          maxLength={2000}
          rows={2}
          disabled={!canSend || loading || Boolean(error)}
          placeholder={
            canSend ? "Write a message…" : "Chat is available after assignment"
          }
          className={`${fieldClass} min-h-11 resize-y py-2.5 disabled:bg-[#f3f4eb] disabled:text-[#73796b]`}
        />
        <button
          type="submit"
          disabled={!canSend || loading || sending || !body.trim()}
          className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg bg-[#b4f179] px-3.5 text-sm font-semibold text-[#10170c] transition-colors hover:bg-[#c5f59a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827] disabled:cursor-not-allowed disabled:opacity-45"
        >
          <Send size={15} aria-hidden="true" />
          <span className="hidden sm:inline">{sending ? "Sending…" : "Send"}</span>
        </button>
      </form>
    </section>
  );
}

function MemberChat() {
  const {
    data: conversation,
    error,
    isLoading,
    mutate,
  } = useSWR("chat/member", getMyChat, { refreshInterval: 10000 });
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [notice, setNotice] = useState("");

  async function send(body: string): Promise<boolean> {
    setSending(true);
    setSendError("");
    setNotice("");
    try {
      await sendMemberChatMessage(body);
      setNotice("Message sent.");
      try {
        await mutate();
      } catch {
        setSendError("Message sent, but the conversation could not be refreshed.");
      }
      return true;
    } catch (sendFailure) {
      setSendError(
        getApiErrorMessage(sendFailure, "Your message could not be sent."),
      );
      return false;
    } finally {
      setSending(false);
    }
  }

  return (
    <ConversationPanel
      conversation={conversation}
      role="member"
      loading={isLoading}
      error={error}
      sending={sending}
      sendError={sendError}
      notice={notice}
      onRetry={() => void mutate()}
      onSend={send}
    />
  );
}

function TrainerChat() {
  const {
    data: members = [],
    error: membersError,
    isLoading: membersLoading,
    mutate: reloadMembers,
  } = useSWR("chat/trainer/members", getMyTrainerMembers);
  const activeMembers = members.filter((member) => member.is_active);
  const [selectedMemberId, setSelectedMemberId] = useState("");
  useEffect(() => {
    if (
      activeMembers.length > 0 &&
      !activeMembers.some((member) => member.id === selectedMemberId)
    ) {
      setSelectedMemberId(activeMembers[0].id);
    }
  }, [activeMembers, selectedMemberId]);
  const selectedMember = activeMembers.find(
    (member) => member.id === selectedMemberId,
  );
  const {
    data: conversation,
    error,
    isLoading,
    mutate,
  } = useSWR(
    selectedMember ? `chat/trainer/${selectedMember.id}` : null,
    () => getTrainerMemberChat(selectedMemberId),
    { refreshInterval: 10000 },
  );
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [notice, setNotice] = useState("");

  async function send(body: string): Promise<boolean> {
    if (!selectedMember) return false;
    setSending(true);
    setSendError("");
    setNotice("");
    try {
      await sendTrainerChatMessage(selectedMember.id, body);
      setNotice("Message sent.");
      try {
        await mutate();
      } catch {
        setSendError("Message sent, but the conversation could not be refreshed.");
      }
      return true;
    } catch (sendFailure) {
      setSendError(
        getApiErrorMessage(sendFailure, "Your message could not be sent."),
      );
      return false;
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="min-w-0">
      <header className="mb-6">
        <h1 className="text-[28px] font-semibold tracking-[-.04em] text-[#1a1c17] sm:text-[36px]">
          Member chat
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#596653] sm:text-base">
          Private conversations with members currently assigned to you.
        </p>
      </header>
      {membersError ? (
        <div role="alert" className="mb-4 rounded-lg bg-[#fff4f2] px-4 py-3 text-sm text-[#842b22]">
          <p>{getApiErrorMessage(membersError, "Your assigned members could not be loaded.")}</p>
          <button
            type="button"
            onClick={() => void reloadMembers()}
            className="mt-1 min-h-9 font-semibold underline underline-offset-4"
          >
            Try again
          </button>
        </div>
      ) : membersLoading ? (
        <p role="status" className="mb-4 text-sm text-[#596653]">
          Loading assigned members…
        </p>
      ) : activeMembers.length === 0 ? (
        <p className="mb-4 rounded-lg border border-[#dfe6dc] bg-white px-4 py-3 text-sm leading-6 text-[#596653]">
          No active assigned members are available to chat with yet.
        </p>
      ) : (
        <label className="mb-4 block max-w-sm text-xs font-semibold text-[#43493d]">
          Choose a member
          <select
            value={selectedMemberId}
            onChange={(event) => {
              setSelectedMemberId(event.target.value);
              setSendError("");
              setNotice("");
            }}
            className={`${fieldClass} mt-1`}
          >
            {activeMembers.map((member: TrainerMember) => (
              <option key={member.id} value={member.id}>
                {member.full_name}
              </option>
            ))}
          </select>
        </label>
      )}
      {selectedMember && (
        <ConversationPanel
          key={selectedMember.id}
          conversation={conversation}
          role="trainer"
          loading={isLoading}
          error={error}
          sending={sending}
          sendError={sendError}
          notice={notice}
          onRetry={() => void mutate()}
          onSend={send}
        />
      )}
    </div>
  );
}

export default function ChatDashboard({ role }: { role: Role }) {
  if (role === "trainer") return <TrainerChat />;

  return (
    <div className="min-w-0">
      <header className="mb-6">
        <h1 className="text-[28px] font-semibold tracking-[-.04em] text-[#1a1c17] sm:text-[36px]">
          Chat with your trainer
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#596653] sm:text-base">
          Ask questions and stay in touch with your assigned coach.
        </p>
      </header>
      <MemberChat />
      <p className="mt-3 text-xs leading-5 text-[#596653]">
        Messages are visible only to you and your currently assigned trainer.
      </p>
    </div>
  );
}
