"use client";

import { useState } from "react";
import { ArrowRight, Check, Clock3, Users, X } from "lucide-react";
import Link from "next/link";
import useSWR from "swr";
import { getApiErrorMessage } from "@/api/errors";
import {
  getAdminMembershipPlanChangeRequests,
  getAdminTrainerChangeRequests,
  reviewMembershipPlanChangeRequest,
  reviewTrainerChangeRequest,
} from "@/api/member-features";
import type {
  MembershipPlanChangeRequest,
  TrainerChangeRequest,
} from "@/types/member-features";

function formatDate(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function Status({ value }: { value: string }) {
  const classes =
    value === "pending"
      ? "bg-amber-100 text-amber-800"
      : value === "approved"
        ? "bg-[#d5e9c2] text-[#416827]"
        : "bg-[#edf2e9] text-[#596653]";
  return (
    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${classes}`}>
      {value}
    </span>
  );
}

export default function MemberRequestsDashboard() {
  const {
    data: trainerRequests = [],
    error: trainerError,
    isLoading: trainerLoading,
    mutate: reloadTrainerRequests,
  } = useSWR("admin/trainer-change-requests", getAdminTrainerChangeRequests);
  const {
    data: planRequests = [],
    error: planError,
    isLoading: planLoading,
    mutate: reloadPlanRequests,
  } = useSWR("admin/membership-change-requests", getAdminMembershipPlanChangeRequests);
  const [busyId, setBusyId] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  const pendingTrainerRequests = trainerRequests.filter(
    (request) => request.status === "pending",
  ).length;
  const pendingPlanRequests = planRequests.filter(
    (request) => request.status === "pending",
  ).length;

  async function reviewTrainer(
    request: TrainerChangeRequest,
    decision: "approved" | "rejected",
  ) {
    setBusyId(request.id);
    setActionError("");
    setNotice("");
    try {
      await reviewTrainerChangeRequest(request.id, decision);
      setNotice(
        decision === "approved"
          ? `${request.member_name} is now assigned to ${request.requested_trainer_name}.`
          : "Trainer change request rejected.",
      );
      await reloadTrainerRequests();
    } catch (reviewError) {
      setActionError(
        getApiErrorMessage(reviewError, "Trainer request could not be reviewed."),
      );
    } finally {
      setBusyId("");
    }
  }

  async function reviewPlan(
    request: MembershipPlanChangeRequest,
    decision: "approved" | "rejected",
  ) {
    setBusyId(request.id);
    setActionError("");
    setNotice("");
    try {
      await reviewMembershipPlanChangeRequest(request.id, decision);
      setNotice(
        decision === "approved"
          ? `${request.member_name}’s plan has been changed to ${request.requested_plan_name}.`
          : "Membership plan change request rejected.",
      );
      await reloadPlanRequests();
    } catch (reviewError) {
      setActionError(
        getApiErrorMessage(reviewError, "Plan change request could not be reviewed."),
      );
    } finally {
      setBusyId("");
    }
  }

  function retryAll() {
    if (trainerError) void reloadTrainerRequests();
    if (planError) void reloadPlanRequests();
  }

  return (
    <div className="min-w-0">
      <header className="mb-7">
        <h1 className="text-[28px] font-semibold tracking-[-.04em] text-[#1a1c17] sm:text-[36px]">
          Member requests
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#596653] sm:text-base">
          Review coaching changes and membership plan requests from your gym members.
        </p>
      </header>

      <section
        aria-label="Requests summary"
        className="rounded-2xl border border-[#dfe6dc] bg-white px-4 py-4 sm:px-6"
      >
        <dl className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="text-sm text-[#596653]">Trainer changes awaiting review</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-[#1a1c17]">
              {trainerLoading ? "—" : pendingTrainerRequests}
            </dd>
          </div>
          <div className="border-t border-[#e3e9df] pt-4 sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
            <dt className="text-sm text-[#596653]">Plan changes awaiting review</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums text-[#1a1c17]">
              {planLoading ? "—" : pendingPlanRequests}
            </dd>
          </div>
        </dl>
      </section>

      {(actionError || notice) && (
        <p
          role={actionError ? "alert" : "status"}
          className={`mt-4 rounded-lg px-4 py-3 text-sm ${
            actionError
              ? "bg-[#fff4f2] text-[#842b22]"
              : "bg-[#edf4e7] text-[#416827]"
          }`}
        >
          {actionError || notice}
        </p>
      )}

      <section className="mt-5 rounded-2xl border border-[#dfe6dc] bg-white p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#1a1c17]">Trainer change requests</h2>
            <p className="mt-1 text-sm leading-6 text-[#596653]">
              Approving assigns the requested active trainer immediately.
            </p>
          </div>
          <Users size={18} className="mt-1 shrink-0 text-[#416827]" aria-hidden="true" />
        </div>
        {trainerLoading ? (
          <p role="status" className="py-6 text-sm text-[#596653]">Loading trainer requests…</p>
        ) : trainerError ? (
          <p role="alert" className="py-6 text-sm text-[#842b22]">
            {getApiErrorMessage(trainerError, "Trainer requests could not be loaded.")}
            <button type="button" onClick={() => void reloadTrainerRequests()} className="ml-2 font-semibold underline underline-offset-4">
              Retry
            </button>
          </p>
        ) : trainerRequests.length === 0 ? (
          <p className="py-6 text-sm text-[#596653]">No trainer change requests yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-[#e3e9df]">
            {trainerRequests.map((request) => (
              <li key={request.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-[#1a1c17]">{request.member_name}</h3>
                    <Status value={request.status} />
                  </div>
                  <p className="mt-1 text-sm text-[#3f4b3b]">
                    {request.current_trainer_name ?? "Unassigned"}{" "}
                    <ArrowRight size={13} className="mx-1 inline" aria-hidden="true" />
                    {request.requested_trainer_name}
                  </p>
                  {request.message && (
                    <p className="mt-1 max-w-2xl text-xs leading-5 text-[#596653]">
                      “{request.message}”
                    </p>
                  )}
                  <p className="mt-1 text-xs text-[#73796b]">Submitted {formatDate(request.created_at)}</p>
                </div>
                {request.status === "pending" && (
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      disabled={Boolean(busyId)}
                      onClick={() => void reviewTrainer(request, "approved")}
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-[#b4f179] px-3 text-xs font-semibold text-[#10170c] disabled:opacity-50"
                    >
                      <Check size={14} aria-hidden="true" />
                      {busyId === request.id ? "Saving…" : "Approve"}
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(busyId)}
                      onClick={() => void reviewTrainer(request, "rejected")}
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#dfe6dc] px-3 text-xs font-semibold text-[#43493d] disabled:opacity-50"
                    >
                      <X size={14} aria-hidden="true" />
                      Reject
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="mt-5 rounded-2xl border border-[#dfe6dc] bg-white p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#1a1c17]">Membership plan changes</h2>
            <p className="mt-1 text-sm leading-6 text-[#596653]">
              Approval switches plans immediately and preserves the member’s current expiry date. No online payment is collected.
            </p>
          </div>
          <Clock3 size={18} className="mt-1 shrink-0 text-[#416827]" aria-hidden="true" />
        </div>
        {planLoading ? (
          <p role="status" className="py-6 text-sm text-[#596653]">Loading plan requests…</p>
        ) : planError ? (
          <p role="alert" className="py-6 text-sm text-[#842b22]">
            {getApiErrorMessage(planError, "Plan change requests could not be loaded.")}
            <button type="button" onClick={() => void reloadPlanRequests()} className="ml-2 font-semibold underline underline-offset-4">
              Retry
            </button>
          </p>
        ) : planRequests.length === 0 ? (
          <p className="py-6 text-sm text-[#596653]">No plan change requests yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-[#e3e9df]">
            {planRequests.map((request) => (
              <li key={request.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-[#1a1c17]">{request.member_name}</h3>
                    <Status value={request.status} />
                  </div>
                  <p className="mt-1 text-sm text-[#3f4b3b]">
                    {request.current_plan_name}
                    <ArrowRight size={13} className="mx-1 inline" aria-hidden="true" />
                    {request.requested_plan_name} · ₹{Number(request.requested_price_inr).toLocaleString("en-IN")}
                  </p>
                  <p className="mt-1 text-xs text-[#73796b]">Submitted {formatDate(request.created_at)}</p>
                </div>
                {request.status === "pending" && (
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      disabled={Boolean(busyId)}
                      onClick={() => void reviewPlan(request, "approved")}
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-[#b4f179] px-3 text-xs font-semibold text-[#10170c] disabled:opacity-50"
                    >
                      <Check size={14} aria-hidden="true" />
                      {busyId === request.id ? "Saving…" : "Approve"}
                    </button>
                    <button
                      type="button"
                      disabled={Boolean(busyId)}
                      onClick={() => void reviewPlan(request, "rejected")}
                      className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#dfe6dc] px-3 text-xs font-semibold text-[#43493d] disabled:opacity-50"
                    >
                      <X size={14} aria-hidden="true" />
                      Reject
                    </button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <Link
        href="/admin/members"
        className="mt-5 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[#416827] underline-offset-4 hover:underline"
      >
        Manage members <ArrowRight size={14} aria-hidden="true" />
      </Link>
      {(trainerError || planError) && (
        <button type="button" onClick={retryAll} className="ml-4 text-sm font-semibold text-[#416827] underline underline-offset-4">
          Retry all
        </button>
      )}
    </div>
  );
}
