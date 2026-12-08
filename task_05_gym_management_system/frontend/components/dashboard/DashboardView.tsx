"use client";

import Link from "next/link";
import useSWR from "swr";
import {
  ArrowDownRight,
  ArrowRight,
  Check,
  Mail,
  Phone,
  Users,
} from "lucide-react";
import MemberProfile from "@/components/dashboard/MemberProfile";
import MemberTrainerAssignments from "@/components/dashboard/MemberTrainerAssignments";
import TrainerDirectory from "@/components/dashboard/TrainerDirectory";
import TrainerRoster from "@/components/dashboard/TrainerRoster";
import { getApiErrorMessage } from "@/api/errors";
import { getAllMembers, getMyMemberProfile } from "@/api/members";
import {
  getTrainerCount,
  getMyTrainerMemberCount,
} from "@/api/trainers";
import type { Member } from "@/types/member";

type Role = "admin" | "trainer" | "member";
type Section =
  | "overview"
  | "members"
  | "trainers"
  | "classes"
  | "membership"
  | "profile";
type Metric = { label: string; value: string; note: string };

const headings: Record<Role, { title: string; description: string }> = {
  admin: {
    title: "Your gym, at a glance.",
    description: "Live member and trainer totals from your gym workspace.",
  },
  trainer: {
    title: "Your coaching roster.",
    description: "See the members currently assigned to your account.",
  },
  member: {
    title: "Your member profile.",
    description: "Review your account details and keep your profile current.",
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
      className="rounded-2xl border border-[#dfe6dc] bg-white p-5 sm:p-6"
    >
      <dl className="grid divide-y divide-[#e3e9df] sm:grid-cols-2 sm:divide-x sm:divide-y-0">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="py-4 first:pt-0 last:pb-0 sm:px-5 sm:py-1 sm:first:pl-0 sm:last:pr-0"
          >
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

function SummaryCards({ metrics }: { metrics: Metric[] }) {
  return (
    <section
      aria-label="Summary"
      className={`grid gap-3 ${metrics.length === 1 ? "max-w-xl" : "sm:grid-cols-2"}`}
    >
      {metrics.map((metric) => (
        <article
          key={metric.label}
          className="rounded-2xl border border-[#dfe6dc] bg-white p-5 transition duration-200 hover:border-[#dfe6dc] sm:p-6"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm text-[#596653]">{metric.label}</p>
            <span className="grid size-9 place-items-center rounded-xl bg-[#b4f179]/10 text-[#416827]">
              <Users size={17} aria-hidden="true" />
            </span>
          </div>
          <p className="mt-5 text-3xl font-semibold tracking-[-.055em]">
            {metric.value}
          </p>
          <p className="mt-1 text-xs text-[#596653]">{metric.note}</p>
        </article>
      ))}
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

function QuickActions({ role }: { role: Role }) {
  const actions =
    role === "admin"
      ? [
          { href: "/admin/members", label: "Manage members" },
          { href: "/admin/trainers/new", label: "Add a trainer" },
        ]
      : role === "trainer"
        ? [{ href: "/trainer/members", label: "View assigned members" }]
        : [{ href: "/member/profile", label: "View my profile" }];

  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((action, index) => (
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
      ))}
    </div>
  );
}

function FeatureUnavailable({
  role,
  title,
}: {
  role: Role;
  title: string;
}) {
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
  } = useSWR(role === "admin" && isOverview ? "overview/admin/members" : null, () =>
    getAllMembers(),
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
    data: trainerMemberCount,
    error: trainerError,
    isLoading: isLoadingTrainer,
    mutate: reloadTrainer,
  } = useSWR(
    role === "trainer" && isOverview ? "overview/trainer/member-count" : null,
    getMyTrainerMemberCount,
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

  if (role === "admin" && section === "members") {
    return <MemberTrainerAssignments />;
  }
  if (role === "admin" && section === "trainers") {
    return <TrainerDirectory />;
  }
  if (role === "trainer" && section === "members") {
    return <TrainerRoster />;
  }
  if (role === "member" && section === "profile") {
    return <MemberProfile />;
  }
  if (section === "classes" || section === "membership") {
    return (
      <FeatureUnavailable
        role={role}
        title={section === "classes" ? "Classes" : "Membership"}
      />
    );
  }

  const metrics: Metric[] =
    role === "admin"
      ? [
          {
            label: "Active members",
            value: isLoadingMembers
              ? "…"
              : members
                ? String(members.filter((member) => member.is_active).length)
                : "—",
            note: members ? `${members.length} total member records` : "From member profiles",
          },
          {
            label: "Trainers",
            value: isLoadingTrainers
              ? "…"
              : trainers !== undefined
                ? String(trainers)
                : "—",
            note: "From trainer profiles",
          },
        ]
      : role === "trainer"
        ? [
            {
              label: "My members",
              value: isLoadingTrainer
                ? "…"
                : trainerMemberCount === undefined
                  ? "—"
                  : String(trainerMemberCount),
              note: "Assigned to your account",
            },
          ]
        : [];

  const overviewError =
    role === "admin"
      ? membersError || trainersError
      : role === "trainer"
        ? trainerError
        : memberError;
  const isLoadingOverview =
    role === "admin"
      ? isLoadingMembers || isLoadingTrainers
      : role === "trainer"
        ? isLoadingTrainer
        : isLoadingMember;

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
              } else if (role === "trainer") {
                void reloadTrainer();
              } else {
                void reloadMember();
              }
            }}
            className="shrink-0 font-medium text-[#416827] underline underline-offset-4 disabled:cursor-wait disabled:opacity-60"
          >
            {isLoadingOverview ? "Retrying…" : "Try again"}
          </button>
        </div>
      )}
      {role === "admin" ? (
        <AdminSummary metrics={metrics} />
      ) : role === "trainer" ? (
        <SummaryCards metrics={metrics} />
      ) : null}
      {role === "member" ? (
        <div className="mt-7 max-w-2xl">
          <MemberProfileCard
            profile={memberProfile}
            isLoading={isLoadingMember}
          />
        </div>
      ) : (
        <div className="mt-5">
          <QuickActions role={role} />
        </div>
      )}
    </>
  );
}
