"use client";

import Link from "next/link";
import useSWR from "swr";
import {
  ArrowDownRight,
  ArrowRight,
  CalendarDays,
  Check,
  Dumbbell,
  Mail,
  Phone,
  Users,
} from "lucide-react";
import DashboardLayout from "@/components/dashboard/DashboardLayout";
import MemberProfile from "@/components/dashboard/MemberProfile";
import MemberTrainerAssignments from "@/components/dashboard/MemberTrainerAssignments";
import TrainerDirectory from "@/components/dashboard/TrainerDirectory";
import TrainerRoster from "@/components/dashboard/TrainerRoster";
import { getApiErrorMessage } from "@/lib/api-errors";
import { getAllMembers, getMyMemberProfile } from "@/lib/members-api";
import {
  getAllTrainers,
  getMyTrainerMemberCount,
} from "@/lib/trainers-api";
import type { Member } from "@/lib/members-api";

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
    title: "Your coaching day.",
    description: "See the members currently assigned to your account.",
  },
  member: {
    title: "Your week, at a glance.",
    description: "Review your profile and account status.",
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
    <div className="mb-7">
      <p className="mb-2 text-xs font-semibold uppercase tracking-[.14em] text-[#b4f179]">
        Good to see you
      </p>
      <h1 className="text-3xl font-semibold tracking-[-.055em] sm:text-4xl">
        {title}
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-white/50 sm:text-base">
        {description}
      </p>
    </div>
  );
}

function SummaryCards({ metrics }: { metrics: Metric[] }) {
  return (
    <section
      aria-label="Summary"
      className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
    >
      {metrics.map((metric, index) => (
        <article
          key={metric.label}
          className="rounded-2xl border border-white/[.08] bg-[#101512] p-5 transition duration-200 hover:border-white/[.14] sm:p-6"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm text-white/50">{metric.label}</p>
            <span className="grid size-9 place-items-center rounded-xl bg-[#b4f179]/10 text-[#b4f179]">
              {index === 0 ? (
                <Users size={17} />
              ) : index === 1 ? (
                <Dumbbell size={17} />
              ) : (
                <CalendarDays size={17} />
              )}
            </span>
          </div>
          <p className="mt-5 text-3xl font-semibold tracking-[-.055em]">
            {metric.value}
          </p>
          <p className="mt-1 text-xs text-white/40">{metric.note}</p>
        </article>
      ))}
    </section>
  );
}

function MemberProfileCard({ profile }: { profile?: Member }) {
  return (
    <section className="rounded-2xl border border-white/[.08] bg-[#101512] p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.13em] text-[#b4f179]">
            Your details
          </p>
          <h2 className="mt-2 text-lg font-semibold">Member profile</h2>
        </div>
        <span className="grid size-10 place-items-center rounded-xl bg-[#b4f179]/10 text-[#b4f179]">
          <Users size={17} />
        </span>
      </div>
      <dl className="mt-5 flex flex-col gap-4">
        <div>
          <dt className="text-[11px] text-white/40">Full name</dt>
          <dd className="mt-1 text-sm text-white/80">
            {profile?.full_name ?? "Loading…"}
          </dd>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <dt className="flex items-center gap-1.5 text-[11px] text-white/40">
              <Mail size={12} /> Email
            </dt>
            <dd className="mt-1 break-all text-sm text-white/70">
              {profile?.email ?? "Not added"}
            </dd>
          </div>
          <div>
            <dt className="flex items-center gap-1.5 text-[11px] text-white/40">
              <Phone size={12} /> Phone
            </dt>
            <dd className="mt-1 text-sm text-white/70">
              {profile?.phone ?? "Not added"}
            </dd>
          </div>
        </div>
        <div className="flex items-center justify-between border-t border-white/[.07] pt-4">
          <dt className="text-xs text-white/40">Account status</dt>
          <dd
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs ${profile?.is_active ? "bg-[#b4f179]/10 text-[#c5f59a]" : "bg-white/[.06] text-white/50"}`}
          >
            <Check size={13} />
            {profile ? (profile.is_active ? "Active" : "Inactive") : "Loading"}
          </dd>
        </div>
      </dl>
      <Link
        href="/member/profile"
        className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#c5f59a]"
      >
        Manage profile <ArrowRight size={13} />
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
          className={`inline-flex min-h-10 items-center gap-2 rounded-xl px-4 text-sm font-semibold transition ${index === 0 ? "bg-[#b4f179] text-[#10170c] hover:bg-[#c5f59a]" : "border border-white/10 text-white/70 hover:border-white/20 hover:bg-white/[.04] hover:text-white"}`}
        >
          {action.label}
          {index === 0 ? <ArrowRight size={15} /> : <ArrowDownRight size={15} />}
        </Link>
      ))}
    </div>
  );
}

function FeatureUnavailable({ title }: { title: string }) {
  return (
    <section className="rounded-2xl border border-white/[.08] bg-[#101512] p-6 sm:p-8">
      <p className="text-xs font-semibold uppercase tracking-[.14em] text-[#b4f179]">
        {title}
      </p>
      <h1 className="mt-3 text-2xl font-semibold tracking-[-.04em]">
        This feature is not connected yet.
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-white/50">
        The current gym API does not provide class scheduling or membership
        endpoints. No sample records are shown here.
      </p>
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
  } = useSWR(role === "admin" && isOverview ? "overview/admin/members" : null, () =>
    getAllMembers(),
  );
  const {
    data: trainers,
    error: trainersError,
    isLoading: isLoadingTrainers,
  } = useSWR(role === "admin" && isOverview ? "overview/admin/trainers" : null, getAllTrainers);
  const {
    data: trainerMemberCount,
    error: trainerError,
    isLoading: isLoadingTrainer,
  } = useSWR(
    role === "trainer" && isOverview ? "overview/trainer/member-count" : null,
    getMyTrainerMemberCount,
  );
  const {
    data: memberProfile,
    error: memberError,
    isLoading: isLoadingMember,
  } = useSWR(
    role === "member" && isOverview ? "overview/member/profile" : null,
    getMyMemberProfile,
  );

  if (role === "admin" && section === "members") {
    return (
      <DashboardLayout role={role}>
        <MemberTrainerAssignments />
      </DashboardLayout>
    );
  }
  if (role === "admin" && section === "trainers") {
    return (
      <DashboardLayout role={role}>
        <TrainerDirectory />
      </DashboardLayout>
    );
  }
  if (role === "trainer" && section === "members") {
    return (
      <DashboardLayout role={role}>
        <TrainerRoster />
      </DashboardLayout>
    );
  }
  if (role === "member" && section === "profile") {
    return (
      <DashboardLayout role={role}>
        <MemberProfile />
      </DashboardLayout>
    );
  }
  if (section === "classes" || section === "membership") {
    return (
      <DashboardLayout role={role}>
        <FeatureUnavailable
          title={section === "classes" ? "Classes" : "Membership"}
        />
      </DashboardLayout>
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
            value: isLoadingTrainers ? "…" : trainers ? String(trainers.length) : "—",
            note: "From trainer profiles",
          },
          {
            label: "Class schedule",
            value: "—",
            note: "Not available in the current API",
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
            {
              label: "Sessions today",
              value: "—",
              note: "Not available in the current API",
            },
            {
              label: "This week",
              value: "—",
              note: "Not available in the current API",
            },
          ]
        : [
            {
              label: "Profile status",
              value: isLoadingMember
                ? "…"
                : memberProfile
                  ? memberProfile.is_active
                    ? "Active"
                    : "Inactive"
                  : "—",
              note: "From your member profile",
            },
            {
              label: "Check-ins",
              value: "—",
              note: "Not available in the current API",
            },
            {
              label: "Next class",
              value: "—",
              note: "Not available in the current API",
            },
          ];

  const overviewError =
    role === "admin"
      ? membersError || trainersError
      : role === "trainer"
        ? trainerError
        : memberError;

  return (
    <DashboardLayout role={role}>
      <PageHeading
        title={headings[role].title}
        description={headings[role].description}
      />
      {overviewError && (
        <p
          role="alert"
          className="mb-5 rounded-xl border border-rose-300/15 bg-rose-300/[.05] px-4 py-3 text-sm text-rose-100"
        >
          {getApiErrorMessage(overviewError, "Dashboard information could not be loaded.")}
        </p>
      )}
      <SummaryCards metrics={metrics} />
      <div className="mt-5 grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(280px,.8fr)]">
        <div className="flex flex-col gap-5">
          <QuickActions role={role} />
          <FeatureUnavailable title="Classes and schedules" />
        </div>
        {role === "member" ? (
          <MemberProfileCard profile={memberProfile} />
        ) : (
          <section className="flex flex-col justify-between rounded-2xl border border-[#b4f179]/15 bg-[#b4f179]/[.055] p-5 sm:p-6">
            <div>
              <span className="grid size-10 place-items-center rounded-xl bg-[#b4f179]/10 text-[#b4f179]">
                <CalendarDays size={18} />
              </span>
              <h2 className="mt-5 text-lg font-semibold tracking-[-.035em]">
                Keep the next step simple.
              </h2>
              <p className="mt-2 text-sm leading-6 text-white/50">
                {role === "admin"
                  ? "Review gym profiles and keep trainer assignments up to date."
                  : "Open your member roster to see who is assigned to you."}
              </p>
            </div>
            <Link
              href={role === "admin" ? "/admin/members" : "/trainer/members"}
              className="mt-6 inline-flex w-fit items-center gap-2 text-sm font-semibold text-[#c5f59a]"
            >
              {role === "admin" ? "Manage members" : "View my members"}
              <ArrowDownRight size={16} />
            </Link>
          </section>
        )}
      </div>
    </DashboardLayout>
  );
}
