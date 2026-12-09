"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Clock3,
  Dumbbell,
  History,
  Mail,
  Phone,
  Search,
  UserRound,
  X,
} from "lucide-react";
import useSWR from "swr";
import { getApiErrorMessage } from "@/api/errors";
import { getMyTrainerMembers } from "@/api/trainers";
import {
  getMemberWorkoutPlan,
  getMemberWorkoutPlanHistory,
} from "@/api/workouts";
import type { TrainerMember } from "@/types/trainer";
import type {
  WorkoutPlan,
  WorkoutPlanHistory,
  WorkoutPlanHistoryExercise,
} from "@/types/workout";

const PAGE_SIZE = 8;

function formatDate(value?: string | null) {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function formatDateTime(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function initials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase() ?? "")
    .join("");
}

function groupExercises(exercises: WorkoutPlanHistoryExercise[]) {
  return exercises.reduce<Record<string, WorkoutPlanHistoryExercise[]>>(
    (groups, exercise) => {
      groups[exercise.day_label] ??= [];
      groups[exercise.day_label].push(exercise);
      return groups;
    },
    {},
  );
}

function PlanVersion({
  version,
  isLatest,
}: {
  version: WorkoutPlanHistory;
  isLatest: boolean;
}) {
  const exerciseGroups = groupExercises(version.exercises);

  return (
    <details
      open={isLatest}
      className="group border-t border-[#e3e9df] first:border-t-0"
    >
      <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 py-3.5 outline-none focus-visible:rounded-lg focus-visible:ring-2 focus-visible:ring-[#416827] [&::-webkit-details-marker]:hidden">
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#edf4e7] text-[#416827]">
          <History size={15} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="truncate text-sm font-semibold text-[#1a1c17]">
              {version.title}
            </span>
            {isLatest && (
              <span className="rounded-full bg-[#edf4e7] px-2 py-0.5 text-[11px] font-semibold text-[#416827]">
                Latest
              </span>
            )}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#596653]">
            <span className="inline-flex items-center gap-1">
              <CalendarDays size={12} aria-hidden="true" />
              {formatDateTime(version.saved_at)}
            </span>
            <span>
              {version.exercises.length}{" "}
              {version.exercises.length === 1 ? "exercise" : "exercises"}
            </span>
            <span>By {version.trainer_name}</span>
          </span>
        </span>
        <ChevronDown
          size={16}
          className="shrink-0 text-[#596653] transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <div className="pb-4 pl-11 pr-1">
        {version.notes && (
          <p className="mb-3 whitespace-pre-line text-sm leading-6 text-[#465441]">
            {version.notes}
          </p>
        )}
        <div className="space-y-3">
          {Object.entries(exerciseGroups).map(([day, exercises]) => (
            <section key={day} aria-label={`${day} exercises`}>
              <h4 className="mb-1.5 text-xs font-semibold uppercase tracking-wide text-[#596653]">
                {day}
              </h4>
              <ul className="divide-y divide-[#edf0e9]">
                {exercises.map((exercise, index) => (
                  <li
                    key={`${day}-${exercise.name}-${index}`}
                    className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-2 first:pt-0"
                  >
                    <span className="text-sm font-medium text-[#1a1c17]">
                      {exercise.name}
                    </span>
                    <span className="text-xs tabular-nums text-[#465441]">
                      {exercise.sets} sets × {exercise.reps}
                      {exercise.rest_seconds !== null &&
                        ` · ${exercise.rest_seconds}s rest`}
                    </span>
                    {exercise.notes && (
                      <span className="basis-full text-xs leading-5 text-[#596653]">
                        {exercise.notes}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      </div>
    </details>
  );
}

function PlanOverview({
  member,
  plan,
  loading,
  error,
  onRetry,
}: {
  member: TrainerMember;
  plan: WorkoutPlan | null | undefined;
  loading: boolean;
  error?: unknown;
  onRetry: () => void;
}) {
  if (loading) {
    return (
      <div role="status" className="mt-4 space-y-3">
        <span className="sr-only">Loading workout plan…</span>
        <div className="h-5 w-2/5 animate-pulse rounded bg-[#edf0e9]" />
        <div className="h-4 w-3/5 animate-pulse rounded bg-[#edf0e9]" />
      </div>
    );
  }

  if (error) {
    return (
      <div role="alert" className="mt-4 text-sm text-[#842b22]">
        <p>{getApiErrorMessage(error, "The current workout plan could not be loaded.")}</p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-2 min-h-9 font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827]"
        >
          Try again
        </button>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f7f8f3] px-4 py-3.5">
        <p className="text-sm leading-6 text-[#465441]">
          No workout plan has been saved for {member.full_name} yet.
        </p>
        <Link
          href="/trainer/workouts"
          className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-[#cfdac7] bg-white px-3 text-sm font-semibold text-[#294719] transition-colors hover:bg-[#edf4e7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827]"
        >
          Create a plan <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      </div>
    );
  }

  const trainingDays = new Set(plan.exercises.map((exercise) => exercise.day_label));

  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f7f8f3] px-4 py-3.5">
      <div className="min-w-0">
        <p className="truncate font-semibold text-[#1a1c17]">{plan.title}</p>
        <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#596653]">
          <span>
            {trainingDays.size}{" "}
            {trainingDays.size === 1 ? "training day" : "training days"}
          </span>
          <span>
            {plan.exercises.length}{" "}
            {plan.exercises.length === 1 ? "exercise" : "exercises"}
          </span>
          <span className="inline-flex items-center gap-1">
            <Clock3 size={12} aria-hidden="true" />
            Updated {formatDate(plan.updated_at)}
          </span>
        </p>
      </div>
      <Link
        href="/trainer/workouts"
        className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-lg border border-[#cfdac7] bg-white px-3 text-sm font-semibold text-[#294719] transition-colors hover:bg-[#edf4e7] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827]"
      >
        Manage plans <ArrowUpRight size={14} aria-hidden="true" />
      </Link>
    </div>
  );
}

function MemberDetails({
  member,
}: {
  member: TrainerMember;
}) {
  const {
    data: plan,
    error: planError,
    isLoading: planLoading,
    mutate: reloadPlan,
  } = useSWR(`trainer-member-plan:${member.id}`, () =>
    getMemberWorkoutPlan(member.id),
  );
  const {
    data: history,
    error: historyError,
    isLoading: historyLoading,
    mutate: reloadHistory,
  } = useSWR(`trainer-member-plan-history:${member.id}`, () =>
    getMemberWorkoutPlanHistory(member.id),
  );

  return (
    <section
      aria-labelledby="selected-member-heading"
      className="min-w-0 rounded-2xl border border-[#dfe6dc] bg-white p-4 sm:p-6"
    >
      <div className="flex flex-wrap items-start gap-3">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-[#edf4e7] text-sm font-semibold text-[#416827]">
          {initials(member.full_name)}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h2
              id="selected-member-heading"
              className="break-words text-xl font-semibold tracking-[-.025em] text-[#1a1c17]"
            >
              {member.full_name}
            </h2>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                member.is_active
                  ? "bg-[#edf4e7] text-[#416827]"
                  : "bg-[#f0f1ed] text-[#596653]"
              }`}
            >
              {member.is_active ? "Active" : "Inactive"}
            </span>
          </div>
          <p className="mt-1 text-sm text-[#596653]">
            Member since {formatDate(member.joined_at)}
          </p>
        </div>
      </div>

      <dl className="mt-5 grid gap-x-5 gap-y-3 border-y border-[#e3e9df] py-4 sm:grid-cols-2">
        <div className="min-w-0">
          <dt className="text-xs font-medium text-[#596653]">Email</dt>
          <dd className="mt-1 flex min-w-0 items-center gap-2 text-sm text-[#1a1c17]">
            <Mail size={14} className="shrink-0 text-[#416827]" aria-hidden="true" />
            {member.email ? (
              <a
                href={`mailto:${member.email}`}
                className="truncate underline decoration-[#cfdac7] underline-offset-4 hover:text-[#416827] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827]"
              >
                {member.email}
              </a>
            ) : (
              <span className="text-[#596653]">No email on file</span>
            )}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-xs font-medium text-[#596653]">Phone</dt>
          <dd className="mt-1 flex min-w-0 items-center gap-2 text-sm text-[#1a1c17]">
            <Phone size={14} className="shrink-0 text-[#416827]" aria-hidden="true" />
            <a
              href={`tel:${member.phone}`}
              className="truncate underline decoration-[#cfdac7] underline-offset-4 hover:text-[#416827] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827]"
            >
              {member.phone}
            </a>
          </dd>
        </div>
      </dl>

      <div className="pt-5">
        <div className="flex items-center gap-2">
          <Dumbbell size={17} className="text-[#416827]" aria-hidden="true" />
          <h3 className="text-base font-semibold text-[#1a1c17]">
            Current workout plan
          </h3>
        </div>
        <PlanOverview
          member={member}
          plan={plan}
          loading={planLoading}
          error={planError}
          onRetry={() => void reloadPlan()}
        />
      </div>

      <section aria-labelledby="plan-history-heading" className="mt-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#e3e9df] pb-3">
          <div className="flex items-center gap-2">
            <History size={17} className="text-[#416827]" aria-hidden="true" />
            <h3
              id="plan-history-heading"
              className="text-base font-semibold text-[#1a1c17]"
            >
              Workout plan history
            </h3>
          </div>
          {!historyLoading && !historyError && history && history.length > 0 && (
            <span className="text-xs text-[#596653]">
              {history.length} {history.length === 1 ? "saved version" : "saved versions"}
            </span>
          )}
        </div>

        {historyLoading ? (
          <div role="status" className="space-y-3 py-4">
            <span className="sr-only">Loading workout plan history…</span>
            {[0, 1].map((item) => (
              <div
                key={item}
                className="h-12 animate-pulse rounded-lg bg-[#f3f5ef]"
              />
            ))}
          </div>
        ) : historyError ? (
          <div role="alert" className="py-4 text-sm text-[#842b22]">
            <p>{getApiErrorMessage(historyError, "Workout plan history could not be loaded.")}</p>
            <button
              type="button"
              onClick={() => void reloadHistory()}
              className="mt-2 min-h-9 font-semibold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827]"
            >
              Try again
            </button>
          </div>
        ) : !history || history.length === 0 ? (
          <div className="py-4">
            <p className="text-sm leading-6 text-[#596653]">
              Saved plan versions will appear here, including each exercise and coaching note.
            </p>
            <Link
              href="/trainer/workouts"
              className="mt-2 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-[#416827] underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827]"
            >
              Create the first workout plan <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <div>
            {history.map((version, index) => (
              <PlanVersion
                key={version.id}
                version={version}
                isLatest={index === 0}
              />
            ))}
          </div>
        )}
      </section>
    </section>
  );
}

export default function TrainerRoster() {
  const {
    data: members,
    error,
    isLoading,
    mutate,
  } = useSWR("trainer-members", getMyTrainerMembers);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedMemberId, setSelectedMemberId] = useState("");

  const normalizedSearch = searchTerm.trim().toLocaleLowerCase();
  const digitsOnly = searchTerm.replace(/\D/g, "");
  const filteredMembers = useMemo(
    () =>
      (members ?? []).filter((member) => {
        if (!normalizedSearch) return true;
        return (
          member.full_name.toLocaleLowerCase().includes(normalizedSearch) ||
          (member.email ?? "").toLocaleLowerCase().includes(normalizedSearch) ||
          member.phone.toLocaleLowerCase().includes(normalizedSearch) ||
          Boolean(
            digitsOnly &&
              member.phone.replace(/\D/g, "").includes(digitsOnly),
          )
        );
      }),
    [digitsOnly, members, normalizedSearch],
  );
  const pageCount = Math.ceil(filteredMembers.length / PAGE_SIZE);
  const visiblePage = pageCount ? Math.min(currentPage, pageCount) : 1;
  const visibleMembers = useMemo(
    () =>
      filteredMembers.slice(
        (visiblePage - 1) * PAGE_SIZE,
        visiblePage * PAGE_SIZE,
      ),
    [filteredMembers, visiblePage],
  );
  const selectedMember = visibleMembers.find(
    (member) => member.id === selectedMemberId,
  );
  const firstVisibleMember = filteredMembers.length
    ? (visiblePage - 1) * PAGE_SIZE + 1
    : 0;
  const lastVisibleMember = Math.min(
    visiblePage * PAGE_SIZE,
    filteredMembers.length,
  );
  const activeCount = (members ?? []).filter((member) => member.is_active).length;

  useEffect(() => {
    if (
      visibleMembers.length > 0 &&
      !visibleMembers.some((member) => member.id === selectedMemberId)
    ) {
      setSelectedMemberId(visibleMembers[0].id);
    } else if (visibleMembers.length === 0 && selectedMemberId) {
      setSelectedMemberId("");
    }
  }, [selectedMemberId, visibleMembers]);

  return (
    <section className="min-w-0">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-.04em] text-[#1a1c17] sm:text-[36px]">
            My members
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-[#596653] sm:text-base">
            Member contact details, current training, and every saved plan version.
          </p>
        </div>
        <p className="inline-flex min-h-10 items-center gap-2 rounded-full border border-[#dfe6dc] bg-white px-3.5 text-sm text-[#465441]">
          <UserRound size={15} className="text-[#416827]" aria-hidden="true" />
          {isLoading
            ? "Loading assigned roster…"
            : `${members?.length ?? 0} assigned · ${activeCount} active`}
        </p>
      </header>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-[#f1c7c2] bg-[#fff4f2] px-4 py-3 text-sm text-[#842b22]"
        >
          <p>{getApiErrorMessage(error, "Your member roster could not be loaded.")}</p>
          <button
            type="button"
            onClick={() => void mutate()}
            className="mt-2 min-h-9 font-medium underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827]"
          >
            Try again
          </button>
        </div>
      )}

      <div className="grid min-w-0 items-start gap-4 xl:grid-cols-[minmax(17rem,0.82fr)_minmax(0,1.45fr)]">
        <section
          aria-labelledby="assigned-members-heading"
          className="min-w-0 rounded-2xl border border-[#dfe6dc] bg-white"
        >
          <div className="border-b border-[#e3e9df] p-4 sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="assigned-members-heading"
                  className="font-semibold text-[#1a1c17]"
                >
                  Assigned members
                </h2>
                <p className="mt-1 text-xs text-[#596653]">
                  {isLoading
                    ? "Loading your roster…"
                    : `${filteredMembers.length} of ${members?.length ?? 0} shown`}
                </p>
              </div>
            </div>
            <div className="relative mt-4">
              <label htmlFor="trainer-member-search" className="sr-only">
                Search assigned members
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#596653]"
                size={16}
              />
              <input
                id="trainer-member-search"
                type="search"
                value={searchTerm}
                onChange={(event) => {
                  setSearchTerm(event.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Search name, email, or phone"
                className="min-h-11 w-full rounded-xl border border-[#dfe6dc] bg-[#f9fbf7] py-2 pl-10 pr-10 text-sm text-[#202d1e] outline-none transition placeholder:text-[#596653] focus-visible:border-[#416827] focus-visible:ring-2 focus-visible:ring-[#b4f179]/60"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm("");
                    setCurrentPage(1);
                  }}
                  aria-label="Clear member search"
                  className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-[#596653] transition hover:bg-[#edf2e9] hover:text-[#182318] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827]"
                >
                  <X size={15} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {isLoading && (
            <div role="status" className="space-y-3 p-4">
              <span className="sr-only">Loading your members…</span>
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="h-[4.5rem] animate-pulse rounded-xl bg-[#f3f5ef]"
                />
              ))}
            </div>
          )}

          {!isLoading && !error && (members?.length ?? 0) === 0 && (
            <div className="px-5 py-9 text-center">
              <span className="mx-auto grid size-10 place-items-center rounded-full bg-[#edf4e7] text-[#416827]">
                <UserRound size={18} aria-hidden="true" />
              </span>
              <h3 className="mt-3 text-sm font-semibold text-[#1a1c17]">
                No members assigned yet
              </h3>
              <p className="mt-1 text-sm leading-6 text-[#596653]">
                Members assigned to your trainer account will appear here.
              </p>
            </div>
          )}

          {!isLoading &&
            !error &&
            (members?.length ?? 0) > 0 &&
            filteredMembers.length === 0 && (
              <div className="px-5 py-9 text-center">
                <p className="text-sm font-medium text-[#465441]">
                  No members matched your search.
                </p>
                <p className="mt-1 text-xs text-[#596653]">
                  Try a name, email, or phone number.
                </p>
              </div>
            )}

          {!isLoading && visibleMembers.length > 0 && (
            <ul className="space-y-1 p-2">
              {visibleMembers.map((member) => {
                const isSelected = member.id === selectedMemberId;
                return (
                  <li key={member.id}>
                    <button
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => setSelectedMemberId(member.id)}
                      className={`w-full rounded-xl border px-3 py-3 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827] ${
                        isSelected
                          ? "border-[#cfdac7] bg-[#f3f6ef]"
                          : "border-transparent hover:bg-[#f7f8f3]"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#edf4e7] text-xs font-semibold text-[#416827]">
                          {initials(member.full_name)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center justify-between gap-2">
                            <span className="truncate text-sm font-semibold text-[#1a1c17]">
                              {member.full_name}
                            </span>
                            <span
                              className={`size-2 shrink-0 rounded-full ${
                                member.is_active ? "bg-[#568b36]" : "bg-[#a6aa9f]"
                              }`}
                              aria-label={member.is_active ? "Active" : "Inactive"}
                            />
                          </span>
                          <span className="mt-1 block truncate text-xs text-[#596653]">
                            {member.email ?? member.phone}
                          </span>
                          <span className="mt-1 block text-xs text-[#596653]">
                            {member.is_active ? "Active member" : "Inactive member"}
                          </span>
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}

          {!isLoading && !error && filteredMembers.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#e3e9df] px-4 py-3.5 sm:px-5">
              <p className="text-xs text-[#596653]">
                Showing {firstVisibleMember}–{lastVisibleMember} of{" "}
                {filteredMembers.length}
              </p>
              {pageCount > 1 && (
                <nav
                  aria-label="Member pagination"
                  className="flex items-center gap-2"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((page) => Math.max(1, page - 1))
                    }
                    disabled={visiblePage <= 1}
                    aria-label="Previous page"
                    className="min-h-10 rounded-lg border border-[#dfe6dc] px-3 text-xs font-medium text-[#3f4b3b] transition hover:bg-[#edf2e9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Previous
                  </button>
                  <span
                    aria-live="polite"
                    className="min-w-16 text-center text-xs text-[#596653]"
                  >
                    {visiblePage}/{pageCount}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((page) => Math.min(pageCount, page + 1))
                    }
                    disabled={visiblePage >= pageCount}
                    aria-label="Next page"
                    className="min-h-10 rounded-lg border border-[#dfe6dc] px-3 text-xs font-medium text-[#3f4b3b] transition hover:bg-[#edf2e9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827] disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    Next
                  </button>
                </nav>
              )}
            </div>
          )}
        </section>

        {selectedMember ? (
          <MemberDetails key={selectedMember.id} member={selectedMember} />
        ) : (
          <section className="grid min-h-64 place-items-center rounded-2xl border border-dashed border-[#cfdac7] bg-white px-5 py-10 text-center">
            <div>
              <span className="mx-auto grid size-11 place-items-center rounded-full bg-[#edf4e7] text-[#416827]">
                <UserRound size={19} aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-base font-semibold text-[#1a1c17]">
                Select a member
              </h2>
              <p className="mt-1.5 max-w-sm text-sm leading-6 text-[#596653]">
                Choose someone from your assigned roster to view their contact details
                and workout plan history.
              </p>
            </div>
          </section>
        )}
      </div>
    </section>
  );
}
