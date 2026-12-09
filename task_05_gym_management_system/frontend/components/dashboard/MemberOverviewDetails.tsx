"use client";

import { useMemo } from "react";
import { ArrowRight, CalendarDays, CheckCircle2, CreditCard, Scale } from "lucide-react";
import Link from "next/link";
import { downloadDemoInvoice } from "@/lib/demo-invoice";
import {
  fitnessMetricLabel,
  fitnessMetricUnit,
} from "@/api/member-features";
import type { MembershipSubscription } from "@/types/membership";
import type {
  FitnessProgress,
  WorkoutCompletion,
} from "@/types/member-features";
import type { WorkoutPlan } from "@/types/workout";

function localDateKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function formatDate(value: string) {
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "Date unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatPrice(value: number | string) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(value));
}

export default function MemberOverviewDetails({
  workoutPlan,
  completions,
  subscriptions,
  progress,
}: {
  workoutPlan?: WorkoutPlan | null;
  completions: WorkoutCompletion[];
  subscriptions: MembershipSubscription[];
  progress?: FitnessProgress;
}) {
  const schedule = useMemo(() => {
    if (!workoutPlan) return [];
    const groups = new Map<string, number>();
    for (const exercise of workoutPlan.exercises) {
      groups.set(exercise.day_label, (groups.get(exercise.day_label) ?? 0) + 1);
    }
    return [...groups.entries()];
  }, [workoutPlan]);
  const confirmedPayments = subscriptions
    .filter((subscription) => subscription.activated_at)
    .slice(0, 2);
  const latestEntry = progress?.entries[0];
  const activeGoals = progress?.goals.filter((goal) => goal.status === "active") ?? [];

  return (
    <section
      aria-labelledby="member-week-heading"
      className="mt-5 rounded-2xl border border-[#dfe6dc] bg-white p-5 sm:p-6"
    >
      <h2 id="member-week-heading" className="text-xl font-semibold text-[#1a1c17]">
        Your week at a glance
      </h2>
      <p className="mt-1 text-sm leading-6 text-[#596653]">
        Keep your next training days, membership activity, and personal progress close.
      </p>

      <div className="mt-5 grid gap-6 border-t border-[#e3e9df] pt-5 md:grid-cols-3 md:divide-x md:divide-[#e3e9df]">
        <section aria-labelledby="overview-schedule-heading" className="min-w-0 md:pr-5">
          <div className="flex items-center gap-2">
            <CalendarDays size={16} className="text-[#416827]" aria-hidden="true" />
            <h3 id="overview-schedule-heading" className="text-sm font-semibold text-[#1a1c17]">
              Planned training days
            </h3>
          </div>
          {!workoutPlan ? (
            <p className="mt-3 text-sm leading-5 text-[#596653]">
              Your coach’s schedule will appear when a plan is assigned.
            </p>
          ) : schedule.length === 0 ? (
            <p className="mt-3 text-sm leading-5 text-[#596653]">
              Your workout plan does not have any training days yet.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-[#e3e9df]">
              {schedule.slice(0, 5).map(([day, count]) => {
                const doneToday = completions.some(
                  (completion) =>
                    completion.plan_id === workoutPlan.id &&
                    completion.day_label === day &&
                    completion.completion_date === localDateKey(),
                );
                return (
                  <li key={day} className="flex items-center justify-between gap-2 py-2.5">
                    <span className="text-sm text-[#3f4b3b]">
                      {day} · {count} {count === 1 ? "exercise" : "exercises"}
                    </span>
                    {doneToday && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#416827]">
                        <CheckCircle2 size={13} aria-hidden="true" />
                        Done today
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
          <Link
            href="/member/workouts"
            className="mt-3 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-[#416827] underline-offset-4 hover:underline"
          >
            View workout plan <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </section>

        <section aria-labelledby="overview-payments-heading" className="min-w-0 md:px-5">
          <div className="flex items-center gap-2">
            <CreditCard size={16} className="text-[#416827]" aria-hidden="true" />
            <h3 id="overview-payments-heading" className="text-sm font-semibold text-[#1a1c17]">
              Recent payments
            </h3>
          </div>
          {confirmedPayments.length === 0 ? (
            <p className="mt-3 text-sm leading-5 text-[#596653]">
              Admin-confirmed membership activity will appear here.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-[#e3e9df]">
              {confirmedPayments.map((subscription) => (
                <li key={subscription.id} className="flex items-center justify-between gap-2 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-[#1a1c17]">
                      {subscription.plan_name}
                    </p>
                    <p className="mt-1 text-xs text-[#596653]">
                      Confirmed {formatDate(subscription.activated_at!)}
                    </p>
                  </div>
                  <span className="shrink-0 text-sm font-semibold tabular-nums text-[#1a1c17]">
                    {formatPrice(subscription.price_inr)}
                  </span>
                </li>
              ))}
            </ul>
          )}
          <Link
            href="/member/membership"
            className="mt-3 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-[#416827] underline-offset-4 hover:underline"
          >
            Payment history & invoices <ArrowRight size={14} aria-hidden="true" />
          </Link>
          {confirmedPayments[0] && (
            <button
              type="button"
              onClick={() => downloadDemoInvoice(confirmedPayments[0])}
              className="mt-2 block min-h-9 text-xs font-semibold text-[#596653] underline underline-offset-4 hover:text-[#416827]"
            >
              Download latest demo invoice
            </button>
          )}
        </section>

        <section aria-labelledby="overview-progress-heading" className="min-w-0 md:pl-5">
          <div className="flex items-center gap-2">
            <Scale size={16} className="text-[#416827]" aria-hidden="true" />
            <h3 id="overview-progress-heading" className="text-sm font-semibold text-[#1a1c17]">
              Fitness progress
            </h3>
          </div>
          {latestEntry ? (
            <>
              <p className="mt-3 text-sm font-medium text-[#1a1c17]">
                Latest {fitnessMetricLabel(latestEntry.metric).toLocaleLowerCase()}
              </p>
              <p className="mt-1 text-sm text-[#3f4b3b]">
                {latestEntry.value} {fitnessMetricUnit(latestEntry.metric)} ·{" "}
                {formatDate(latestEntry.recorded_on)}
              </p>
              <p className="mt-2 text-xs text-[#596653]">
                {activeGoals.length
                  ? `${activeGoals.length} active ${activeGoals.length === 1 ? "goal" : "goals"}`
                  : "No active goals"}
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm leading-5 text-[#596653]">
              Log a measurement to start building your progress history.
            </p>
          )}
          <a
            href="#fitness-progress-heading"
            className="mt-3 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-[#416827] underline-offset-4 hover:underline"
          >
            View progress <ArrowRight size={14} aria-hidden="true" />
          </a>
        </section>
      </div>
    </section>
  );
}
