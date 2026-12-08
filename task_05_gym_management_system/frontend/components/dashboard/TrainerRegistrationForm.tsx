"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  UserPlus,
} from "lucide-react";
import { getApiErrorMessage } from "@/api/errors";
import { createTrainer } from "@/api/trainers";
import { FormValidationError } from "@/lib/validation";

const inputClassName =
  "min-h-11 w-full rounded-lg border border-[#dfe6dc] bg-[#f3f4eb]/60 px-3.5 text-sm text-[#1a1c17] outline-none transition placeholder:text-[#73796b] hover:border-[#c3c9b9] focus:border-[#2A4F11] focus:bg-white focus:ring-2 focus:ring-[#b4f179]";

export default function TrainerRegistrationForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [messageIsError, setMessageIsError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrors({});
    setMessage("");
    setMessageIsError(false);
    const form = new FormData(event.currentTarget);
    const formElement = event.currentTarget;
    setBusy(true);
    try {
      await createTrainer({
        full_name: String(form.get("full_name") || "").trim(),
        phone: String(form.get("phone") || "").trim(),
        email: String(form.get("email") || "").trim(),
        password: String(form.get("password") || ""),
        specialization: String(form.get("specialization") || "").trim(),
        experience_years: Number(form.get("experience_years") || 0),
      });
      formElement.reset();
      setMessage("Trainer profile created successfully.");
    } catch (error) {
      if (error instanceof FormValidationError) {
        setErrors(error.fieldErrors);
      } else {
        setMessageIsError(true);
        setMessage(getApiErrorMessage(error, "Could not create this trainer."));
      }
    } finally {
      setBusy(false);
    }
  }

  function fieldError(name: string) {
    return errors[name] ? (
      <p id={`${name}-error`} className="mt-1.5 text-sm text-[#BA1A1A]">
        {errors[name]}
      </p>
    ) : null;
  }

  return (
    <section className="mx-auto w-full max-w-3xl">
      <Link
        href="/admin/trainers"
        className="mb-4 inline-flex min-h-9 items-center gap-1.5 rounded-lg text-sm font-medium text-[#43493d] transition hover:text-[#1a1c17]"
      >
        <ArrowLeft aria-hidden="true" size={15} />
        Back to trainers
      </Link>
      <div className="mb-5 flex flex-col gap-1">
        <h1 className="text-[28px] font-semibold tracking-[-.04em] text-[#1a1c17] sm:text-[36px]">
          Add a trainer
        </h1>
        <p className="max-w-xl text-base leading-6 text-[#43493d]">
          Add the essentials now. You can update their coaching details later.
        </p>
      </div>
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-xl border border-[#dfe6dc] bg-white shadow-[0_1px_2px_rgba(26,28,23,.04)]"
      >
        <div className="flex items-center gap-3 border-b border-[#dfe6dc] px-4 py-4 sm:px-7 sm:py-5">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-[#d5e9c2] text-[#416827] sm:size-10">
            <UserPlus aria-hidden="true" size={18} />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-semibold text-[#1a1c17]">Trainer information</h2>
            <p className="mt-0.5 text-sm text-[#43493d]">
              Required fields are marked <span className="text-[#416827]">*</span>.
            </p>
          </div>
        </div>
        <div className="px-4 py-5 sm:px-7 sm:py-6">
          <p className="mb-4 text-[11px] font-semibold uppercase tracking-[.08em] text-[#73796b]">
            Account &amp; contact
          </p>
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
          <div>
            <label
              htmlFor="trainer-full-name"
              className="mb-1.5 block text-xs font-semibold text-[#1a1c17]"
            >
              Full name <span className="text-[#416827]">*</span>
            </label>
            <input
              id="trainer-full-name"
              name="full_name"
              type="text"
              autoComplete="name"
              placeholder="e.g. Alex Thompson"
              required
              minLength={2}
              maxLength={80}
              aria-invalid={Boolean(errors.full_name)}
              aria-describedby={
                errors.full_name ? "full_name-error" : undefined
              }
              className={inputClassName}
            />
            {fieldError("full_name")}
          </div>
          <div>
            <label
              htmlFor="trainer-phone"
              className="mb-1.5 block text-xs font-semibold text-[#1a1c17]"
            >
              Phone number <span className="text-[#416827]">*</span>
            </label>
            <input
              id="trainer-phone"
              name="phone"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              placeholder="(555) 000-0000"
              required
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "phone-error" : undefined}
              maxLength={20}
              className={inputClassName}
            />
            {fieldError("phone")}
          </div>
          <div>
            <label
              htmlFor="trainer-email"
              className="mb-1.5 block text-xs font-semibold text-[#1a1c17]"
            >
              Email address <span className="text-[#416827]">*</span>
            </label>
            <input
              id="trainer-email"
              name="email"
              type="email"
              autoComplete="email"
              placeholder="trainer@example.com"
              required
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "email-error" : undefined}
              className={inputClassName}
            />
            {fieldError("email")}
          </div>
          <div>
            <label
              htmlFor="trainer-password"
              className="mb-1.5 block text-xs font-semibold text-[#1a1c17]"
            >
              Initial password <span className="text-[#416827]">*</span>
            </label>
            <div className="relative">
              <input
                id="trainer-password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="At least 8 characters"
                required
                minLength={8}
                maxLength={128}
                aria-invalid={Boolean(errors.password)}
                aria-describedby={errors.password ? "password-error" : undefined}
                className={`${inputClassName} pr-11`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-1.5 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-md text-[#43493d] transition hover:bg-[#edf2e9] hover:text-[#1a1c17]"
              >
                {showPassword ? (
                  <EyeOff aria-hidden="true" size={16} />
                ) : (
                  <Eye aria-hidden="true" size={16} />
                )}
              </button>
            </div>
            {fieldError("password")}
          </div>
          </div>
        </div>
        <div className="border-t border-[#dfe6dc]/70 px-4 py-5 sm:px-7 sm:py-6">
          <p className="mb-4 text-[11px] font-semibold uppercase tracking-[.08em] text-[#73796b]">
            Coaching profile
          </p>
          <div className="grid gap-4 sm:grid-cols-2 sm:gap-5">
          <div>
            <label
              htmlFor="trainer-specialization"
              className="mb-1.5 block text-xs font-semibold text-[#1a1c17]"
            >
              Specialization <span className="text-[#416827]">*</span>
            </label>
            <input
              id="trainer-specialization"
              name="specialization"
              placeholder="e.g. Strength training"
              required
              minLength={2}
              maxLength={100}
              aria-invalid={Boolean(errors.specialization)}
              aria-describedby={
                errors.specialization ? "specialization-error" : undefined
              }
              className={inputClassName}
            />
            {fieldError("specialization")}
          </div>
          <div>
            <label
              htmlFor="trainer-experience"
              className="mb-1.5 block text-xs font-semibold text-[#1a1c17]"
            >
              Years of experience
            </label>
            <div className="relative">
              <input
                id="trainer-experience"
                name="experience_years"
                type="number"
                min={0}
                max={80}
                step={1}
                defaultValue={0}
                inputMode="numeric"
                aria-invalid={Boolean(errors.experience_years)}
                aria-describedby={
                  errors.experience_years ? "experience_years-error" : undefined
                }
                className={`${inputClassName} pr-12 tabular-nums`}
              />
              <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#73796b]">
                yrs
              </span>
            </div>
            {fieldError("experience_years")}
          </div>
          </div>
        </div>
        {message && (
          <div className="px-4 pb-3 sm:px-7">
            <p
              role={messageIsError ? "alert" : "status"}
              className={`flex items-center gap-2.5 rounded-lg border px-4 py-3 text-sm leading-5 ${
                messageIsError
                  ? "border-[#BA1A1A]/30 bg-[#FFDAD6]/50 text-[#93000A]"
                  : "border-[#dfe6dc] bg-[#D5E9C2] text-[#416827]"
              }`}
            >
              {!messageIsError && (
                <CheckCircle2 aria-hidden="true" size={17} className="shrink-0" />
              )}
              {message}
            </p>
          </div>
        )}
        <div className="flex flex-col-reverse gap-3 rounded-b-xl border-t border-[#dfe6dc] bg-[#f3f4eb]/30 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-7">
          <p className="text-center text-sm text-[#43493d] sm:text-left">
            Trainer access is managed by your gym.
          </p>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:gap-2.5">
            <Link
              href="/admin/trainers"
              className="inline-flex min-h-10 items-center justify-center rounded-lg px-3.5 text-sm font-semibold text-[#43493d] transition hover:bg-[#edf2e9] hover:text-[#1a1c17]"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={busy}
              className="group inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-[#b4f179] px-5 text-sm font-semibold text-[#10170c] transition hover:bg-[#c5f59a] disabled:cursor-wait disabled:opacity-65 sm:w-auto"
            >
              {busy ? "Creating profile…" : "Create trainer profile"}
              <ArrowRight
                aria-hidden="true"
                size={16}
                className="transition-transform group-hover:translate-x-0.5"
              />
            </button>
          </div>
        </div>
      </form>
    </section>
  );
}
