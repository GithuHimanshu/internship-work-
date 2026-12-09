"use client";

import Link from "next/link";
import useSWR from "swr";
import {
  ArrowDownRight,
  ArrowRight,
  BadgeIndianRupee,
  CalendarDays,
  Check,
  Dumbbell,
  Mail,
  MessageCircle,
  Phone,
  Users,
} from "lucide-react";
import MemberProfile from "@/components/dashboard/MemberProfile";
import MembershipDashboard from "@/components/dashboard/MembershipDashboard";
import MemberProgressPanel from "@/components/dashboard/MemberProgressPanel";
import MemberOverviewDetails from "@/components/dashboard/MemberOverviewDetails";
import MemberRequestsDashboard from "@/components/dashboard/MemberRequestsDashboard";
import MemberTrainerPanel from "@/components/dashboard/MemberTrainerPanel";
import MemberTrainerAssignments from "@/components/dashboard/MemberTrainerAssignments";
import { getMyChat } from "@/api/chat";
import TrainerDirectory from "@/components/dashboard/TrainerDirectory";
import TrainerRoster from "@/components/dashboard/TrainerRoster";
import { getApiErrorMessage } from "@/api/errors";
import { getMyMembershipSubscriptions } from "@/api/membership";
import { getAllMembers, getMyMemberProfile } from "@/api/members";
import { getMyWorkoutPlan } from "@/api/workouts";
import {
  getMyFitnessProgress,
  getMyWorkoutCompletions,
} from "@/api/member-features";
import {
  getTrainerCount,
  getTrainersPage,
  getMyTrainerMembers,
} from "@/api/trainers";
import type { Member } from "@/types/member";
import type { ChatConversation } from "@/types/chat";
import type { MembershipSubscription } from "@/types/membership";
import type { Trainer, TrainerMember } from "@/types/trainer";
import type { WorkoutPlan } from "@/types/workout";
import type { FitnessProgress } from "@/types/member-features";

type Role = "admin" | "trainer" | "member";
type Section =
  | "overview"
  | "members"
  | "trainers"
  | "classes"
  | "membership"
  | "requests"
  | "profile";
type Metric = { label: string; value: string; note: string };

const headings: Record<Role, { title: string; description: string }> = {
  admin: {
    title: "Your gym, at a glance.",
    description:
      "Track membership, coaching coverage, and the people in your gym.",
  },
  trainer: {
    title: "Your coaching overview.",
    description: "See who you coach and how your assigned roster is doing.",
  },
  member: {
    title: "Your gym membership.",
    description:
      "Check your membership status and keep your profile up to date.",
  },
};

function PageHeading({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <div className="mb-8">
      <h1 className="text-balance text-3xl font-semibold tracking-[-.04em] sm:text-4xl">
        {title}
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#596653] sm:text-base">
        {description}
      </p>
    </div>
  );
}

function AdminSummary({ metrics }: { metrics: Metric[] }) {
  return (
    <section
      aria-label="Gym summary"
      className="rounded-2xl border border-[#dfe6dc] bg-white px-4 py-4 sm:px-6"
    >
      <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
        {metrics.map((metric) => (
          <div key={metric.label} className="min-w-0">
            <dt className="text-sm text-[#596653]">{metric.label}</dt>
            <dd className="mt-2 text-3xl font-semibold tracking-[-.04em] tabular-nums">
              {metric.value}
            </dd>
            <p className="mt-1 text-xs text-[#5c6957]">{metric.note}</p>
          </div>
        ))}
      </dl>
    </section>
  );
}

function AdminPeopleOverview({
  members,
  trainers,
  isLoading,
  membersError,
  trainersError,
}: {
  members?: Member[];
  trainers?: Trainer[];
  isLoading: boolean;
  membersError?: unknown;
  trainersError?: unknown;
}) {
  const recentMembers = members?.slice(0, 4) ?? [];
  const recentTrainers = trainers?.slice(0, 4) ?? [];

  return (
    <div className="mt-5 grid gap-5 lg:grid-cols-2">
      <section
        aria-label="Recent members"
        className="rounded-2xl border border-[#dfe6dc] bg-white p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Recent members</h2>
            <p className="mt-1 text-sm text-[#596653]">
              Newest profiles in your gym.
            </p>
          </div>
          <Users
            size={18}
            className="mt-1 shrink-0 text-[#416827]"
            aria-hidden="true"
          />
        </div>
        {isLoading ? (
          <p role="status" className="mt-5 text-sm text-[#596653]">
            Loading member details…
          </p>
        ) : membersError ? (
          <p role="alert" className="mt-5 text-sm text-[#842b22]">
            {getApiErrorMessage(
              membersError,
              "Member details could not be loaded.",
            )}
          </p>
        ) : recentMembers.length === 0 ? (
          <p className="mt-5 rounded-xl border border-dashed border-[#cfdac7] bg-[#f9faf1] px-4 py-6 text-sm leading-6 text-[#596653]">
            No member profiles yet. New members will appear here when they join
            your gym.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[#e3e9df]">
            {recentMembers.map((member) => (
              <li
                key={member.id}
                className="flex min-w-0 items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#1a1c17]">
                    {member.full_name}
                  </p>
                  <p className="mt-1 truncate text-xs text-[#596653]">
                    {member.trainer?.full_name ?? "No trainer assigned"}
                    {" · "}Joined {formatOverviewDate(member.joined_at)}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold ${
                    member.is_active
                      ? "bg-[#d5e9c2] text-[#416827]"
                      : "bg-[#edf2e9] text-[#596653]"
                  }`}
                >
                  {member.is_active ? "Active" : "Inactive"}
                </span>
              </li>
            ))}
          </ul>
        )}
        <Link
          href="/admin/members"
          className="mt-4 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[#416827] underline-offset-4 hover:underline"
        >
          Manage members <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </section>

      <section
        aria-label="Trainers"
        className="rounded-2xl border border-[#dfe6dc] bg-white p-5 sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Your trainers</h2>
            <p className="mt-1 text-sm text-[#596653]">
              Coaching team and specializations.
            </p>
          </div>
          <Users
            size={18}
            className="mt-1 shrink-0 text-[#416827]"
            aria-hidden="true"
          />
        </div>
        {isLoading ? (
          <p role="status" className="mt-5 text-sm text-[#596653]">
            Loading trainer details…
          </p>
        ) : trainersError ? (
          <p role="alert" className="mt-5 text-sm text-[#842b22]">
            {getApiErrorMessage(
              trainersError,
              "Trainer details could not be loaded.",
            )}
          </p>
        ) : recentTrainers.length === 0 ? (
          <p className="mt-5 rounded-xl border border-dashed border-[#cfdac7] bg-[#f9faf1] px-4 py-6 text-sm leading-6 text-[#596653]">
            No trainers yet. Add a trainer to start assigning coaching support.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[#e3e9df]">
            {recentTrainers.map((trainer) => (
              <li
                key={trainer.id}
                className="flex min-w-0 items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#1a1c17]">
                    {trainer.full_name}
                  </p>
                  <p className="mt-1 truncate text-xs text-[#596653]">
                    {trainer.specialization} · {trainer.experience_years}{" "}
                    {trainer.experience_years === 1 ? "year" : "years"}{" "}
                    experience
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold ${
                    trainer.is_active
                      ? "bg-[#d5e9c2] text-[#416827]"
                      : "bg-[#edf2e9] text-[#596653]"
                  }`}
                >
                  {trainer.is_active ? "Active" : "Inactive"}
                </span>
              </li>
            ))}
          </ul>
        )}
        <Link
          href="/admin/trainers"
          className="mt-4 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[#416827] underline-offset-4 hover:underline"
        >
          Manage trainers <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </section>
    </div>
  );
}

function formatOverviewDate(value?: string | null) {
  if (!value) return "Unavailable";
  const date = new Date(`${value.slice(0, 10)}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return "Unavailable";
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function MemberMembershipCard({
  subscription,
  isLoading,
  error,
}: {
  subscription?: MembershipSubscription;
  isLoading: boolean;
  error?: unknown;
}) {
  const isPending = subscription?.status === "pending";
  const isActive = subscription?.status === "active";

  return (
    <section
      aria-label="Membership status"
      className="rounded-2xl border border-[#dfe6dc] bg-white p-5 sm:p-6"
    >
      <div className="flex items-center gap-2">
        <BadgeIndianRupee
          size={18}
          className="text-[#416827]"
          aria-hidden="true"
        />
        <h2 className="text-lg font-semibold">Membership</h2>
      </div>
      {isLoading ? (
        <p role="status" className="mt-5 text-sm text-[#596653]">
          Loading membership…
        </p>
      ) : error ? (
        <p role="alert" className="mt-5 text-sm text-[#842b22]">
          {getApiErrorMessage(error, "Membership status could not be loaded.")}
        </p>
      ) : subscription ? (
        <>
          <div className="mt-5 flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-[#1a1c17]">
              {subscription.plan_name}
            </h3>
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                isPending
                  ? "bg-amber-100 text-amber-800"
                  : isActive
                    ? "bg-[#d5e9c2] text-[#416827]"
                    : "bg-[#edf2e9] text-[#596653]"
              }`}
            >
              {subscription.status}
            </span>
          </div>
          <p className="mt-2 text-sm text-[#596653]">
            ₹{Number(subscription.price_inr).toLocaleString("en-IN")} ·{" "}
            {subscription.duration_days} days
          </p>
          <p className="mt-1 text-xs text-[#596653]">
            {isPending
              ? "Waiting for your gym to confirm payment."
              : isActive && subscription.expires_at
                ? `Active until ${formatOverviewDate(subscription.expires_at)}`
                : "See your subscription history and available plans."}
          </p>
        </>
      ) : (
        <p className="mt-5 text-sm leading-6 text-[#596653]">
          No active membership yet. Browse plans to find the right option for
          you.
        </p>
      )}
      <Link
        href="/member/membership"
        className="mt-5 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[#416827] underline-offset-4 hover:underline"
      >
        View plans & subscriptions <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </section>
  );
}

function MemberTrainingOverview({
  workoutPlan,
  chat,
  isLoading,
  workoutError,
  chatError,
  reloadWorkout,
  reloadChat,
}: {
  workoutPlan?: WorkoutPlan | null;
  chat?: ChatConversation;
  isLoading: boolean;
  workoutError?: unknown;
  chatError?: unknown;
  reloadWorkout: () => Promise<unknown>;
  reloadChat: () => Promise<unknown>;
}) {
  const latestMessage = chat?.messages[chat.messages.length - 1];

  return (
    <section
      aria-label="Training plan and coach chat"
      className="mt-5 rounded-2xl border border-[#dfe6dc] bg-white p-5 sm:p-6"
    >
      <h2 className="text-lg font-semibold">Training & support</h2>
      <p className="mt-1 text-sm text-[#596653]">
        Your trainer’s plan and a private way to stay in touch.
      </p>
      <div className="mt-5 grid gap-5 divide-y divide-[#e3e9df] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
        <div className="min-w-0 pb-5 sm:pr-5 sm:pb-0">
          <div className="flex items-center gap-2">
            <Dumbbell size={17} className="text-[#416827]" aria-hidden="true" />
            <h3 className="text-sm font-semibold text-[#1a1c17]">
              Workout plan
            </h3>
          </div>
          {isLoading ? (
            <p role="status" className="mt-3 text-sm text-[#596653]">
              Loading plan…
            </p>
          ) : workoutError ? (
            <div className="mt-3">
              <p role="alert" className="text-sm text-[#842b22]">
                Plan could not be loaded.
              </p>
              <button
                type="button"
                onClick={() => void reloadWorkout()}
                className="mt-1 min-h-9 text-xs font-semibold text-[#416827] underline underline-offset-4"
              >
                Try again
              </button>
            </div>
          ) : workoutPlan ? (
            <>
              <p className="mt-3 font-medium text-[#1a1c17]">
                {workoutPlan.title}
              </p>
              <p className="mt-1 text-xs leading-5 text-[#596653]">
                {workoutPlan.exercises.length} exercises · Coach{" "}
                {workoutPlan.trainer_name}
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm leading-5 text-[#596653]">
              Your trainer hasn’t added a workout plan yet.
            </p>
          )}
          <Link
            href="/member/workouts"
            className="mt-3 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-[#416827] underline-offset-4 hover:underline"
          >
            View workout plan <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
        {/* <div className="min-w-0 pt-5 sm:pl-5 sm:pt-0">
          <div className="flex items-center gap-2">
            <MessageCircle
              size={17}
              className="text-[#416827]"
              aria-hidden="true"
            />
            <h3 className="text-sm font-semibold text-[#1a1c17]">
              Trainer chat
            </h3>
          </div>
          {isLoading ? (
            <p role="status" className="mt-3 text-sm text-[#596653]">
              Checking your coach…
            </p>
          ) : chatError ? (
            <div className="mt-3">
              <p role="alert" className="text-sm text-[#842b22]">
                Chat status could not be loaded.
              </p>
              <button
                type="button"
                onClick={() => void reloadChat()}
                className="mt-1 min-h-9 text-xs font-semibold text-[#416827] underline underline-offset-4"
              >
                Try again
              </button>
            </div>
          ) : chat?.trainer_name ? (
            <>
              <p className="mt-3 font-medium text-[#1a1c17]">
                {chat.trainer_name}
              </p>
              <p className="mt-1 text-xs leading-5 text-[#596653]">
                {latestMessage
                  ? `Conversation updated ${formatOverviewDate(latestMessage.created_at)}`
                  : "Your private conversation is ready."}
              </p>
            </>
          ) : (
            <p className="mt-3 text-sm leading-5 text-[#596653]">
              A trainer will appear here after your gym assigns one.
            </p>
          )}
          <Link
            href="/member/chat"
            className="mt-3 inline-flex min-h-9 items-center gap-1.5 text-sm font-semibold text-[#416827] underline-offset-4 hover:underline"
          >
            Chat with trainer <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div> */}
      </div>
    </section>
  );
}

function MemberProfileCard({
  profile,
  isLoading,
}: {
  profile?: Member;
  isLoading: boolean;
}) {
  const missingValue = isLoading ? "Loading…" : "Unavailable";

  return (
    <section className="rounded-2xl border border-[#dfe6dc] bg-white p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">Member profile</h2>
        </div>
        <span className="grid size-10 place-items-center rounded-xl bg-[#b4f179]/10 text-[#416827]">
          <Users size={17} />
        </span>
      </div>
      <dl className="mt-5 flex flex-col gap-4">
        <div>
          <dt className="text-[11px] text-[#596653]">Full name</dt>
          <dd className="mt-1 text-sm text-[#293726]">
            {profile?.full_name ?? missingValue}
          </dd>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="flex items-center gap-1.5 text-[11px] text-[#596653]">
              <Mail size={12} /> Email
            </dt>
            <dd className="mt-1 break-all text-sm text-[#3f4b3b]">
              {profile?.email ?? (profile ? "Not added" : missingValue)}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-[11px] text-[#596653]">
              <Phone size={12} /> Phone
            </dt>
            <dd className="mt-1 text-sm text-[#3f4b3b]">
              {profile?.phone ?? (profile ? "Not added" : missingValue)}
            </dd>
          </div>
        </div>
        <div className="grid gap-4 border-t border-[#dfe6dc] pt-4 sm:grid-cols-2">
          <div>
            <dt className="flex items-center gap-1.5 text-[11px] text-[#596653]">
              <CalendarDays size={12} /> Joined
            </dt>
            <dd className="mt-1 text-sm text-[#3f4b3b]">
              {profile ? formatOverviewDate(profile.joined_at) : missingValue}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-[11px] text-[#596653]">
              <Users size={12} /> Coach
            </dt>
            <dd className="mt-1 text-sm text-[#3f4b3b]">
              {profile?.trainer?.full_name ??
                (profile
                  ? profile.trainer_id
                    ? "Assigned"
                    : "Not assigned"
                  : missingValue)}
            </dd>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-[#dfe6dc] pt-4">
          <dt className="text-xs text-[#596653]">Account status</dt>
          <dd
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs ${profile?.is_active ? "bg-[#b4f179]/10 text-[#416827]" : "bg-[#edf2e9] text-[#596653]"}`}
          >
            <Check size={13} />
            {profile
              ? profile.is_active
                ? "Active"
                : "Inactive"
              : missingValue}
          </dd>
        </div>
      </dl>
      <Link
        href="/member/profile"
        className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-[#416827]"
      >
        Manage profile <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </section>
  );
}

function QuickActions({ role }: { role: "admin" | "trainer" }) {
  const actions =
    role === "admin"
      ? [
          { href: "/admin/members", label: "Manage members" },
          { href: "/admin/trainers/new", label: "Add a trainer" },
          { href: "/admin/membership", label: "Plans & subscriptions" },
        ]
      : [{ href: "/trainer/profile", label: "Update my profile" }];
  const trainerActions = [
    { href: "/trainer/workouts", label: "Manage workout plans" },
    { href: "/trainer/chat", label: "Open member chat" },
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {[...actions, ...(role === "trainer" ? trainerActions : [])].map(
        (action, index) => (
          <Link
            key={action.href}
            href={action.href}
            className={`inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors ${index === 0 ? "bg-[#b4f179] text-[#10170c] hover:bg-[#c5f59a]" : "border border-[#dfe6dc] text-[#3f4b3b] hover:border-[#dfe6dc] hover:bg-[#edf2e9] hover:text-[#182318]"}`}
          >
            {action.label}
            {index === 0 ? (
              <ArrowRight size={15} aria-hidden="true" />
            ) : (
              <ArrowDownRight size={15} aria-hidden="true" />
            )}
          </Link>
        ),
      )}
    </div>
  );
}

function TrainerOverview({
  members,
  isLoading,
}: {
  members?: TrainerMember[];
  isLoading: boolean;
}) {
  const roster = members ?? [];
  const activeCount = roster.filter((member) => member.is_active).length;
  const inactiveCount = roster.length - activeCount;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
      <section
        aria-label="Roster summary"
        className="rounded-2xl border border-[#dfe6dc] bg-white p-5 sm:p-6"
      >
        <h2 className="text-lg font-semibold">Your roster</h2>
        <p className="mt-1 text-sm text-[#596653]">
          Members currently assigned to you.
        </p>
        <dl className="mt-5 grid grid-cols-3 gap-3 border-y border-[#e3e9df] py-4">
          <div>
            <dt className="text-xs text-[#596653]">Assigned</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">
              {isLoading ? "—" : roster.length}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#596653]">Active</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">
              {isLoading ? "—" : activeCount}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-[#596653]">Inactive</dt>
            <dd className="mt-1 text-2xl font-semibold tabular-nums">
              {isLoading ? "—" : inactiveCount}
            </dd>
          </div>
        </dl>
        <Link
          href="/trainer/members"
          className="mt-4 inline-flex min-h-10 items-center gap-1.5 text-sm font-semibold text-[#416827] underline-offset-4 hover:underline"
        >
          Open full roster <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </section>

      <section
        aria-label="Assigned members"
        className="rounded-2xl border border-[#dfe6dc] bg-white p-5 sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold">Assigned members</h2>
            <p className="mt-1 text-sm text-[#596653]">
              A quick view of your coaching roster.
            </p>
          </div>
          <Users
            size={18}
            className="shrink-0 text-[#416827]"
            aria-hidden="true"
          />
        </div>
        {isLoading ? (
          <p role="status" className="mt-5 text-sm text-[#596653]">
            Loading assigned members…
          </p>
        ) : roster.length === 0 ? (
          <p className="mt-5 rounded-xl border border-dashed border-[#cfdac7] bg-[#f9faf1] px-4 py-6 text-sm leading-6 text-[#596653]">
            No members are assigned to you yet. Your gym admin can assign
            members from the member directory.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[#e3e9df]">
            {roster.slice(0, 4).map((member) => (
              <li
                key={member.id}
                className="flex min-w-0 items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-[#1a1c17]">
                    {member.full_name}
                  </p>
                  <p className="mt-1 text-xs text-[#596653]">
                    Joined {formatOverviewDate(member.joined_at)}
                  </p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2 py-1 text-[11px] font-semibold ${
                    member.is_active
                      ? "bg-[#d5e9c2] text-[#416827]"
                      : "bg-[#edf2e9] text-[#596653]"
                  }`}
                >
                  {member.is_active ? "Active" : "Inactive"}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

function FeatureUnavailable({ role, title }: { role: Role; title: string }) {
  return (
    <section
      aria-labelledby="unavailable-heading"
      className="rounded-2xl border border-[#dfe6dc] bg-white p-6 sm:p-8"
    >
      <h1
        id="unavailable-heading"
        className="text-balance text-2xl font-semibold tracking-[-.04em]"
      >
        {title} {title === "Classes" ? "are" : "is"} not available yet.
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#596653]">
        This workspace currently supports member and trainer profiles, trainer
        assignments, and account management. No sample records are shown here.
      </p>
      <Link
        href={`/${role}`}
        className="mt-5 inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#416827] underline-offset-4 hover:underline"
      >
        Return to overview <ArrowRight size={15} aria-hidden="true" />
      </Link>
    </section>
  );
}

export default function DashboardView({
  role,
  section = "overview",
}: {
  role: Role;
  section?: Section;
}) {
  const isOverview = section === "overview";
  const {
    data: members,
    error: membersError,
    isLoading: isLoadingMembers,
    mutate: reloadMembers,
  } = useSWR(
    role === "admin" && isOverview ? "overview/admin/members" : null,
    () => getAllMembers(),
  );
  const {
    data: trainers,
    error: trainersError,
    isLoading: isLoadingTrainers,
    mutate: reloadTrainers,
  } = useSWR(
    role === "admin" && isOverview ? "overview/admin/trainers" : null,
    getTrainerCount,
  );
  const {
    data: trainerPreview,
    error: trainerPreviewError,
    isLoading: isLoadingTrainerPreview,
    mutate: reloadTrainerPreview,
  } = useSWR(
    role === "admin" && isOverview ? "overview/admin/trainer-preview" : null,
    () => getTrainersPage({ limit: 4 }).then((result) => result.data),
  );
  const {
    data: trainerMembers,
    error: trainerError,
    isLoading: isLoadingTrainer,
    mutate: reloadTrainer,
  } = useSWR(
    role === "trainer" && isOverview ? "overview/trainer/member-count" : null,
    getMyTrainerMembers,
  );
  const {
    data: memberProfile,
    error: memberError,
    isLoading: isLoadingMember,
    mutate: reloadMember,
  } = useSWR(
    role === "member" && isOverview ? "overview/member/profile" : null,
    getMyMemberProfile,
  );
  const {
    data: memberSubscriptions = [],
    error: memberSubscriptionsError,
    isLoading: isLoadingMembership,
    mutate: reloadMembership,
  } = useSWR(
    role === "member" && isOverview ? "overview/member/subscriptions" : null,
    getMyMembershipSubscriptions,
  );
  const {
    data: memberWorkoutPlan,
    error: memberWorkoutError,
    isLoading: isLoadingWorkout,
    mutate: reloadWorkout,
  } = useSWR(
    role === "member" && isOverview ? "overview/member/workout" : null,
    getMyWorkoutPlan,
  );
  const {
    data: memberChat,
    error: memberChatError,
    isLoading: isLoadingChat,
    mutate: reloadChat,
  } = useSWR(
    role === "member" && isOverview ? "overview/member/chat" : null,
    getMyChat,
    { refreshInterval: 30000 },
  );
  const {
    data: memberCompletions = [],
    error: memberCompletionsError,
    isLoading: isLoadingCompletions,
    mutate: reloadCompletions,
  } = useSWR(
    role === "member" && isOverview ? "overview/member/completions" : null,
    getMyWorkoutCompletions,
  );
  const {
    data: memberProgress,
    error: memberProgressError,
    isLoading: isLoadingProgress,
    mutate: reloadProgress,
  } = useSWR<FitnessProgress>(
    role === "member" && isOverview ? "member-progress" : null,
    getMyFitnessProgress,
  );

  if (role === "admin" && section === "members") {
    return <MemberTrainerAssignments />;
  }
  if (role === "admin" && section === "trainers") {
    return <TrainerDirectory />;
  }
  if (role === "admin" && section === "requests") {
    return <MemberRequestsDashboard />;
  }
  if (role === "trainer" && section === "members") {
    return <TrainerRoster />;
  }
  if (role === "member" && section === "profile") {
    return <MemberProfile />;
  }
  if (section === "membership" && (role === "admin" || role === "member")) {
    return <MembershipDashboard role={role} />;
  }
  if (section === "classes" || section === "membership") {
    return (
      <FeatureUnavailable
        role={role}
        title={section === "classes" ? "Classes" : "Membership"}
      />
    );
  }

  const activeMemberCount =
    members?.filter((member) => member.is_active).length ?? 0;
  const inactiveMemberCount =
    members === undefined ? 0 : members.length - activeMemberCount;
  const unassignedMemberCount =
    members?.filter((member) => !member.trainer_id).length ?? 0;
  const metrics: Metric[] =
    role === "admin"
      ? [
          {
            label: "Active members",
            value: isLoadingMembers
              ? "…"
              : members !== undefined
                ? String(activeMemberCount)
                : "—",
            note: members
              ? `of ${members.length} current members`
              : "Current gym records",
          },
          {
            label: "Inactive members",
            value: isLoadingMembers
              ? "…"
              : members !== undefined
                ? String(inactiveMemberCount)
                : "—",
            note: "Member accounts paused",
          },
          {
            label: "Need a trainer",
            value: isLoadingMembers
              ? "…"
              : members !== undefined
                ? String(unassignedMemberCount)
                : "—",
            note: "Members without an assignment",
          },
          {
            label: "Trainers",
            value: isLoadingTrainers
              ? "…"
              : trainers !== undefined
                ? String(trainers)
                : "—",
            note: "Current trainer profiles",
          },
        ]
      : [];

  const overviewError =
    role === "admin"
      ? membersError || trainersError || trainerPreviewError
      : role === "trainer"
        ? trainerError
        : memberError ||
          memberSubscriptionsError ||
          memberWorkoutError ||
          memberChatError ||
          memberCompletionsError ||
          memberProgressError;
  const isLoadingOverview =
    role === "admin"
      ? isLoadingMembers || isLoadingTrainers || isLoadingTrainerPreview
      : role === "trainer"
        ? isLoadingTrainer
        : isLoadingMember ||
          isLoadingMembership ||
          isLoadingWorkout ||
          isLoadingChat ||
          isLoadingCompletions ||
          isLoadingProgress;

  return (
    <>
      <PageHeading
        title={headings[role].title}
        description={headings[role].description}
      />
      {overviewError && (
        <div
          role="alert"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-300/15 bg-rose-300/[.05] px-4 py-3 text-sm text-rose-800"
        >
          <span>
            {getApiErrorMessage(
              overviewError,
              "Dashboard information could not be loaded.",
            )}
          </span>
          <button
            type="button"
            disabled={isLoadingOverview}
            onClick={() => {
              if (role === "admin") {
                void reloadMembers();
                void reloadTrainers();
                void reloadTrainerPreview();
              } else if (role === "trainer") {
                void reloadTrainer();
              } else {
                void reloadMember();
                void reloadMembership();
                void reloadWorkout();
                void reloadChat();
                void reloadCompletions();
                void reloadProgress();
              }
            }}
            className="shrink-0 font-medium text-[#416827] underline underline-offset-4 disabled:cursor-wait disabled:opacity-60"
          >
            {isLoadingOverview ? "Retrying…" : "Try again"}
          </button>
        </div>
      )}
      {role === "admin" ? (
        <>
          <AdminSummary metrics={metrics} />
          <AdminPeopleOverview
            members={members}
            trainers={trainerPreview}
            isLoading={isLoadingMembers || isLoadingTrainerPreview}
            membersError={membersError}
            trainersError={trainerPreviewError}
          />
        </>
      ) : role === "trainer" ? (
        <TrainerOverview
          members={trainerMembers}
          isLoading={isLoadingTrainer}
        />
      ) : null}
      {role === "member" ? (
        <>
          <div className="mt-7 grid gap-5 lg:grid-cols-2">
            <MemberProfileCard
              profile={memberProfile}
              isLoading={isLoadingMember}
            />
            <MemberMembershipCard
              subscription={
                memberSubscriptions.find(
                  (subscription) => subscription.status === "active",
                ) ??
                memberSubscriptions.find(
                  (subscription) => subscription.status === "pending",
                )
              }
              isLoading={isLoadingMembership}
              error={memberSubscriptionsError}
            />
          </div>
          <MemberTrainingOverview
            workoutPlan={memberWorkoutPlan}
            chat={memberChat}
            isLoading={isLoadingWorkout || isLoadingChat}
            workoutError={memberWorkoutError}
            chatError={memberChatError}
            reloadWorkout={reloadWorkout}
            reloadChat={reloadChat}
          />
          {/* <MemberTrainerPanel trainer={memberProfile?.trainer} /> */}
          <MemberOverviewDetails
            workoutPlan={memberWorkoutPlan}
            completions={memberCompletions}
            subscriptions={memberSubscriptions}
            progress={memberProgress}
          />
          <MemberProgressPanel />
        </>
      ) : role === "trainer" ? (
        <div className="mt-5">
          <QuickActions role={role} />
        </div>
      ) : null}
      {role === "admin" && (
        <div className="mt-5">
          <QuickActions role={role} />
        </div>
      )}
    </>
  );
}
