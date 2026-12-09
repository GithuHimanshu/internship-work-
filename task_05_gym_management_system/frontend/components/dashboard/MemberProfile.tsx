"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import useSWR from "swr";
import Joi from "joi";
import {
  CalendarDays,
  Check,
  ChevronDown,
  Mail,
  PencilLine,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { getApiErrorMessage } from "@/api/errors";
import { getMyMemberProfile, updateMyMemberProfile } from "@/api/members";
import type { Member, MemberSelfUpdateInput } from "@/types/member";
import {
  birthDateSchema,
  FormValidationError,
  personNameSchema,
  validateForm,
} from "@/lib/validation";

const profileUpdateSchema = Joi.object({
  full_name: personNameSchema.required(),
  phone: Joi.string().trim().pattern(/^\+?[0-9\s().-]{7,20}$/).required(),
  gender: Joi.string().trim().max(10).allow(null),
  date_of_birth: birthDateSchema,
  address: Joi.string().trim().max(255).allow(null),
  emergency_contact: Joi.string()
    .trim()
    .pattern(/^\+?[0-9\s().-]{7,20}$/)
    .allow(null),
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

function profileDraft(profile: Member): MemberSelfUpdateInput {
  return {
    full_name: profile.full_name,
    phone: profile.phone,
    gender: profile.gender,
    date_of_birth: profile.date_of_birth,
    address: profile.address,
    emergency_contact: profile.emergency_contact,
  };
}

export default function MemberProfile() {
  const { data: profile, error, isLoading, mutate } = useSWR(
    "member-profile",
    getMyMemberProfile,
  );
  const [draft, setDraft] = useState<MemberSelfUpdateInput>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState(false);

  function updateField(field: keyof MemberSelfUpdateInput, value: string | null) {
    setDraft((current) => ({ ...current, [field]: value }));
    setSaved(false);
    setSaveError("");
    const { error: fieldValidationError } = profileUpdateSchema
      .extract(field)
      .validate(value, { abortEarly: false });
    setErrors((current) => ({
      ...current,
      [field]: fieldValidationError?.details[0]?.message ?? "",
    }));
  }

  function startEditing() {
    if (!profile) return;
    setDraft(profileDraft(profile));
    setErrors({});
    setSaveError("");
    setSaved(false);
    setIsEditing(true);
  }

  function cancelEditing() {
    if (profile) setDraft(profileDraft(profile));
    setErrors({});
    setSaveError("");
    setIsEditing(false);
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});
    setSaveError("");

    let values: MemberSelfUpdateInput;
    try {
      values = validateForm<MemberSelfUpdateInput>(profileUpdateSchema, draft);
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
      const updatedProfile = await updateMyMemberProfile(values);
      await mutate(updatedProfile, { revalidate: false });
      setDraft(profileDraft(updatedProfile));
      setIsEditing(false);
      setSaved(true);
    } catch (updateError) {
      setSaveError(getApiErrorMessage(updateError, "Could not update your profile."));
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
        Loading your member profile…
      </p>
    );
  }

  if (error || !profile) {
    return (
      <div role="alert" className="rounded-xl border border-[#BA1A1A]/20 bg-[#FFDAD6]/40 p-5 text-sm text-[#93000A]">
        <p>{getApiErrorMessage(error, "Member profile could not be loaded.")}</p>
        <button type="button" onClick={() => void mutate()} className="mt-3 font-semibold underline underline-offset-4">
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
            Manage your personal info, contact details, and emergency contact.
          </p>
        </div>
        {isEditing ? (
          <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
            <button type="button" onClick={cancelEditing} disabled={isSaving} className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg border border-[#dfe6dc] px-4 text-sm font-semibold text-[#43493d] transition hover:bg-[#edf2e9] sm:flex-initial">
              <X size={15} /> Cancel
            </button>
            <button type="submit" form="member-profile-form" disabled={isSaving} className="inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[#b4f179] px-4 text-sm font-semibold text-[#10170c] transition hover:bg-[#c5f59a] disabled:cursor-wait disabled:opacity-60 sm:flex-initial">
              <Save size={15} /> {isSaving ? "Saving…" : "Save changes"}
            </button>
          </div>
        ) : (
          <button type="button" onClick={startEditing} className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#b4f179] px-4 text-sm font-semibold text-[#10170c] transition hover:bg-[#c5f59a] sm:w-auto">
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
            <p className="truncate text-lg font-semibold text-[#1a1c17]">{profile.full_name}</p>
            <p className="mt-1 flex items-center gap-1.5 truncate text-sm text-[#43493d]">
              <Mail size={14} className="shrink-0 text-[#416827]" />
              {profile.email || "No email address"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D5E9C2] px-3 py-1 text-xs font-semibold text-[#416827]">
            <span className="size-1.5 rounded-full bg-[#416827]" />
            {profile.is_active ? "Active member" : "Inactive member"}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#f3f4eb] px-3 py-1 text-xs text-[#43493d]">
            <ShieldCheck size={13} className="text-[#416827]" />
            Member since {formatDate(profile.joined_at)}
          </span>
        </div>
      </section>

      {saved && (
        <p role="status" className="mb-6 rounded-lg border border-[#dfe6dc] bg-[#D5E9C2] px-4 py-3 text-sm text-[#416827]">
          Profile updated successfully.
        </p>
      )}
      {saveError && (
        <p role="alert" className="mb-6 rounded-lg border border-[#BA1A1A]/30 bg-[#FFDAD6]/50 px-4 py-3 text-sm text-[#93000A]">
          {saveError}
        </p>
      )}

      {isEditing ? (
        <form id="member-profile-form" onSubmit={saveProfile} noValidate className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
            <ProfileCard title="Personal details" icon={<UserRound size={16} />}>
              <div className="mt-5 flex flex-col gap-4">
                <label className="block text-xs font-semibold text-[#43493d]">
                  Full name
                  <input type="text" required maxLength={100} autoComplete="name" value={draft.full_name ?? ""} onChange={(event) => updateField("full_name", event.target.value)} aria-invalid={Boolean(errors.full_name)} aria-describedby={errors.full_name ? "full_name-error" : undefined} className={fieldClassName} />
                  {fieldError("full_name")}
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-xs font-semibold text-[#43493d]">
                    Date of birth
                    <input type="date" value={draft.date_of_birth ?? ""} onChange={(event) => updateField("date_of_birth", event.target.value || null)} aria-invalid={Boolean(errors.date_of_birth)} aria-describedby={errors.date_of_birth ? "date_of_birth-error" : undefined} className={fieldClassName} />
                    {fieldError("date_of_birth")}
                  </label>
                  <label className="block text-xs font-semibold text-[#43493d]">
                    Gender
                    <div className="relative">
                      <select value={draft.gender ?? ""} onChange={(event) => updateField("gender", event.target.value || null)} aria-invalid={Boolean(errors.gender)} aria-describedby={errors.gender ? "gender-error" : undefined} className={`${fieldClassName} appearance-none pr-10`}>
                        <option value="">Prefer not to say</option>
                        <option value="Female">Female</option>
                        <option value="Male">Male</option>
                        <option value="Non-binary">Non-binary</option>
                        <option value="Other">Other</option>
                      </select>
                      <ChevronDown size={15} className="pointer-events-none absolute right-3 top-[27px] text-[#73796b]" />
                    </div>
                    {fieldError("gender")}
                  </label>
                </div>
              </div>
            </ProfileCard>

            <ProfileCard title="Contact details" icon={<Mail size={16} />}>
              <div className="mt-5 flex flex-col gap-4">
                <div className="rounded-lg border border-[#dfe6dc]/60 bg-[#f3f4eb]/40 px-3.5 py-2.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[.08em] text-[#73796b]">Email address (managed by account)</p>
                  <p className="mt-0.5 break-words text-sm text-[#1a1c17]">{profile.email}</p>
                </div>
                <label className="block text-xs font-semibold text-[#43493d]">
                  Phone number
                  <input required type="tel" autoComplete="tel" value={draft.phone ?? ""} onChange={(event) => updateField("phone", event.target.value)} aria-invalid={Boolean(errors.phone)} aria-describedby={errors.phone ? "phone-error" : undefined} className={`${fieldClassName} font-mono tabular-nums`} />
                  {fieldError("phone")}
                </label>
                <label className="block text-xs font-semibold text-[#43493d]">
                  Home address
                  <textarea rows={2} maxLength={255} autoComplete="street-address" value={draft.address ?? ""} onChange={(event) => updateField("address", event.target.value || null)} aria-invalid={Boolean(errors.address)} aria-describedby={errors.address ? "address-error" : undefined} className={`${fieldClassName} resize-y py-3`} />
                  {fieldError("address")}
                </label>
              </div>
            </ProfileCard>
          </div>

          <div className="flex min-w-0 flex-col gap-6 lg:col-span-5">
            <ProfileCard title="Emergency contact" icon={<Phone size={16} />}>
              <div className="mt-5 flex flex-col gap-4">
                <label className="block text-xs font-semibold text-[#43493d]">
                  Emergency contact phone
                  <input type="tel" autoComplete="tel" value={draft.emergency_contact ?? ""} onChange={(event) => updateField("emergency_contact", event.target.value || null)} placeholder="+1 (555) 234-5678" aria-invalid={Boolean(errors.emergency_contact)} aria-describedby={errors.emergency_contact ? "emergency_contact-error" : undefined} className={`${fieldClassName} font-mono tabular-nums`} />
                  {fieldError("emergency_contact")}
                </label>
              </div>
            </ProfileCard>
            <ProfileCard title="Gym details" icon={<CalendarDays size={16} />}>
              <dl className="mt-4 flex flex-col gap-3.5">
                <div className="border-b border-[#dfe6dc]/60 pb-3.5">
                  <dt className="text-[11px] font-semibold uppercase tracking-[.08em] text-[#73796b]">Assigned trainer</dt>
                  <dd className="mt-1.5 flex items-center gap-2.5 text-sm text-[#1a1c17]">
                    {profile.trainer && <span className="grid size-7 place-items-center rounded-full bg-[#D5E9C2] text-[11px] font-semibold text-[#416827]">{getInitials(profile.trainer.full_name)}</span>}
                    {profile.trainer?.full_name ?? "Not assigned"}
                  </dd>
                </div>
                <p className="flex items-start gap-2 text-sm leading-5 text-[#43493d]">
                  <ShieldCheck size={14} className="mt-0.5 shrink-0 text-[#416827]" />
                  Request a plan from Plans & subscription. Contact the front desk to update your trainer.
                </p>
              </dl>
            </ProfileCard>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-7">
            <ProfileCard title="Personal details" icon={<UserRound size={16} />}>
              <dl className="divide-y divide-[#dfe6dc]/60">
                <ReadOnlyField label="Full name" value={profile.full_name} />
                <div className="grid grid-cols-1 gap-3.5 pt-3.5 sm:grid-cols-2">
                  <ReadOnlyField label="Date of birth" value={formatDate(profile.date_of_birth)} />
                  <ReadOnlyField label="Gender" value={profile.gender} />
                </div>
              </dl>
            </ProfileCard>
            <ProfileCard title="Contact details" icon={<Mail size={16} />}>
              <dl className="divide-y divide-[#dfe6dc]/60">
                <ReadOnlyField label="Email address" value={profile.email} />
                <ReadOnlyField label="Phone number" value={profile.phone} mono />
                <ReadOnlyField label="Home address" value={profile.address} />
              </dl>
            </ProfileCard>
          </div>
          <div className="flex min-w-0 flex-col gap-6 lg:col-span-5">
            <ProfileCard title="Emergency contact" icon={<Phone size={16} />}>
              <dl className="mt-3.5 flex flex-col gap-3">
                <ReadOnlyField label="Emergency contact phone" value={profile.emergency_contact} mono />
              </dl>
            </ProfileCard>
            <ProfileCard title="Gym details" icon={<CalendarDays size={16} />}>
              <dl className="divide-y divide-[#dfe6dc]/60">
                <ReadOnlyField label="Member since" value={formatDate(profile.joined_at)} />
                <div className="py-3.5">
                  <dt className="text-[11px] font-semibold uppercase tracking-[.08em] text-[#73796b]">Assigned trainer</dt>
                  <dd className="mt-1.5 flex items-center gap-2.5 text-sm text-[#1a1c17]">
                    {profile.trainer && <span className="grid size-7 place-items-center rounded-full bg-[#D5E9C2] text-[11px] font-semibold text-[#416827]">{getInitials(profile.trainer.full_name)}</span>}
                    {profile.trainer?.full_name ?? "Not assigned"}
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
