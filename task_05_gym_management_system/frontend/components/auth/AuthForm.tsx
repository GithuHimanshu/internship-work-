"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
} from "lucide-react";
import {
  dashboardPathForRole,
  getCurrentUser,
  submitLogin,
  submitSignup,
} from "@/api/auth";
import { getApiErrorMessage } from "@/api/errors";
import { saveAccessToken, clearAccessToken } from "@/api/client";
import { FormValidationError } from "@/lib/validation";

type Mode = "login" | "signup" | "forgot-password";

const inputClassName =
  "h-12 w-full rounded-xl border border-[#dfe6dc] bg-[#edf2e9] px-4 text-[15px] text-[#182318] outline-none transition duration-200 placeholder:text-[#596653] hover:border-[#dfe6dc] focus:border-[#b4f179] focus:bg-[#edf2e9] focus:ring-4 focus:ring-[#b4f179]/10";

export default function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const isSignup = mode === "signup";
  const isForgotPassword = mode === "forgot-password";
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [message, setMessage] = useState("");
  const [messageIsError, setMessageIsError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    const firstError = Object.keys(errors)[0];
    if (!firstError) return;
    const fieldId = firstError === "full_name" ? "name" : firstError;
    document.getElementById(fieldId)?.focus();
  }, [errors]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setMessageIsError(false);
    setErrors({});
    const form = new FormData(event.currentTarget);
    const values = {
      full_name: String(form.get("name") ?? "").trim(),
      phone: String(form.get("phone") ?? "").trim(),
      email: String(form.get("email") ?? "").trim(),
      password: String(form.get("password") ?? ""),
    };
    setBusy(true);
    let accountCreated = false;
    try {
      if (isSignup) {
        await submitSignup({
          full_name: values.full_name,
          phone: values.phone,
          email: values.email,
          password: values.password,
        });
        accountCreated = true;
      }

      const { access_token } = await submitLogin({
        email: values.email,
        password: values.password,
      });
      saveAccessToken(access_token);
      try {
        const user = await getCurrentUser();
        router.replace(dashboardPathForRole(user.role));
      } catch (error) {
        clearAccessToken();
        throw error;
      }
    } catch (error) {
      if (error instanceof FormValidationError) {
        setErrors(error.fieldErrors);
      } else {
        setMessageIsError(true);
        setMessage(
          accountCreated
            ? "Your account was created, but automatic sign-in failed. Please sign in with your new account."
            : getApiErrorMessage(error),
        );
      }
    } finally {
      setBusy(false);
    }
  }

  function fieldError(name: string) {
    return errors[name] ? (
      <p id={`${name}-error`} className="mt-2 text-sm text-rose-700">
        {errors[name]}
      </p>
    ) : null;
  }

  return (
    <main
      id="main-content"
      className="auth-shell relative flex min-h-screen flex-col overflow-hidden bg-[#f6f8f4] text-[#182318] selection:bg-[#b4f179]/30"
    >
      <a
        href="#auth-content"
        className="fixed left-4 top-4 z-50 -translate-y-[150%] rounded-lg bg-[#182318] px-4 py-3 text-sm font-semibold text-white transition-transform focus:translate-y-0"
      >
        Skip to account form
      </a>
      <div
        aria-hidden="true"
        className="auth-glow pointer-events-none absolute inset-0"
      />
      <header className="relative z-10 flex items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <Link
          href="/"
          className="group inline-flex items-center gap-2.5 rounded-lg text-lg font-semibold tracking-[-.06em] transition-opacity hover:opacity-80"
          aria-label="Forme home"
        >
          <span className="grid size-9 place-items-center rounded-xl bg-[#b4f179] text-[#10170c] shadow-[0_0_28px_rgba(180,241,121,.18)]">
            <Activity size={19} strokeWidth={2.4} />
          </span>
          forme<span className="-ml-2 text-[#416827]">.</span>
        </Link>
        <Link
          href="/"
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-[#dfe6dc] px-4 text-sm text-[#465441] transition-colors hover:border-[#dfe6dc] hover:text-[#182318]"
        >
          <ArrowLeft size={15} /> Home
        </Link>
      </header>

      <div className="relative z-10 grid flex-1 items-center gap-10 px-5 pb-12 pt-5 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(390px,480px)] lg:gap-16 lg:px-12 lg:pb-16 xl:mx-auto xl:w-full xl:max-w-[1440px] xl:px-20">
        <section className="hidden max-w-xl lg:block">
          <p className="max-w-lg text-balance text-6xl font-semibold leading-[.99] tracking-[-.065em] xl:text-7xl">
            Make room for your <span className="text-[#416827]">strongest</span>{" "}
            self.
          </p>
          <p className="mt-6 max-w-md text-base leading-7 text-[#52604d]">
            One calm place for gym profiles, trainer assignments, and account
            details.
          </p>
          <div className="mt-12 flex items-center gap-3 text-sm text-[#596653]">
            <span className="grid size-9 place-items-center rounded-full border border-[#dfe6dc] bg-[#edf2e9]">
              <LockKeyhole size={15} />
            </span>{" "}
            Your training, thoughtfully organized.
          </div>
        </section>

        <section
          id="auth-content"
          tabIndex={-1}
          aria-labelledby="auth-heading"
          className="auth-card mx-auto w-full max-w-[480px] rounded-[28px] border border-[#dfe6dc] bg-[#edf2e9] p-6 shadow-[0_28px_100px_rgba(0,0,0,.42)] backdrop-blur-xl sm:p-9"
        >
          <h1
            id="auth-heading"
            className="text-balance text-[34px] font-semibold leading-tight tracking-[-.055em] sm:text-[38px]"
          >
            {isForgotPassword
              ? "Password reset isn’t available online."
              : isSignup
                ? "Your next chapter."
                : "Good to see you."}
          </h1>
          <p className="mt-2 text-sm leading-6 text-[#596653]">
            {isForgotPassword
              ? "Contact your gym administrator to recover access to your account."
              : isSignup
                ? "Create your member profile and get moving."
                : "Sign in to pick up where you left off."}
          </p>

          {isForgotPassword ? (
            <div className="mt-7 flex items-start gap-3 rounded-xl border border-[#dfe6dc] bg-white p-4 text-sm leading-6 text-[#3f4b3b]">
              <LockKeyhole
                size={18}
                className="mt-1 shrink-0 text-[#416827]"
                aria-hidden="true"
              />
              <p>
                Online password recovery is not connected yet. Your gym
                administrator can help you reset your access.
              </p>
            </div>
          ) : (
            <form
              className="mt-7 flex flex-col gap-4"
              onSubmit={handleSubmit}
              noValidate
            >
              {isSignup && (
                <div>
                  <label
                    htmlFor="name"
                    className="mb-2 block text-[13px] font-medium text-[#364332]"
                  >
                    Full name
                  </label>
                  <input
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="Your first and last name"
                    required
                    minLength={1}
                    maxLength={100}
                    aria-invalid={Boolean(errors.full_name)}
                    aria-describedby={
                      errors.full_name ? "full_name-error" : undefined
                    }
                    className={inputClassName}
                  />
                  {fieldError("full_name")}
                </div>
              )}
              <div>
                <label
                  htmlFor="email"
                  className="mb-2 block text-[13px] font-medium text-[#364332]"
                >
                  Email address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  placeholder="you@example.com"
                  required
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  className={inputClassName}
                />
                {fieldError("email")}
              </div>
              {isSignup && (
                <div>
                  <label
                    htmlFor="phone"
                    className="mb-2 block text-[13px] font-medium text-[#364332]"
                  >
                    Phone number
                  </label>
                  <input
                    id="phone"
                    name="phone"
                    type="tel"
                    autoComplete="tel"
                    inputMode="tel"
                    placeholder="10-digit phone number"
                    required
                    aria-invalid={Boolean(errors.phone)}
                    aria-describedby={errors.phone ? "phone-error" : undefined}
                    className={inputClassName}
                  />
                  {fieldError("phone")}
                </div>
              )}
              <div>
                <label
                  htmlFor="password"
                  className="mb-2 block text-[13px] font-medium text-[#364332]"
                >
                  Password
                </label>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    autoComplete={
                      isSignup ? "new-password" : "current-password"
                    }
                    placeholder={
                      isSignup ? "At least 8 characters" : "Enter your password"
                    }
                    required
                    minLength={8}
                    maxLength={128}
                    aria-invalid={Boolean(errors.password)}
                    aria-describedby={
                      errors.password ? "password-error" : undefined
                    }
                    className={`${inputClassName} pr-12`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute inset-y-0 right-0 inline-flex w-12 items-center justify-center rounded-r-xl text-[#596653] transition hover:text-[#182318] focus-visible:text-[#182318]"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                    aria-pressed={showPassword}
                  >
                    {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                  </button>
                </div>
                {fieldError("password")}
              </div>
              {!isSignup && (
                <div className="-mt-1 text-right">
                  <Link
                    href="/forgot-password"
                    className="inline-flex min-h-11 items-center text-sm font-medium text-[#416827] underline-offset-4 transition-colors hover:text-[#182318] hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
              )}
              {message && (
                <p
                  role={messageIsError ? "alert" : "status"}
                  className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-sm leading-5 ${messageIsError ? "border-rose-300/20 bg-rose-300/[.07] text-rose-800" : "border-[#b4f179]/15 bg-[#b4f179]/[.07] text-[#416827]"}`}
                >
                  {!messageIsError && (
                    <CheckCircle2
                      size={17}
                      className="mt-0.5 shrink-0"
                      aria-hidden="true"
                    />
                  )}
                  {message}
                </p>
              )}
              <button
                type="submit"
                disabled={busy}
                className="group mt-2 inline-flex h-[52px] w-full items-center justify-center gap-2 rounded-xl bg-[#b4f179] px-5 font-semibold text-[#10170c] shadow-[0_8px_28px_rgba(180,241,121,.12)] transition duration-200 hover:-translate-y-0.5 hover:bg-[#c5f59a] hover:shadow-[0_12px_34px_rgba(180,241,121,.22)] active:translate-y-0 disabled:cursor-wait disabled:opacity-65"
              >
                {busy
                  ? "Please wait…"
                  : isSignup
                    ? "Create member account"
                    : "Sign in to your account"}
                <ArrowRight
                  size={17}
                  aria-hidden="true"
                  className="transition-transform group-hover:translate-x-1"
                />
              </button>
            </form>
          )}
          <p className="mt-6 text-center text-sm text-[#596653]">
            {isForgotPassword
              ? "Need to return to your account?"
              : isSignup
                ? "Already a member?"
                : "New to Forme?"}{" "}
            <Link
              href={isForgotPassword || isSignup ? "/login" : "/signup"}
              className="font-semibold text-[#416827] underline-offset-4 transition hover:text-[#182318] hover:underline"
            >
              {isForgotPassword || isSignup
                ? "Back to sign in"
                : "Create an account"}
            </Link>
          </p>
          <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-xs text-[#596653]">
            <LockKeyhole size={12} aria-hidden="true" /> Access is protected by
            your gym.
          </p>
        </section>
      </div>
      <footer className="relative z-10 flex flex-col items-center justify-between gap-2 border-t border-[#dfe6dc] px-5 py-4 text-[11px] text-[#596653] sm:flex-row sm:px-8 lg:px-12">
        <span>© {new Date().getFullYear()} Forme. Train well. Live well.</span>
        <span>Made for your next personal best.</span>
      </footer>
    </main>
  );
}
