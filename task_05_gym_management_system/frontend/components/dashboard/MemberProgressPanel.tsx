"use client";

import { useState, type FormEvent } from "react";
import { Check, Plus, Scale } from "lucide-react";
import useSWR from "swr";
import { getApiErrorMessage } from "@/api/errors";
import {
  createFitnessGoal,
  createFitnessProgressEntry,
  fitnessMetricLabel,
  fitnessMetricUnit,
  getMyFitnessProgress,
  updateFitnessGoalStatus,
} from "@/api/member-features";
import type {
  FitnessGoalInput,
  FitnessMetric,
} from "@/types/member-features";

const fieldClass =
  "mt-1.5 min-h-10 w-full rounded-lg border border-[#dfe6dc] bg-white px-3 text-sm text-[#1a1c17] outline-none focus:border-[#416827] focus:ring-2 focus:ring-[#b4f179]/60";

const metrics: FitnessMetric[] = [
  "weight_kg",
  "waist_cm",
  "body_fat_percent",
];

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

function todayValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

export default function MemberProgressPanel() {
  const { data, error, isLoading, mutate } = useSWR(
    "member-progress",
    getMyFitnessProgress,
  );
  const [entryMetric, setEntryMetric] = useState<FitnessMetric>("weight_kg");
  const [entryValue, setEntryValue] = useState("");
  const [entryDate, setEntryDate] = useState(todayValue);
  const [entryNote, setEntryNote] = useState("");
  const [goalTitle, setGoalTitle] = useState("");
  const [goalMetric, setGoalMetric] = useState<FitnessMetric>("weight_kg");
  const [goalValue, setGoalValue] = useState("");
  const [goalDirection, setGoalDirection] = useState<"at_most" | "at_least">(
    "at_most",
  );
  const [goalDate, setGoalDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  async function submitEntry(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setActionError("");
    setNotice("");
    try {
      await createFitnessProgressEntry({
        metric: entryMetric,
        value: Number(entryValue),
        recorded_on: entryDate,
        note: entryNote.trim() || null,
      });
      setEntryValue("");
      setEntryNote("");
      setNotice("Progress entry saved.");
      await mutate();
    } catch (saveError) {
      setActionError(
        getApiErrorMessage(saveError, "Progress entry could not be saved."),
      );
    } finally {
      setSaving(false);
    }
  }

  async function submitGoal(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setActionError("");
    setNotice("");
    try {
      const input: FitnessGoalInput = {
        title: goalTitle,
        metric: goalMetric,
        target_value: Number(goalValue),
        target_direction: goalDirection,
        target_date: goalDate || null,
      };
      await createFitnessGoal(input);
      setGoalTitle("");
      setGoalValue("");
      setGoalDate("");
      setNotice("Fitness goal saved.");
      await mutate();
    } catch (saveError) {
      setActionError(getApiErrorMessage(saveError, "Fitness goal could not be saved."));
    } finally {
      setSaving(false);
    }
  }

  async function markGoalComplete(goalId: string) {
    setActionError("");
    setNotice("");
    try {
      await updateFitnessGoalStatus(goalId, "completed");
      setNotice("Goal marked complete.");
      await mutate();
    } catch (saveError) {
      setActionError(getApiErrorMessage(saveError, "Goal could not be updated."));
    }
  }

  const entries = data?.entries ?? [];
  const goals = data?.goals ?? [];

  return (
    <section
      aria-labelledby="fitness-progress-heading"
      className="mt-5 rounded-2xl border border-[#dfe6dc] bg-white p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2
            id="fitness-progress-heading"
            className="text-xl font-semibold text-[#1a1c17]"
          >
            Fitness progress
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-[#596653]">
            Log measurements and set personal targets. Only you can see these
            entries.
          </p>
        </div>
        <Scale size={19} className="mt-1 text-[#416827]" aria-hidden="true" />
      </div>

      {actionError && (
        <p role="alert" className="mt-4 rounded-lg bg-[#fff4f2] px-3 py-2 text-sm text-[#842b22]">
          {actionError}
        </p>
      )}
      {notice && (
        <p role="status" className="mt-4 rounded-lg bg-[#edf4e7] px-3 py-2 text-sm text-[#416827]">
          {notice}
        </p>
      )}

      <div className="mt-5 grid gap-6 border-y border-[#e3e9df] py-5 md:grid-cols-2 md:divide-x md:divide-[#e3e9df]">
        <form onSubmit={submitEntry} className="grid gap-3 md:pr-5">
          <h3 className="text-sm font-semibold text-[#1a1c17]">Log a measurement</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-[#43493d]">
              Measurement
              <select
                value={entryMetric}
                onChange={(event) => setEntryMetric(event.target.value as FitnessMetric)}
                className={fieldClass}
              >
                {metrics.map((metric) => (
                  <option key={metric} value={metric}>
                    {fitnessMetricLabel(metric)} ({fitnessMetricUnit(metric)})
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-[#43493d]">
              Value ({fitnessMetricUnit(entryMetric)})
              <input
                required
                type="number"
                min="0.01"
                max="1000"
                step="0.01"
                inputMode="decimal"
                value={entryValue}
                onChange={(event) => setEntryValue(event.target.value)}
                className={fieldClass}
              />
            </label>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="text-xs font-semibold text-[#43493d]">
              Date
              <input
                required
                type="date"
                max={todayValue()}
                value={entryDate}
                onChange={(event) => setEntryDate(event.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="text-xs font-semibold text-[#43493d]">
              Note <span className="font-normal text-[#73796b]">(optional)</span>
              <input
                maxLength={300}
                value={entryNote}
                onChange={(event) => setEntryNote(event.target.value)}
                className={fieldClass}
              />
            </label>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-10 items-center justify-center gap-2 justify-self-start rounded-lg bg-[#b4f179] px-4 text-sm font-semibold text-[#10170c] transition-colors hover:bg-[#c5f59a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827] disabled:cursor-wait disabled:opacity-55"
          >
            <Plus size={15} aria-hidden="true" />
            {saving ? "Saving…" : "Save measurement"}
          </button>
        </form>

        <form onSubmit={submitGoal} className="grid gap-3 md:pl-5">
          <h3 className="text-sm font-semibold text-[#1a1c17]">Set a fitness goal</h3>
          <label className="text-xs font-semibold text-[#43493d]">
            Goal name
            <input
              required
              minLength={2}
              maxLength={100}
              value={goalTitle}
              onChange={(event) => setGoalTitle(event.target.value)}
              placeholder="Example: Reach a comfortable waist measurement"
              className={fieldClass}
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-xs font-semibold text-[#43493d]">
              Metric
              <select
                value={goalMetric}
                onChange={(event) => setGoalMetric(event.target.value as FitnessMetric)}
                className={fieldClass}
              >
                {metrics.map((metric) => (
                  <option key={metric} value={metric}>
                    {fitnessMetricLabel(metric)}
                  </option>
                ))}
              </select>
            </label>
            <label className="text-xs font-semibold text-[#43493d]">
              Target ({fitnessMetricUnit(goalMetric)})
              <input
                required
                type="number"
                min="0.01"
                max="1000"
                step="0.01"
                inputMode="decimal"
                value={goalValue}
                onChange={(event) => setGoalValue(event.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="text-xs font-semibold text-[#43493d]">
              Reach by
              <input
                type="date"
                min={todayValue()}
                value={goalDate}
                onChange={(event) => setGoalDate(event.target.value)}
                className={fieldClass}
              />
            </label>
          </div>
          <label className="flex min-h-10 items-center gap-2 text-xs font-medium text-[#43493d]">
            <input
              type="checkbox"
              checked={goalDirection === "at_least"}
              onChange={(event) =>
                setGoalDirection(event.target.checked ? "at_least" : "at_most")
              }
              className="size-4 accent-[#416827]"
            />
            Target is a minimum (for example, strength or weight gain)
          </label>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-10 items-center justify-center gap-2 justify-self-start rounded-lg border border-[#cfdac7] bg-white px-4 text-sm font-semibold text-[#294719] transition-colors hover:bg-[#f3f6ef] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827] disabled:cursor-wait disabled:opacity-55"
          >
            <Plus size={15} aria-hidden="true" />
            {saving ? "Saving…" : "Save goal"}
          </button>
        </form>
      </div>

      <div className="grid gap-6 pt-5 lg:grid-cols-2 lg:divide-x lg:divide-[#e3e9df]">
        <section aria-labelledby="fitness-goals-heading" className="min-w-0 lg:pr-6">
          <h3 id="fitness-goals-heading" className="text-sm font-semibold text-[#1a1c17]">
            Your goals
          </h3>
          {isLoading ? (
            <p role="status" className="mt-3 text-sm text-[#596653]">Loading goals…</p>
          ) : error ? (
            <div className="mt-3">
              <p role="alert" className="text-sm text-[#842b22]">
                {getApiErrorMessage(error, "Fitness progress could not be loaded.")}
              </p>
              <button
                type="button"
                onClick={() => void mutate()}
                className="mt-1 min-h-9 text-xs font-semibold text-[#416827] underline underline-offset-4"
              >
                Try again
              </button>
            </div>
          ) : goals.length === 0 ? (
            <p className="mt-3 text-sm leading-6 text-[#596653]">
              No goals yet. Add one above to give your progress a clear target.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-[#e3e9df]">
              {goals.map((goal) => (
                <li key={goal.id} className="flex items-start justify-between gap-3 py-3">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-[#1a1c17]">{goal.title}</p>
                    <p className="mt-1 text-xs text-[#596653]">
                      {goal.target_direction === "at_most" ? "At most" : "At least"}{" "}
                      {goal.target_value} {fitnessMetricUnit(goal.metric)}
                      {goal.target_date ? ` · By ${formatDate(goal.target_date)}` : ""}
                    </p>
                    <span className="mt-1 inline-block text-[11px] capitalize text-[#596653]">
                      {goal.status}
                    </span>
                  </div>
                  {goal.status === "active" && (
                    <button
                      type="button"
                      onClick={() => void markGoalComplete(goal.id)}
                      className="inline-flex min-h-9 shrink-0 items-center gap-1 rounded-lg border border-[#dfe6dc] px-2.5 text-xs font-semibold text-[#416827] hover:bg-[#f3f6ef] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827]"
                    >
                      <Check size={14} aria-hidden="true" />
                      Complete
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="progress-history-heading" className="min-w-0 lg:pl-6">
          <h3 id="progress-history-heading" className="text-sm font-semibold text-[#1a1c17]">
            Progress history
          </h3>
          {isLoading ? (
            <p role="status" className="mt-3 text-sm text-[#596653]">Loading measurements…</p>
          ) : error ? (
            <p className="mt-3 text-sm text-[#596653]">History is temporarily unavailable.</p>
          ) : entries.length === 0 ? (
            <p className="mt-3 text-sm leading-6 text-[#596653]">
              Saved measurements will appear here over time.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-[#e3e9df]">
              {entries.slice(0, 8).map((entry) => (
                <li key={entry.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-medium text-[#1a1c17]">
                      {fitnessMetricLabel(entry.metric)}
                    </p>
                    <p className="mt-1 text-xs text-[#596653]">
                      {formatDate(entry.recorded_on)}
                      {entry.note ? ` · ${entry.note}` : ""}
                    </p>
                  </div>
                  <p className="shrink-0 text-sm font-semibold tabular-nums text-[#294719]">
                    {entry.value} {fitnessMetricUnit(entry.metric)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </section>
  );
}
