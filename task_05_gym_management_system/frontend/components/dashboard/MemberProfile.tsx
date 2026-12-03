"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import useSWR from "swr";
import Joi from "joi";
import {
  Activity,
  CalendarDays,
  Check,
  Mail,
  MapPin,
  PencilLine,
  Phone,
  Save,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import { getApiErrorMessage } from "@/lib/api-errors";
import {
  getMyMemberProfile,
  updateMyMemberProfile,
  type Member,
  type MemberSelfUpdateInput,
} from "@/lib/members-api";
import { FormValidationError, validateForm } from "@/lib/validation";

const profileUpdateSchema = Joi.object({
  full_name: Joi.string().trim().min(1).max(100).required(),
  phone: Joi.string().trim().pattern(/^\+?[0-9\s().-]{7,20}$/).required(),
  gender: Joi.string().trim().max(10).allow(null),
  date_of_birth: Joi.string().isoDate().allow(null),
  address: Joi.string().trim().max(255).allow(null),
  emergency_contact: Joi.string()
    .trim()
    .pattern(/^\+?[0-9\s().-]{7,20}$/)
    .allow(null),
}).required();

const fieldClassName =
  "mt-2 min-h-11 w-full rounded-xl border border-white/10 bg-[#0b100d] px-3.5 text-sm text-white outline-none transition placeholder:text-white/25 focus:border-[#b4f179]/60 focus:ring-2 focus:ring-[#b4f179]/10";

function formatDate(value: string | null) {
  if (!value) return "Not added";
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value}T00:00:00Z`));
}

function DetailCard({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof UserRound;
  children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-white/[.08] bg-[#101512] p-5 sm:p-6">
      <div className="flex items-center gap-3 border-b border-white/[.06] pb-4">
        <span className="grid size-9 place-items-center rounded-xl bg-[#b4f179]/10 text-[#b4f179]">
          <Icon size={16} />
        </span>
        <h2 className="text-sm font-semibold">{title}</h2>
      </div>
      <div className="mt-4 flex flex-col gap-4">{children}</div>
    </section>
  );
}

function ReadOnlyField({
  label,
  value,
}: {
  label: string;
  value: string | null;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-white/40">{label}</dt>
      <dd className="mt-1 break-words text-sm text-white/85">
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

  function updateField(
    field: keyof MemberSelfUpdateInput,
    value: string | null,
  ) {
    setDraft((current) => ({ ...current, [field]: value }));
    setSaved(false);
    setSaveError("");
    setErrors((current) => ({ ...current, [field]: "" }));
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
    setIsEditing(false);
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});
    setSaveError("");

    let values: MemberSelfUpdateInput;
    try {
      values = validateForm<MemberSelfUpdateInput>(
        profileUpdateSchema,
        draft,
      );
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
      setSaveError(
        getApiErrorMessage(updateError, "Could not update your profile."),
      );
    } finally {
      setIsSaving(false);
    }
  }

  function fieldError(name: string) {
    return errors[name] ? (
      <p id={`${name}-error`} className="mt-2 text-sm text-rose-300">
        {errors[name]}
      </p>
    ) : null;
  }

  if (isLoading) {
    return (
      <p role="status" className="py-12 text-center text-sm text-white/50">
        Loading your member profile…
      </p>
    );
  }

  if (error || !profile) {
    return (
      <div
        role="alert"
        className="rounded-2xl border border-rose-300/15 bg-rose-300/[.05] p-5 text-sm text-rose-100"
      >
        <p>{getApiErrorMessage(error, "Member profile could not be loaded.")}</p>
        <button
          type="button"
          onClick={() => void mutate()}
          className="mt-3 font-medium text-[#c5f59a] underline underline-offset-4"
        >
          Try again
        </button>
      </div>
    );
  }

  const initials = profile.full_name
    .split(/\s+/)
    .map((part) => part[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div>
      <div className="mb-7 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[.14em] text-[#b4f179]">
            Your account
          </p>
          <h1 className="text-3xl font-semibold tracking-[-.055em] sm:text-4xl">
            My profile
          </h1>
          <p className="mt-2 max-w-2xl text-sm leading-6 text-white/50 sm:text-base">
            Keep your personal and contact details up to date.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {isEditing ? (
            <>
              <button
                type="button"
                onClick={cancelEditing}
                disabled={isSaving}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-white/10 px-4 text-sm font-medium text-white/70 transition hover:bg-white/[.05] hover:text-white disabled:opacity-50"
              >
                <X size={15} />
                Cancel
              </button>
              <button
                type="submit"
                form="member-profile-form"
                disabled={isSaving}
                className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#b4f179] px-4 text-sm font-semibold text-[#10170c] transition hover:bg-[#c5f59a] disabled:cursor-wait disabled:opacity-60"
              >
                <Save size={15} />
                {isSaving ? "Saving…" : "Save changes"}
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={startEditing}
              className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-[#b4f179] px-4 text-sm font-semibold text-[#10170c] transition hover:bg-[#c5f59a]"
            >
              <PencilLine size={15} />
              Edit profile
            </button>
          )}
        </div>
      </div>

      <section className="mb-5 flex flex-col gap-4 rounded-2xl border border-white/[.08] bg-gradient-to-br from-[#151d17] to-[#101512] p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex items-center gap-4">
          <div className="grid size-14 shrink-0 place-items-center rounded-2xl border border-[#b4f179]/20 bg-[#b4f179]/10 text-lg font-semibold text-[#c5f59a]">
            {initials}
          </div>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">{profile.full_name}</p>
            <p className="mt-1 truncate text-sm text-white/45">
              {profile.email || "No email address"}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#b4f179]/15 bg-[#b4f179]/[.08] px-3 py-1.5 text-xs font-medium text-[#c5f59a]">
            <Check size={13} />
            {profile.is_active ? "Active member" : "Inactive member"}
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[.08] px-3 py-1.5 text-xs text-white/55">
            <ShieldCheck size={13} />
            Member since {formatDate(profile.joined_at)}
          </span>
        </div>
      </section>

      {saved && (
        <p
          role="status"
          aria-live="polite"
          className="mb-4 rounded-xl border border-[#b4f179]/20 bg-[#b4f179]/[.07] px-4 py-3 text-sm text-[#c5f59a]"
        >
          Profile updated successfully.
        </p>
      )}
      {saveError && (
        <p
          role="alert"
          className="mb-4 rounded-xl border border-rose-300/20 bg-rose-300/[.07] px-4 py-3 text-sm text-rose-100"
        >
          {saveError}
        </p>
      )}

      {isEditing ? (
        <form
          id="member-profile-form"
          onSubmit={saveProfile}
          className="grid gap-4 md:grid-cols-2"
        >
          <DetailCard title="Personal details" icon={UserRound}>
            <label className="block text-xs text-white/55">
              Full name
              <input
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
              <label className="block text-xs text-white/55">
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
              <label className="block text-xs text-white/55">
                Gender
                <input
                  maxLength={10}
                  value={draft.gender ?? ""}
                  onChange={(event) =>
                    updateField("gender", event.target.value || null)
                  }
                  aria-invalid={Boolean(errors.gender)}
                  aria-describedby={errors.gender ? "gender-error" : undefined}
                  className={fieldClassName}
                />
                {fieldError("gender")}
              </label>
            </div>
          </DetailCard>
          <DetailCard title="Contact details" icon={Mail}>
            <ReadOnlyField label="Email address" value={profile.email} />
            <label className="block text-xs text-white/55">
              Phone number
              <input
                required
                type="tel"
                autoComplete="tel"
                value={draft.phone ?? ""}
                onChange={(event) => updateField("phone", event.target.value)}
                aria-invalid={Boolean(errors.phone)}
                aria-describedby={errors.phone ? "phone-error" : undefined}
                className={fieldClassName}
              />
              {fieldError("phone")}
            </label>
            <label className="block text-xs text-white/55">
              Home address
              <textarea
                rows={2}
                autoComplete="street-address"
                value={draft.address ?? ""}
                onChange={(event) =>
                  updateField("address", event.target.value || null)
                }
                aria-invalid={Boolean(errors.address)}
                aria-describedby={errors.address ? "address-error" : undefined}
                className={`${fieldClassName} resize-y py-3`}
              />
              {fieldError("address")}
            </label>
          </DetailCard>
          <DetailCard title="Emergency contact" icon={Phone}>
            <label className="block text-xs text-white/55">
              Emergency contact phone
              <input
                type="tel"
                autoComplete="tel"
                value={draft.emergency_contact ?? ""}
                onChange={(event) =>
                  updateField("emergency_contact", event.target.value || null)
                }
                aria-invalid={Boolean(errors.emergency_contact)}
                aria-describedby={
                  errors.emergency_contact
                    ? "emergency_contact-error"
                    : undefined
                }
                className={fieldClassName}
              />
              {fieldError("emergency_contact")}
            </label>
            <p className="text-xs leading-5 text-white/35">
              The gym will use this number only if it needs to reach someone on
              your behalf.
            </p>
          </DetailCard>
          <DetailCard title="Gym details" icon={Activity}>
            <ReadOnlyField
              label="Assigned trainer"
              value={profile.trainer?.full_name ?? null}
            />
            <p className="text-xs leading-5 text-white/35">
              For membership or trainer changes, please contact the gym team.
            </p>
          </DetailCard>
        </form>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          <DetailCard title="Personal details" icon={UserRound}>
            <ReadOnlyField label="Full name" value={profile.full_name} />
            <div className="grid gap-4 sm:grid-cols-2">
              <ReadOnlyField
                label="Date of birth"
                value={formatDate(profile.date_of_birth)}
              />
              <ReadOnlyField label="Gender" value={profile.gender} />
            </div>
          </DetailCard>
          <DetailCard title="Contact details" icon={Mail}>
            <ReadOnlyField label="Email address" value={profile.email} />
            <div className="grid gap-4 sm:grid-cols-2">
              <ReadOnlyField label="Phone number" value={profile.phone} />
              <ReadOnlyField label="Home address" value={profile.address} />
            </div>
          </DetailCard>
          <DetailCard title="Emergency contact" icon={Phone}>
            <ReadOnlyField
              label="Emergency contact phone"
              value={profile.emergency_contact}
            />
          </DetailCard>
          <DetailCard title="Gym details" icon={CalendarDays}>
            <ReadOnlyField
              label="Member since"
              value={formatDate(profile.joined_at)}
            />
            <div className="flex items-start gap-2 text-xs leading-5 text-white/40">
              <MapPin size={14} className="mt-0.5 shrink-0" />
              Assigned trainer: {profile.trainer?.full_name ?? "Not assigned"}
            </div>
          </DetailCard>
        </div>
      )}
    </div>
  );
}
