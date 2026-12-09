"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Dumbbell,
  History,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import useSWR from "swr";
import { getApiErrorMessage } from "@/api/errors";
import {
  getMyWorkoutCompletions,
  markWorkoutDayComplete,
} from "@/api/member-features";
import { getMyTrainerMembers } from "@/api/trainers";
import { getMemberWorkoutPlan, getMyWorkoutPlan, saveMemberWorkoutPlan } from "@/api/workouts";
import type { TrainerMember } from "@/types/trainer";
import type { WorkoutExerciseInput, WorkoutPlan } from "@/types/workout";
import type { WorkoutCompletion } from "@/types/member-features";

type Role = "member" | "trainer";

const fieldClass =
  "mt-1 min-h-10 w-full rounded-lg border border-[#dfe6dc] bg-white px-3 text-sm text-[#1a1c17] outline-none placeholder:text-[#73796b] focus:border-[#416827] focus:ring-2 focus:ring-[#b4f179]/60";

function formatUpdated(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Update date unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date);
}

function localDateKey() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
}

function ExerciseList({
  plan,
  completions,
  savingDay,
  onComplete,
}: {
  plan: WorkoutPlan;
  completions: WorkoutCompletion[];
  savingDay: string;
  onComplete: (day: string) => void;
}) {
  const groups = useMemo(
    () =>
      plan.exercises.reduce<Record<string, WorkoutPlan["exercises"]>>(
        (result, exercise) => {
          result[exercise.day_label] ??= [];
          result[exercise.day_label].push(exercise);
          return result;
        },
        {},
      ),
    [plan.exercises],
  );

  return (
    <div className="mt-5 grid gap-4">
      {Object.entries(groups).map(([day, exercises]) => (
        <section
          key={day}
          aria-label={day}
          className="rounded-xl border border-[#dfe6dc] bg-white p-4 sm:p-5"
        >
          <div className="flex items-center gap-2">
            <CalendarDays size={16} className="text-[#416827]" aria-hidden="true" />
            <h3 className="font-semibold text-[#1a1c17]">{day}</h3>
            <span className="ml-auto text-xs text-[#596653]">
              {exercises.length} {exercises.length === 1 ? "exercise" : "exercises"}
            </span>
          </div>
          {(() => {
            const completedToday = completions.some(
              (completion) =>
                completion.plan_id === plan.id &&
                completion.day_label === day &&
                completion.completion_date === localDateKey(),
            );
            return (
              <button
                type="button"
                disabled={completedToday || savingDay === day}
                onClick={() => onComplete(day)}
                className={`mt-3 inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827] disabled:cursor-not-allowed ${
                  completedToday
                    ? "bg-[#edf4e7] text-[#416827]"
                    : "border border-[#cfdac7] bg-white text-[#294719] hover:bg-[#f3f6ef]"
                }`}
              >
                <CheckCircle2 size={15} aria-hidden="true" />
                {savingDay === day
                  ? "Saving…"
                  : completedToday
                    ? "Completed today"
                    : "Mark today complete"}
              </button>
            );
          })()}
          <ul className="mt-3 divide-y divide-[#e3e9df]">
            {exercises.map((exercise) => (
              <li key={exercise.id} className="py-3 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                  <p className="font-medium text-[#1a1c17]">{exercise.name}</p>
                  <p className="text-sm font-semibold tabular-nums text-[#294719]">
                    {exercise.sets} sets × {exercise.reps}
                  </p>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#596653]">
                  {exercise.rest_seconds !== null && (
                    <span className="inline-flex items-center gap-1">
                      <Clock3 size={13} aria-hidden="true" />
                      {exercise.rest_seconds}s rest
                    </span>
                  )}
                  {exercise.notes && <span>{exercise.notes}</span>}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function MemberWorkoutView() {
  const { data: plan, error, isLoading, mutate } = useSWR(
    "workout/member",
    getMyWorkoutPlan,
  );
  const {
    data: completions = [],
    error: completionError,
    mutate: reloadCompletions,
  } = useSWR("workout/member/completions", getMyWorkoutCompletions);
  const [savingDay, setSavingDay] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");

  async function completeDay(day: string) {
    setSavingDay(day);
    setActionError("");
    setNotice("");
    try {
      await markWorkoutDayComplete(day);
      setNotice(`${day} marked complete for today.`);
      await reloadCompletions();
    } catch (completionFailure) {
      setActionError(
        getApiErrorMessage(completionFailure, "Workout completion could not be saved."),
      );
    } finally {
      setSavingDay("");
    }
  }

  return (
    <div className="min-w-0">
      <header className="mb-7">
        <h1 className="text-[28px] font-semibold tracking-[-.04em] text-[#1a1c17] sm:text-[36px]">
          My workout plan
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#596653] sm:text-base">
          Your trainer’s exercise plan, daily check-ins, and workout history.
        </p>
      </header>
      {isLoading ? (
        <div role="status" className="grid gap-3">
          {[0, 1].map((item) => (
            <div
              key={item}
              className="h-28 animate-pulse rounded-xl border border-[#dfe6dc] bg-white"
            />
          ))}
          <span className="sr-only">Loading workout plan…</span>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="rounded-xl border border-[#f1c7c2] bg-[#fff4f2] px-4 py-4 text-sm text-[#842b22]"
        >
          <p>{getApiErrorMessage(error, "Your workout plan could not be loaded.")}</p>
          <button
            type="button"
            onClick={() => void mutate()}
            className="mt-2 min-h-9 font-semibold underline underline-offset-4"
          >
            Try again
          </button>
        </div>
      ) : !plan ? (
        <section className="rounded-2xl border border-dashed border-[#cfdac7] bg-white px-5 py-10 text-center">
          <span className="mx-auto grid size-11 place-items-center rounded-full bg-[#edf4e7] text-[#416827]">
            <Dumbbell size={19} aria-hidden="true" />
          </span>
          <h2 className="mt-3 text-base font-semibold text-[#1a1c17]">
            Your plan will show up here
          </h2>
          <p className="mx-auto mt-1.5 max-w-lg text-sm leading-6 text-[#596653]">
            Once your assigned trainer creates a workout plan, you’ll find each
            training day, exercise, set, and rep target here.
          </p>
        </section>
      ) : (
        <>
          {(actionError || notice) && (
            <p
              role={actionError ? "alert" : "status"}
              className={`mb-4 rounded-lg px-4 py-3 text-sm ${
                actionError
                  ? "bg-[#fff4f2] text-[#842b22]"
                  : "bg-[#edf4e7] text-[#416827]"
              }`}
            >
              {actionError || notice}
            </p>
          )}
          {completionError && (
            <p role="alert" className="mb-4 rounded-lg bg-[#fff4f2] px-4 py-3 text-sm text-[#842b22]">
              Workout history could not be loaded.
              <button
                type="button"
                onClick={() => void reloadCompletions()}
                className="ml-2 font-semibold underline underline-offset-4"
              >
                Try again
              </button>
            </p>
          )}
          <section className="rounded-2xl border border-[#dfe6dc] bg-[#f3f6ef] p-4 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-semibold text-[#1a1c17]">
                  {plan.title}
                </h2>
                <p className="mt-1 text-sm text-[#596653]">
                  Coach {plan.trainer_name} · Updated {formatUpdated(plan.updated_at)}
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-[#416827]">
                <Dumbbell size={14} aria-hidden="true" />
                {plan.exercises.length} exercises
              </span>
            </div>
            {plan.notes && (
              <p className="mt-4 max-w-3xl whitespace-pre-line text-sm leading-6 text-[#3f4b3b]">
                {plan.notes}
              </p>
            )}
            <ExerciseList
              plan={plan}
              completions={completions}
              savingDay={savingDay}
              onComplete={(day) => void completeDay(day)}
            />
          </section>
          <section
            aria-labelledby="workout-history-heading"
            className="mt-5 rounded-2xl border border-[#dfe6dc] bg-white p-5 sm:p-6"
          >
            <div className="flex items-center gap-2">
              <History size={17} className="text-[#416827]" aria-hidden="true" />
              <h2 id="workout-history-heading" className="text-lg font-semibold text-[#1a1c17]">
                Workout history
              </h2>
            </div>
            {completions.length === 0 ? (
              <p className="mt-3 text-sm leading-6 text-[#596653]">
                Completed training days will appear here. Mark a workout complete
                after you finish it.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-[#e3e9df]">
                {completions.slice(0, 10).map((completion) => (
                  <li
                    key={completion.id}
                    className="flex flex-wrap items-center justify-between gap-2 py-3"
                  >
                    <div>
                      <p className="text-sm font-medium text-[#1a1c17]">
                        {completion.day_label} · {completion.plan_title}
                      </p>
                      <p className="mt-1 text-xs text-[#596653]">
                        {formatUpdated(completion.completion_date)}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#416827]">
                      <CheckCircle2 size={14} aria-hidden="true" />
                      Completed
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
    </div>
  );
}

function initialExercises(plan?: WorkoutPlan | null): WorkoutExerciseInput[] {
  if (!plan || plan.exercises.length === 0) {
    return [
      {
        day_label: "Day 1",
        name: "",
        sets: 3,
        reps: "10",
        rest_seconds: 60,
        notes: null,
      },
    ];
  }
  return plan.exercises.map(
    ({ day_label, name, sets, reps, rest_seconds, notes }) => ({
      day_label,
      name,
      sets,
      reps,
      rest_seconds,
      notes,
    }),
  );
}

function TrainerWorkoutEditor({
  member,
  plan,
  loading,
  loadError,
  reload,
}: {
  member: TrainerMember;
  plan: WorkoutPlan | null | undefined;
  loading: boolean;
  loadError?: unknown;
  reload: () => Promise<unknown>;
}) {
  const [title, setTitle] = useState("");
  const [notes, setNotes] = useState("");
  const [exercises, setExercises] = useState<WorkoutExerciseInput[]>([]);
  const [saving, setSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setTitle(plan?.title ?? "");
    setNotes(plan?.notes ?? "");
    setExercises(initialExercises(plan));
    setErrorMessage("");
    setNotice("");
  }, [member.id, plan]);

  function updateExercise(
    index: number,
    field: keyof WorkoutExerciseInput,
    value: string,
  ) {
    setExercises((current) =>
      current.map((exercise, exerciseIndex) =>
        exerciseIndex === index
          ? {
              ...exercise,
              [field]:
                field === "sets"
                  ? Number(value)
                  : field === "rest_seconds"
                    ? value === ""
                      ? null
                      : Number(value)
                    : value,
            }
          : exercise,
      ),
    );
  }

  async function savePlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setErrorMessage("");
    setNotice("");
    try {
      await saveMemberWorkoutPlan(member.id, {
        title,
        notes: notes.trim() || null,
        exercises,
      });
      setNotice("Workout plan saved for this member.");
      try {
        await reload();
      } catch {
        setErrorMessage(
          "Workout plan saved, but the latest version could not be loaded.",
        );
      }
    } catch (saveError) {
      setErrorMessage(
        getApiErrorMessage(saveError, "Workout plan could not be saved."),
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-2xl border border-[#dfe6dc] bg-[#f3f6ef] p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-[#1a1c17]">
            {member.full_name}’s plan
          </h2>
          <p className="mt-1 text-sm text-[#596653]">
            Build a clear routine with day, sets, reps, and recovery notes.
          </p>
        </div>
        {plan && (
          <span className="rounded-full bg-white px-3 py-1.5 text-xs text-[#596653]">
            Updated {formatUpdated(plan.updated_at)}
          </span>
        )}
      </div>

      {loading ? (
        <p role="status" className="mt-5 text-sm text-[#596653]">
          Loading this member’s plan…
        </p>
      ) : loadError ? (
        <div role="alert" className="mt-4 text-sm text-[#842b22]">
          <p>{getApiErrorMessage(loadError, "Workout plan could not be loaded.")}</p>
          <button
            type="button"
            onClick={() => void reload()}
            className="mt-2 min-h-9 font-semibold underline underline-offset-4"
          >
            Try again
          </button>
        </div>
      ) : (
        <form onSubmit={savePlan} className="mt-5 grid gap-4">
          <label className="text-xs font-semibold text-[#43493d]">
            Plan title
            <input
              required
              minLength={2}
              maxLength={100}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Strength foundation"
              className={fieldClass}
            />
          </label>
          <label className="text-xs font-semibold text-[#43493d]">
            Trainer notes
            <textarea
              rows={3}
              maxLength={2000}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Add guidance, warm-up advice, or form cues."
              className={`${fieldClass} resize-y py-2.5`}
            />
          </label>

          <div className="grid gap-3">
            <h3 className="text-sm font-semibold text-[#1a1c17]">Exercises</h3>
            {exercises.map((exercise, index) => (
              <fieldset
                key={`${member.id}-exercise-${index}`}
                className="grid gap-3 rounded-xl border border-[#dfe6dc] bg-white p-3 sm:grid-cols-2 sm:p-4 lg:grid-cols-6"
              >
                <legend className="sr-only">Exercise {index + 1}</legend>
                <label className="text-xs font-semibold text-[#43493d] sm:col-span-1 lg:col-span-2">
                  Training day
                  <input
                    required
                    maxLength={60}
                    value={exercise.day_label}
                    onChange={(event) =>
                      updateExercise(index, "day_label", event.target.value)
                    }
                    className={fieldClass}
                  />
                </label>
                <label className="text-xs font-semibold text-[#43493d] sm:col-span-1 lg:col-span-2">
                  Exercise
                  <input
                    required
                    maxLength={100}
                    value={exercise.name}
                    onChange={(event) =>
                      updateExercise(index, "name", event.target.value)
                    }
                    placeholder="Goblet squat"
                    className={fieldClass}
                  />
                </label>
                <label className="text-xs font-semibold text-[#43493d]">
                  Sets
                  <input
                    required
                    type="number"
                    min={1}
                    max={30}
                    value={exercise.sets}
                    onChange={(event) =>
                      updateExercise(index, "sets", event.target.value)
                    }
                    className={fieldClass}
                  />
                </label>
                <label className="text-xs font-semibold text-[#43493d]">
                  Reps
                  <input
                    required
                    maxLength={30}
                    value={exercise.reps}
                    onChange={(event) =>
                      updateExercise(index, "reps", event.target.value)
                    }
                    placeholder="8–12"
                    className={fieldClass}
                  />
                </label>
                <label className="text-xs font-semibold text-[#43493d] sm:col-span-1 lg:col-span-2">
                  Rest (seconds)
                  <input
                    type="number"
                    min={0}
                    max={1800}
                    value={exercise.rest_seconds ?? ""}
                    onChange={(event) =>
                      updateExercise(index, "rest_seconds", event.target.value)
                    }
                    placeholder="60"
                    className={fieldClass}
                  />
                </label>
                <label className="text-xs font-semibold text-[#43493d] sm:col-span-1 lg:col-span-3">
                  Coaching cue
                  <input
                    maxLength={300}
                    value={exercise.notes ?? ""}
                    onChange={(event) =>
                      updateExercise(index, "notes", event.target.value)
                    }
                    placeholder="Keep your chest lifted"
                    className={fieldClass}
                  />
                </label>
                <button
                  type="button"
                  disabled={exercises.length <= 1}
                  onClick={() =>
                    setExercises((current) =>
                      current.filter((_, exerciseIndex) => exerciseIndex !== index),
                    )
                  }
                  className="inline-flex min-h-10 items-center justify-center gap-1.5 self-end rounded-lg border border-[#dfe6dc] px-3 text-xs font-semibold text-[#596653] transition-colors hover:bg-[#f3f4eb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827] disabled:cursor-not-allowed disabled:opacity-40 sm:col-span-2 lg:col-span-1"
                >
                  <Trash2 size={14} aria-hidden="true" />
                  Remove
                </button>
              </fieldset>
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              disabled={exercises.length >= 50}
              onClick={() =>
                setExercises((current) => [
                  ...current,
                  {
                    day_label: "Day 1",
                    name: "",
                    sets: 3,
                    reps: "10",
                    rest_seconds: 60,
                    notes: null,
                  },
                ])
              }
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-[#dfe6dc] bg-white px-3 text-sm font-semibold text-[#3f4b3b] transition-colors hover:bg-[#f3f4eb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827] disabled:opacity-40"
            >
              <Plus size={15} aria-hidden="true" />
              Add exercise
            </button>
            <button
              type="submit"
              disabled={saving || loading}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#b4f179] px-4 text-sm font-semibold text-[#10170c] transition-colors hover:bg-[#c5f59a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827] disabled:cursor-wait disabled:opacity-55"
            >
              <Save size={15} aria-hidden="true" />
              {saving ? "Saving plan…" : plan ? "Save changes" : "Create plan"}
            </button>
          </div>
          {errorMessage && (
            <p role="alert" className="rounded-lg bg-[#fff4f2] px-3 py-2 text-sm text-[#842b22]">
              {errorMessage}
            </p>
          )}
          {notice && (
            <p role="status" className="rounded-lg bg-[#edf4e7] px-3 py-2 text-sm text-[#416827]">
              {notice}
            </p>
          )}
        </form>
      )}
    </section>
  );
}

function TrainerWorkoutView() {
  const {
    data: members = [],
    error: membersError,
    isLoading: membersLoading,
    mutate: reloadMembers,
  } = useSWR("trainer-members-for-workouts", getMyTrainerMembers);
  const [selectedMemberId, setSelectedMemberId] = useState("");
  useEffect(() => {
    if (
      members.length > 0 &&
      !members.some((member) => member.id === selectedMemberId)
    ) {
      setSelectedMemberId(members[0].id);
    }
  }, [members, selectedMemberId]);

  const selectedMember = members.find((member) => member.id === selectedMemberId);
  const {
    data: plan,
    error: planError,
    isLoading: planLoading,
    mutate: reloadPlan,
  } = useSWR(
    selectedMember ? `trainer-workout:${selectedMember.id}` : null,
    () => getMemberWorkoutPlan(selectedMemberId),
  );

  return (
    <div className="min-w-0">
      <header className="mb-7">
        <h1 className="text-[28px] font-semibold tracking-[-.04em] text-[#1a1c17] sm:text-[36px]">
          Workout plans
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#596653] sm:text-base">
          Create clear, personalized routines for members assigned to you.
        </p>
      </header>
      {membersError ? (
        <div role="alert" className="rounded-xl border border-[#f1c7c2] bg-[#fff4f2] px-4 py-4 text-sm text-[#842b22]">
          <p>{getApiErrorMessage(membersError, "Assigned members could not be loaded.")}</p>
          <button
            type="button"
            onClick={() => void reloadMembers()}
            className="mt-2 min-h-9 font-semibold underline underline-offset-4"
          >
            Try again
          </button>
        </div>
      ) : membersLoading ? (
        <p role="status" className="text-sm text-[#596653]">Loading your members…</p>
      ) : members.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-[#cfdac7] bg-white px-5 py-10 text-center">
          <h2 className="text-base font-semibold text-[#1a1c17]">
            No assigned members yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-lg text-sm leading-6 text-[#596653]">
            Your gym admin needs to assign members to you before you can create
            their workout plans.
          </p>
        </section>
      ) : (
        <>
          <label className="mb-5 block max-w-md text-xs font-semibold text-[#43493d]">
            Choose a member
            <select
              value={selectedMemberId}
              onChange={(event) => setSelectedMemberId(event.target.value)}
              className={fieldClass}
            >
              {members.map((member: TrainerMember) => (
                <option key={member.id} value={member.id}>
                  {member.full_name}
                </option>
              ))}
            </select>
          </label>
          {selectedMember && (
            <TrainerWorkoutEditor
              key={selectedMember.id}
              member={selectedMember}
              plan={plan}
              loading={planLoading}
              loadError={planError}
              reload={reloadPlan}
            />
          )}
        </>
      )}
    </div>
  );
}

export default function WorkoutDashboard({ role }: { role: Role }) {
  return role === "trainer" ? <TrainerWorkoutView /> : <MemberWorkoutView />;
}
