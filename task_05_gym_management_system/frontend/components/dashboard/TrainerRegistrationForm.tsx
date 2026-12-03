"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, CheckCircle2, UserPlus } from "lucide-react";
import { getApiErrorMessage } from "@/lib/api-errors";
import { createTrainer } from "@/lib/trainers-api";
import { FormValidationError } from "@/lib/validation";

const inputClassName =
  "h-12 w-full rounded-xl border border-white/10 bg-white/[.045] px-4 text-sm text-white outline-none transition placeholder:text-white/30 hover:border-white/20 focus:border-[#b4f179] focus:bg-white/[.07] focus:ring-4 focus:ring-[#b4f179]/10";

export default function TrainerRegistrationForm() {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [messageIsError, setMessageIsError] = useState(false);
  const [busy, setBusy] = useState(false);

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
      <p id={`${name}-error`} className="mt-2 text-sm text-rose-300">
        {errors[name]}
      </p>
    ) : null;
  }

  return (
    <section className="mx-auto max-w-3xl">
      <Link
        href="/admin/trainers"
        className="mb-7 inline-flex items-center gap-2 text-sm font-medium text-white/50 transition hover:text-white"
      >
        <ArrowLeft size={15} /> Back to trainers
      </Link>
      <div className="mb-7">
        <p className="mb-2 text-xs font-semibold uppercase tracking-[.14em] text-[#b4f179]">
          Gym admin
        </p>
        <h1 className="text-3xl font-semibold tracking-[-.055em] sm:text-4xl">
          Add a trainer
        </h1>
        <p className="mt-2 max-w-xl text-sm leading-6 text-white/50">
          Add the essentials now. You can update their coaching details later.
        </p>
      </div>
      <form
        onSubmit={handleSubmit}
        noValidate
        className="rounded-2xl border border-white/[.08] bg-[#101512] p-5 sm:p-7"
      >
        <div className="mb-6 flex items-center gap-3 border-b border-white/[.07] pb-5">
          <span className="grid size-10 place-items-center rounded-xl bg-[#b4f179]/10 text-[#b4f179]">
            <UserPlus size={18} />
          </span>
          <div>
            <h2 className="text-sm font-semibold">Trainer information</h2>
            <p className="mt-1 text-xs text-white/40">
              Fields marked required are needed to create the profile.
            </p>
          </div>
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label
              htmlFor="trainer-full-name"
              className="mb-2 block text-sm font-medium text-white/75"
            >
              Full name <span className="text-[#b4f179]">*</span>
            </label>
            <input
              id="trainer-full-name"
              name="full_name"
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
              className="mb-2 block text-sm font-medium text-white/75"
            >
              Phone number <span className="text-[#b4f179]">*</span>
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
              className={inputClassName}
            />
            {fieldError("phone")}
          </div>
          <div>
            <label
              htmlFor="trainer-email"
              className="mb-2 block text-sm font-medium text-white/75"
            >
              Email address <span className="text-[#b4f179]">*</span>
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
              className="mb-2 block text-sm font-medium text-white/75"
            >
              Initial password <span className="text-[#b4f179]">*</span>
            </label>
            <input
              id="trainer-password"
              name="password"
              type="password"
              autoComplete="new-password"
              placeholder="At least 8 characters"
              required
              minLength={8}
              maxLength={128}
              aria-invalid={Boolean(errors.password)}
              aria-describedby={errors.password ? "password-error" : undefined}
              className={inputClassName}
            />
            {fieldError("password")}
          </div>
          <div>
            <label
              htmlFor="trainer-specialization"
              className="mb-2 block text-sm font-medium text-white/75"
            >
              Specialization <span className="text-[#b4f179]">*</span>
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
              className="mb-2 block text-sm font-medium text-white/75"
            >
              Years of experience
            </label>
            <input
              id="trainer-experience"
              name="experience_years"
              type="number"
              min={0}
              step={1}
              defaultValue={0}
              inputMode="numeric"
              aria-invalid={Boolean(errors.experience_years)}
              aria-describedby={
                errors.experience_years ? "experience_years-error" : undefined
              }
              className={inputClassName}
            />
            {fieldError("experience_years")}
          </div>
        </div>
        {message && (
          <p
            role={messageIsError ? "alert" : "status"}
            className={`mt-5 flex items-start gap-2 rounded-xl border px-4 py-3 text-sm leading-5 ${messageIsError ? "border-rose-300/20 bg-rose-300/[.07] text-rose-100" : "border-[#b4f179]/15 bg-[#b4f179]/[.07] text-[#d7f5b7]"}`}
          >
            {!messageIsError && (
              <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
            )}
            {message}
          </p>
        )}
        <div className="mt-7 flex flex-col-reverse gap-3 border-t border-white/[.07] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-white/35">
            Trainer access is managed by your gym.
          </p>
          <button
            type="submit"
            disabled={busy}
            className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#b4f179] px-5 text-sm font-semibold text-[#10170c] transition hover:-translate-y-0.5 hover:bg-[#c5f59a] active:translate-y-0 disabled:cursor-wait disabled:opacity-65"
          >
            {busy ? "Creating profile…" : "Create trainer profile"}
            <ArrowRight
              size={16}
              className="transition-transform group-hover:translate-x-1"
            />
          </button>
        </div>
      </form>
    </section>
  );
}
