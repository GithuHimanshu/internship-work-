"use client";

import { useEffect, useState, type FormEvent } from "react";
import { ArrowRight, MessageCircle, UserRound } from "lucide-react";
import Link from "next/link";
import useSWR from "swr";
import { getApiErrorMessage } from "@/api/errors";
import {
  getAvailableTrainers,
  getMyTrainerChangeRequests,
  requestTrainerChange,
} from "@/api/member-features";
import type { TrainerSummary } from "@/types/member";

const fieldClass =
  "mt-1.5 min-h-10 w-full rounded-lg border border-[#dfe6dc] bg-white px-3 text-sm text-[#1a1c17] outline-none focus:border-[#416827] focus:ring-2 focus:ring-[#b4f179]/60";

function formatRequestDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

export default function MemberTrainerPanel({
  trainer,
}: {
  trainer: TrainerSummary | null | undefined;
}) {
  const {
    data: availableTrainers = [],
    error: trainersError,
    isLoading: trainersLoading,
    mutate: reloadTrainers,
  } = useSWR("member/available-trainers", getAvailableTrainers);
  const {
    data: requests = [],
    error: requestsError,
    isLoading: requestsLoading,
    mutate: reloadRequests,
  } = useSWR("member/trainer-change-requests", getMyTrainerChangeRequests);
  const [selectedTrainerId, setSelectedTrainerId] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  const pendingRequest = requests.find((request) => request.status === "pending");
  const selectableTrainers = availableTrainers.filter(
    (option) => option.id !== trainer?.id,
  );

  useEffect(() => {
    if (
      selectableTrainers.length > 0 &&
      !selectableTrainers.some((option) => option.id === selectedTrainerId)
    ) {
      setSelectedTrainerId(selectableTrainers[0].id);
    }
  }, [selectableTrainers, selectedTrainerId]);

  async function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedTrainerId || submitting) return;
    setSubmitting(true);
    setActionError("");
    setNotice("");
    try {
      await requestTrainerChange(selectedTrainerId, message.trim() || null);
      setMessage("");
      setNotice("Request sent. Your gym admin will review the trainer change.");
      await reloadRequests();
    } catch (requestError) {
      setActionError(
        getApiErrorMessage(requestError, "Trainer change request could not be sent."),
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section
      aria-labelledby="member-trainer-heading"
      className="mt-5 rounded-2xl border border-[#dfe6dc] bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="member-trainer-heading"
            className="text-xl font-semibold text-[#1a1c17]"
          >
            Your trainer
          </h2>
          <p className="mt-1 text-sm leading-6 text-[#596653]">
            Get coaching support or ask your gym admin to change your assignment.
          </p>
        </div>
        <UserRound size={19} className="mt-1 text-[#416827]" aria-hidden="true" />
      </div>

      {trainer ? (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl bg-[#f3f6ef] px-4 py-4">
          <div className="min-w-0">
            <p className="font-semibold text-[#1a1c17]">{trainer.full_name}</p>
            <p className="mt-1 text-sm text-[#596653]">
              {trainer.specialization} · {trainer.experience_years}{" "}
              {trainer.experience_years === 1 ? "year" : "years"} experience
            </p>
            <p className="mt-1 text-xs text-[#596653]">
              {trainer.phone}
              {trainer.email ? ` · ${trainer.email}` : ""}
            </p>
          </div>
          <Link
            href="/member/chat"
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#cfdac7] bg-white px-3 text-sm font-semibold text-[#416827] transition-colors hover:bg-[#edf4e7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827]"
          >
            <MessageCircle size={15} aria-hidden="true" />
            Ask your trainer
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <p className="mt-4 rounded-xl border border-dashed border-[#cfdac7] px-4 py-4 text-sm leading-6 text-[#596653]">
          No trainer is assigned yet. Choose an active trainer below to request
          coaching support.
        </p>
      )}

      <form
        onSubmit={submitRequest}
        className="mt-5 grid gap-3 border-t border-[#e3e9df] pt-5 sm:grid-cols-[minmax(0,1fr)_auto]"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="text-xs font-semibold text-[#43493d]">
            {trainer ? "Request a different trainer" : "Choose a trainer"}
            {trainersLoading ? (
              <span className="mt-2 block font-normal text-[#596653]">Loading active trainers…</span>
            ) : trainersError ? (
              <span role="alert" className="mt-2 block font-normal text-[#842b22]">
                {getApiErrorMessage(trainersError, "Trainer options could not be loaded.")}
                <button
                  type="button"
                  onClick={() => void reloadTrainers()}
                  className="ml-2 font-semibold underline underline-offset-4"
                >
                  Retry
                </button>
              </span>
            ) : selectableTrainers.length === 0 ? (
              <span className="mt-2 block font-normal text-[#596653]">
                {trainer ? "No other active trainers are available." : "No active trainers are available yet."}
              </span>
            ) : (
              <select
                required
                value={selectedTrainerId}
                onChange={(event) => setSelectedTrainerId(event.target.value)}
                disabled={Boolean(pendingRequest) || submitting}
                className={fieldClass}
              >
                {selectableTrainers.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.full_name} · {option.specialization}
                  </option>
                ))}
              </select>
            )}
          </label>
          <label className="text-xs font-semibold text-[#43493d]">
            Note for the admin <span className="font-normal text-[#73796b]">(optional)</span>
            <input
              maxLength={500}
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Share any scheduling or coaching preferences"
              disabled={Boolean(pendingRequest) || submitting}
              className={fieldClass}
            />
          </label>
        </div>
        <button
          type="submit"
          disabled={
            !selectedTrainerId ||
            Boolean(pendingRequest) ||
            submitting ||
            trainersLoading ||
            Boolean(trainersError)
          }
          className="inline-flex min-h-10 items-center justify-center self-end rounded-lg bg-[#b4f179] px-4 text-sm font-semibold text-[#10170c] transition-colors hover:bg-[#c5f59a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827] disabled:cursor-not-allowed disabled:opacity-55"
        >
          {submitting ? "Sending…" : pendingRequest ? "Request pending" : "Send request"}
        </button>
      </form>

      {(actionError || notice) && (
        <p
          role={actionError ? "alert" : "status"}
          className={`mt-3 rounded-lg px-3 py-2 text-sm ${
            actionError
              ? "bg-[#fff4f2] text-[#842b22]"
              : "bg-[#edf4e7] text-[#416827]"
          }`}
        >
          {actionError || notice}
        </p>
      )}
      {!requestsError && !requestsLoading && requests.length > 0 && (
        <div className="mt-5 border-t border-[#e3e9df] pt-4">
          <h3 className="text-sm font-semibold text-[#1a1c17]">Request history</h3>
          <ul className="mt-2 divide-y divide-[#e3e9df]">
            {requests.slice(0, 3).map((request) => (
              <li key={request.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                <span className="text-[#3f4b3b]">
                  {request.current_trainer_name
                    ? `${request.current_trainer_name} → ${request.requested_trainer_name}`
                    : `Request ${request.requested_trainer_name}`}
                </span>
                <span className="text-xs capitalize text-[#596653]">
                  {request.status} · {formatRequestDate(request.created_at)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {requestsError && (
        <p role="alert" className="mt-3 text-sm text-[#842b22]">
          {getApiErrorMessage(requestsError, "Request history could not be loaded.")}
          <button
            type="button"
            onClick={() => void reloadRequests()}
            className="ml-2 font-semibold underline underline-offset-4"
          >
            Retry
          </button>
        </p>
      )}
    </section>
  );
}
