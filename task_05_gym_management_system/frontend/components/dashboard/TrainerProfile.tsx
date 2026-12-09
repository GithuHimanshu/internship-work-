"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import Joi from "joi";
import useSWR from "swr";
import {
  CalendarDays,
  ChevronDown,
  Dumbbell,
  Mail,
  PencilLine,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { getApiErrorMessage } from "@/api/errors";
import {
  getMyTrainerProfile,
  updateMyTrainerProfile,
} from "@/api/trainers";
import type {
  TrainerSelfProfile,
  TrainerSelfUpdateInput,
} from "@/types/trainer";
import {
  birthDateSchema,
  phoneNumberSchema,
  FormValidationError,
  personNameSchema,
  specializationSchema,
  validateForm,
} from "@/lib/validation";

const trainerProfileSchema = Joi.object({
  full_name: personNameSchema.required(),
  phone: phoneNumberSchema.required(),
  specialization: specializationSchema.required(),
  experience_years: Joi.number().integer().min(0).max(80).required(),
  gender: Joi.string().trim().max(10).allow(null),
  date_of_birth: birthDateSchema,
  emergency_contact: phoneNumberSchema.allow(null),
}).required();

const fieldClassName =
  "mt-2 min-h-11 w-full rounded-lg border border-[#dfe6dc] bg-[#f3f4eb]/60 px-3.5 text-sm text-[#1a1c17] outline-none transition placeholder:text-[#73796b] focus:border-[#2A4F11] focus:bg-white focus:ring-2 focus:ring-[#b4f179]";

function formatDate(value: string | null) {
  if (!value) return "Not added";
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

function getInitials(name: string) {
  return name
    .trim()
    .split(/\s+/)
    .map((part) => part[0] ?? "")
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

function ProfileCard({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border border-[#dfe6dc] bg-white p-5 shadow-[0_1px_2px_rgba(26,28,23,.04)] sm:p-6">
      <header className="flex items-center gap-3 border-b border-[#dfe6dc]/70 pb-3.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#D5E9C2] text-[#416827]">
          {icon}
        </span>
        <h2 className="text-base font-semibold text-[#1a1c17]">{title}</h2>
      </header>
      {children}
    </section>
  );
}

function ReadOnlyField({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string | null;
  mono?: boolean;
}) {
  return (
    <div className="min-w-0 py-3.5">
      <dt className="text-[11px] font-semibold uppercase tracking-[.08em] text-[#73796b]">
        {label}
      </dt>
      <dd
        className={`mt-1 break-words text-sm text-[#1a1c17] ${
          mono ? "font-mono tabular-nums" : ""
        }`}
      >
        {value || "Not added"}
      </dd>
    </div>
  );
}

function trainerDraft(profile: TrainerSelfProfile): TrainerSelfUpdateInput {
  return {
    full_name: profile.full_name,
    phone: profile.phone,
    specialization: profile.specialization,
    experience_years: profile.experience_years,
    gender: profile.gender,
    date_of_birth: profile.date_of_birth,
    emergency_contact: profile.emergency_contact,
  };
}

export default function TrainerProfile() {
  const { data: profile, error, isLoading, mutate } = useSWR(
    "trainer-profile",
    getMyTrainerProfile,
  );
  const [draft, setDraft] = useState<TrainerSelfUpdateInput>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState(false);

  function updateField<K extends keyof TrainerSelfUpdateInput>(
    field: K,
    value: TrainerSelfUpdateInput[K],
  ) {
    setDraft((current) => ({ ...current, [field]: value }));
    setSaved(false);
    setSaveError("");
    const { error: fieldValidationError } = trainerProfileSchema
      .extract(field)
      .validate(value, { abortEarly: false });
    setErrors((current) => ({
      ...current,
      [field]: fieldValidationError?.details[0]?.message ?? "",
    }));
  }

  function startEditing() {
    if (!profile) return;
    setDraft(trainerDraft(profile));
    setErrors({});
    setSaveError("");
    setSaved(false);
    setIsEditing(true);
  }

  function cancelEditing() {
    if (profile) setDraft(trainerDraft(profile));
    setErrors({});
    setSaveError("");
    setIsEditing(false);
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});
    setSaveError("");

    let values: TrainerSelfUpdateInput;
    try {
      values = validateForm<TrainerSelfUpdateInput>(trainerProfileSchema, draft);
    } catch (validationError) {
      if (validationError instanceof FormValidationError) {
        setErrors(validationError.fieldErrors);
      } else {
        setSaveError(getApiErrorMessage(validationError));
      }
      return;
    }

    setIsSaving(true);
    try {
      const updatedProfile = await updateMyTrainerProfile(values);
      await mutate(updatedProfile, { revalidate: false });
      setDraft(trainerDraft(updatedProfile));
      setIsEditing(false);
      setSaved(true);
      window.dispatchEvent(
        new CustomEvent("gym:trainer-profile-updated", {
          detail: { fullName: updatedProfile.full_name },
        }),
      );
    } catch (updateError) {
      setSaveError(
        getApiErrorMessage(updateError, "Could not update your trainer profile."),
      );
    } finally {
      setIsSaving(false);
    }
  }

  function fieldError(name: string) {
    return errors[name] ? (
      <p id={`${name}-error`} className="mt-1.5 text-sm text-[#BA1A1A]">
        {errors[name]}
      </p>
    ) : null;
  }

  if (isLoading) {
    return (
      <p role="status" className="py-12 text-center text-sm text-[#43493d]">
        Loading your trainer profile…
      </p>
    );
  }

  if (error || !profile) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-[#BA1A1A]/20 bg-[#FFDAD6]/40 p-5 text-sm text-[#93000A]"
      >
        <p>{getApiErrorMessage(error, "Trainer profile could not be loaded.")}</p>
        <button
          type="button"
          onClick={() => void mutate()}
          className="mt-3 font-semibold underline underline-offset-4"
        >
          Try again
        </button>
      </div>
    );
  }

  const initials = getInitials(profile.full_name);

  return (
    <div className="mx-auto w-full max-w-5xl">
      <div className="mb-5 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-.04em] text-[#1a1c17] sm:text-[36px]">
            My profile
          </h1>
          <p className="mt-1.5 max-w-2xl text-base leading-6 text-[#43493d]">
            Manage your personal info, contact details, and coaching profile.
          </p>
        </div>
        {isEditing ? (
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <button
              type="button"
              onClick={cancelEditing}
              disabled={isSaving}
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-[#dfe6dc] px-4 text-sm font-semibold text-[#43493d] transition hover:bg-[#edf2e9] disabled:opacity-60 sm:flex-initial"
            >
              <X size={15} /> Cancel
            </button>
            <button
              type="submit"
              form="trainer-profile-form"
              disabled={isSaving}
              className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#b4f179] px-4 text-sm font-semibold text-[#10170c] transition hover:bg-[#c5f59a] disabled:cursor-wait disabled:opacity-60 sm:flex-initial"
            >
              <Save size={15} /> {isSaving ? "Saving…" : "Save changes"}
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={startEditing}
            className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#b4f179] px-4 text-sm font-semibold text-[#10170c] transition hover:bg-[#c5f59a] sm:w-auto"
          >
            <PencilLine size={15} /> Edit profile
          </button>
        )}
      </div>

      <section className="mb-6 flex flex-col gap-4 rounded-xl border border-[#dfe6dc] bg-white p-5 shadow-[0_1px_2px_rgba(26,28,23,.04)] sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex min-w-0 items-center gap-4">
          <div className="grid size-14 shrink-0 place-items-center rounded-full bg-[#D5E9C2] text-lg font-semibold text-[#416827]">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold text-[#1a1c17]">
              {profile.full_name}
            </p>
            <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-[#43493d]">
              <Mail size={14} className="shrink-0 text-[#416827]" />
              {profile.email || "No email address"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D5E9C2] px-3 py-1 text-xs font-semibold text-[#416827]">
            <span className="size-1.5 rounded-full bg-[#416827]" />
            {profile.is_active ? "Active trainer" : "Inactive trainer"}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3f4eb] px-3 py-1 text-xs text-[#43493d]">
            <ShieldCheck size={13} className="text-[#416827]" />
            Trainer since {formatDate(profile.joining_date)}
          </span>
        </div>
      </section>

      {saved && (
        <p
          role="status"
          className="mb-6 rounded-lg border border-[#dfe6dc] bg-[#D5E9C2] px-4 py-3 text-sm text-[#416827]"
        >
          Trainer profile updated successfully.
        </p>
      )}
      {saveError && (
        <p
          role="alert"
          className="mb-6 rounded-lg border border-[#BA1A1A]/30 bg-[#FFDAD6]/50 px-4 py-3 text-sm text-[#93000A]"
        >
          {saveError}
        </p>
      )}

      {isEditing ? (
        <form
          id="trainer-profile-form"
          onSubmit={saveProfile}
          noValidate
          className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12"
        >
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
            <ProfileCard
              title="Personal details"
              icon={<UserRound size={16} />}
            >
              <div className="mt-5 flex flex-col gap-4">
                <label className="block text-xs font-semibold text-[#43493d]">
                  Full name
                  <input
                    type="text"
                    required
                    maxLength={100}
                    autoComplete="name"
                    value={draft.full_name ?? ""}
                    onChange={(event) =>
                      updateField("full_name", event.target.value)
                    }
                    aria-invalid={Boolean(errors.full_name)}
                    aria-describedby={
                      errors.full_name ? "full_name-error" : undefined
                    }
                    className={fieldClassName}
                  />
                  {fieldError("full_name")}
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-[#43493d]">
                    Date of birth
                    <input
                      type="date"
                      value={draft.date_of_birth ?? ""}
                      onChange={(event) =>
                        updateField(
                          "date_of_birth",
                          event.target.value || null,
                        )
                      }
                      aria-invalid={Boolean(errors.date_of_birth)}
                      aria-describedby={
                        errors.date_of_birth ? "date_of_birth-error" : undefined
                      }
                      className={fieldClassName}
                    />
                    {fieldError("date_of_birth")}
                  </label>
                  <label className="block text-xs font-semibold text-[#43493d]">
                    Gender
                    <div className="relative">
                      <select
                        value={draft.gender ?? ""}
                        onChange={(event) =>
                          updateField("gender", event.target.value || null)
                        }
                        aria-invalid={Boolean(errors.gender)}
                        aria-describedby={
                          errors.gender ? "gender-error" : undefined
                        }
                        className={`${fieldClassName} appearance-none pr-10`}
                      >
                        <option value="">Prefer not to say</option>
                        <option value="Female">Female</option>
                        <option value="Male">Male</option>
                        <option value="Non-binary">Non-binary</option>
                        <option value="Other">Other</option>
                      </select>
                      <ChevronDown
                        size={15}
                        className="pointer-events-none absolute right-3 top-[27px] text-[#73796b]"
                      />
                    </div>
                    {fieldError("gender")}
                  </label>
                </div>
              </div>
            </ProfileCard>

            <ProfileCard
              title="Coaching profile"
              icon={<Dumbbell size={16} />}
            >
              <div className="mt-5 flex flex-col gap-4">
                <label className="block text-xs font-semibold text-[#43493d]">
                  Specialization
                  <input
                    required
                    minLength={2}
                    maxLength={100}
                    value={draft.specialization ?? ""}
                    onChange={(event) =>
                      updateField("specialization", event.target.value)
                    }
                    aria-invalid={Boolean(errors.specialization)}
                    aria-describedby={
                      errors.specialization
                        ? "specialization-error"
                        : undefined
                    }
                    className={fieldClassName}
                  />
                  {fieldError("specialization")}
                </label>
                <label className="block text-xs font-semibold text-[#43493d]">
                  Years of experience
                  <input
                    type="number"
                    min={0}
                    max={80}
                    step={1}
                    value={
                      Number.isNaN(draft.experience_years)
                        ? ""
                        : draft.experience_years ?? 0
                    }
                    onChange={(event) =>
                      updateField(
                        "experience_years",
                        event.target.value === ""
                          ? Number.NaN
                          : Number(event.target.value),
                      )
                    }
                    aria-invalid={Boolean(errors.experience_years)}
                    aria-describedby={
                      errors.experience_years
                        ? "experience_years-error"
                        : undefined
                    }
                    className={fieldClassName}
                  />
                  {fieldError("experience_years")}
                </label>
              </div>
            </ProfileCard>
          </div>

          <div className="flex min-w-0 flex-col gap-6 lg:col-span-5">
            <ProfileCard title="Contact details" icon={<Mail size={16} />}>
              <div className="mt-5 flex flex-col gap-4">
                <div className="rounded-lg border border-[#dfe6dc]/60 bg-[#f3f4eb]/40 px-3.5 py-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[.08em] text-[#73796b]">
                    Email address (managed by account)
                  </p>
                  <p className="mt-0.5 break-words text-sm text-[#1a1c17]">
                    {profile.email || "Not added"}
                  </p>
                </div>
                <label className="block text-xs font-semibold text-[#43493d]">
                  Phone number
                  <input
                    required
                    type="tel"
                    autoComplete="tel"
                    value={draft.phone ?? ""}
                    onChange={(event) => updateField("phone", event.target.value)}
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? "phone-error" : undefined}
                    className={`${fieldClassName} font-mono tabular-nums`}
                  />
                  {fieldError("phone")}
                </label>
              </div>
            </ProfileCard>

            <ProfileCard
              title="Emergency contact"
              icon={<Phone size={16} />}
            >
              <div className="mt-5">
                <label className="block text-xs font-semibold text-[#43493d]">
                  Emergency contact phone
                  <input
                    type="tel"
                    autoComplete="tel"
                    value={draft.emergency_contact ?? ""}
                    onChange={(event) =>
                      updateField(
                        "emergency_contact",
                        event.target.value || null,
                      )
                    }
                    aria-invalid={Boolean(errors.emergency_contact)}
                    aria-describedby={
                      errors.emergency_contact
                        ? "emergency_contact-error"
                        : undefined
                    }
                    className={`${fieldClassName} font-mono tabular-nums`}
                  />
                  {fieldError("emergency_contact")}
                </label>
              </div>
            </ProfileCard>

            <ProfileCard
              title="Trainer details"
              icon={<CalendarDays size={16} />}
            >
              <dl className="mt-3.5 divide-y divide-[#dfe6dc]/60">
                <ReadOnlyField
                  label="Trainer since"
                  value={formatDate(profile.joining_date)}
                />
                <div className="py-3.5">
                  <dt className="text-[11px] font-semibold uppercase tracking-[.08em] text-[#73796b]">
                    Account status
                  </dt>
                  <dd className="mt-1.5 text-sm text-[#1a1c17]">
                    {profile.is_active ? "Active trainer" : "Inactive trainer"}
                  </dd>
                </div>
              </dl>
            </ProfileCard>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
            <ProfileCard
              title="Personal details"
              icon={<UserRound size={16} />}
            >
              <dl className="divide-y divide-[#dfe6dc]/60">
                <ReadOnlyField label="Full name" value={profile.full_name} />
                <div className="grid grid-cols-1 gap-3.5 pt-3.5 sm:grid-cols-2">
                  <ReadOnlyField
                    label="Date of birth"
                    value={formatDate(profile.date_of_birth)}
                  />
                  <ReadOnlyField label="Gender" value={profile.gender} />
                </div>
              </dl>
            </ProfileCard>

            <ProfileCard
              title="Coaching profile"
              icon={<Dumbbell size={16} />}
            >
              <dl className="divide-y divide-[#dfe6dc]/60">
                <ReadOnlyField
                  label="Specialization"
                  value={profile.specialization}
                />
                <ReadOnlyField
                  label="Years of experience"
                  value={`${profile.experience_years} years`}
                />
              </dl>
            </ProfileCard>
          </div>

          <div className="flex min-w-0 flex-col gap-6 lg:col-span-5">
            <ProfileCard title="Contact details" icon={<Mail size={16} />}>
              <dl className="divide-y divide-[#dfe6dc]/60">
                <ReadOnlyField label="Email address" value={profile.email} />
                <ReadOnlyField
                  label="Phone number"
                  value={profile.phone}
                  mono
                />
              </dl>
            </ProfileCard>

            <ProfileCard
              title="Emergency contact"
              icon={<Phone size={16} />}
            >
              <dl className="mt-3.5 flex flex-col">
                <ReadOnlyField
                  label="Emergency contact phone"
                  value={profile.emergency_contact}
                  mono
                />
              </dl>
            </ProfileCard>

            <ProfileCard
              title="Trainer details"
              icon={<CalendarDays size={16} />}
            >
              <dl className="divide-y divide-[#dfe6dc]/60">
                <ReadOnlyField
                  label="Trainer since"
                  value={formatDate(profile.joining_date)}
                />
                <div className="py-3.5">
                  <dt className="text-[11px] font-semibold uppercase tracking-[.08em] text-[#73796b]">
                    Account status
                  </dt>
                  <dd className="mt-1.5 text-sm text-[#1a1c17]">
                    {profile.is_active ? "Active trainer" : "Inactive trainer"}
                  </dd>
                </div>
              </dl>
            </ProfileCard>
          </div>
        </div>
      )}
    </div>
  );
}
