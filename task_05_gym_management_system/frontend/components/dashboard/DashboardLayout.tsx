"use client";

import {
  Activity,
  BadgeIndianRupee,
  ClipboardList,
  Dumbbell,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import DashboardNotifications from "@/components/dashboard/DashboardNotifications";
import { dashboardPathForRole, getCurrentUser, submitLogout } from "@/api/auth";
import { clearAccessToken } from "@/api/client";
import { getMyMemberProfile } from "@/api/members";
import { getMyTrainerProfile } from "@/api/trainers";

type DashboardRole = "admin" | "trainer" | "member";

interface DashboardLayoutProps {
  role: DashboardRole;
  children: ReactNode;
}

const labels: Record<DashboardRole, string> = {
  admin: "Gym admin",
  trainer: "Trainer",
  member: "Member",
};

function displayNameFromEmail(email: string) {
  const localPart = email.split("@")[0] ?? "User";
  return localPart
    .replace(/[._-]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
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

const navigation = {
  admin: [
    { label: "Overview", href: "/admin", icon: LayoutDashboard },
    { label: "Members", href: "/admin/members", icon: Users },
    { label: "Trainers", href: "/admin/trainers", icon: Dumbbell },
    {
      label: "Plans & subscriptions",
      href: "/admin/membership",
      icon: BadgeIndianRupee,
    },
    { label: "Member requests", href: "/admin/requests", icon: ClipboardList },
  ],
  trainer: [
    { label: "Overview", href: "/trainer", icon: LayoutDashboard },
    { label: "My members", href: "/trainer/members", icon: Users },
    { label: "Workout plans", href: "/trainer/workouts", icon: Dumbbell },
    // { label: "Member chat", href: "/trainer/chat", icon: MessageCircle },
    { label: "My profile", href: "/trainer/profile", icon: Activity },
  ],
  member: [
    { label: "Overview", href: "/member", icon: LayoutDashboard },
    { label: "My profile", href: "/member/profile", icon: Activity },
    { label: "My workout plan", href: "/member/workouts", icon: Dumbbell },
    // { label: "Chat with trainer", href: "/member/chat", icon: MessageCircle },
    {
      label: "Plans & subscription",
      href: "/member/membership",
      icon: BadgeIndianRupee,
    },
  ],
};

export default function DashboardLayout({
  role,
  children,
}: DashboardLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [authorized, setAuthorized] = useState(false);
  const [accountName, setAccountName] = useState("");
  const [accountEmail, setAccountEmail] = useState("");
  const navigationRef = useRef<HTMLElement>(null);
  const closeNavigationButtonRef = useRef<HTMLButtonElement>(null);
  const openNavigationButtonRef = useRef<HTMLButtonElement>(null);
  const menuWasOpen = useRef(false);

  useEffect(() => {
    if (menuOpen) {
      closeNavigationButtonRef.current?.focus();
    } else if (menuWasOpen.current) {
      openNavigationButtonRef.current?.focus();
    }
    menuWasOpen.current = menuOpen;
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  useEffect(() => {
    let active = true;
    const handleExpiredSession = () => router.replace("/login");
    const handleProfileUpdated = (event: Event) => {
      if (!(event instanceof CustomEvent)) return;
      const fullName = event.detail?.fullName;
      if (typeof fullName === "string" && fullName.trim()) {
        setAccountName(fullName);
      }
    };

    window.addEventListener("gym:auth-expired", handleExpiredSession);
    window.addEventListener(
      "gym:trainer-profile-updated",
      handleProfileUpdated,
    );
    getCurrentUser()
      .then((user) => {
        if (!active) return;
        if (user.role !== role) {
          router.replace(dashboardPathForRole(user.role));
          return;
        }
        setAccountEmail(user.email);
        setAccountName(displayNameFromEmail(user.email));
        setAuthorized(true);
        if (role === "member") {
          void getMyMemberProfile()
            .then((profile) => {
              if (active) setAccountName(profile.full_name);
            })
            .catch(() => undefined);
        } else if (role === "trainer") {
          void getMyTrainerProfile()
            .then((profile) => {
              if (active) setAccountName(profile.full_name);
            })
            .catch(() => undefined);
        }
      })
      .catch(() => {
        if (active) {
          clearAccessToken();
          router.replace("/login");
        }
      });

    return () => {
      active = false;
      window.removeEventListener("gym:auth-expired", handleExpiredSession);
      window.removeEventListener(
        "gym:trainer-profile-updated",
        handleProfileUpdated,
      );
    };
  }, [role, router]);

  const current =
    navigation[role].find((item) => item.href === pathname) ??
    navigation[role][0];
  const currentLabel =
    pathname === "/admin/trainers/new" ? "Add trainer" : current.label;

  function handleNavigationKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!menuOpen) return;
    if (event.key === "Escape") {
      event.preventDefault();
      setMenuOpen(false);
      return;
    }
    if (event.key !== "Tab") return;

    const focusable = navigationRef.current?.querySelectorAll<HTMLElement>(
      "a[href], button:not([disabled])",
    );
    if (!focusable?.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    setLogoutError("");
    try {
      await submitLogout();
    } catch {
      setLogoutError(
        "Your local session was cleared, but the server could not confirm logout.",
      );
    } finally {
      clearAccessToken();
      router.replace("/login");
    }
  }

  if (!authorized) {
    return (
      <main
        role="status"
        className="grid min-h-screen place-items-center bg-[#f6f8f4] text-sm text-[#52604d]"
      >
        Checking your gym account…
      </main>
    );
  }

  return (
    <DashboardNotifications>
      <div className="min-h-screen bg-[#f9faf1] text-[#1a1c17] lg:flex">
        <a
          href="#main-content"
          className="fixed left-4 top-4 z-[60] -translate-y-[150%] rounded-lg bg-[#182318] px-4 py-3 text-sm font-semibold text-white transition-transform focus:translate-y-0"
        >
          Skip to content
        </a>
        <aside
          id="dashboard-navigation"
          ref={navigationRef}
          role={menuOpen ? "dialog" : undefined}
          aria-modal={menuOpen ? true : undefined}
          onKeyDown={handleNavigationKeyDown}
          className={`fixed inset-y-0 left-0 z-40 w-[256px] flex-col overflow-y-auto border-r border-[#dfe6dc] bg-white px-5 py-6 transition-transform duration-300 motion-reduce:transition-none ${
            menuOpen
              ? "flex translate-x-0"
              : "hidden -translate-x-full lg:flex lg:translate-x-0"
          }`}
          aria-label={`${labels[role]} navigation`}
        >
          <div className="flex items-center justify-between">
            <Link
              className="inline-flex items-center gap-2.5 text-[21px] font-semibold tracking-[-.06em]"
              href={`/${role}`}
              aria-label="Forme dashboard home"
            >
              <span className="grid size-9 place-items-center rounded-xl bg-[#b4f179] text-[#10170c]">
                <Activity size={19} />
              </span>
              forme<span className="-ml-2 text-[#416827]">.</span>
            </Link>
            <button
              ref={closeNavigationButtonRef}
              type="button"
              className="grid size-11 place-items-center rounded-lg text-[#52604d] transition-colors hover:bg-[#edf2e9] hover:text-[#182318] lg:hidden"
              aria-label="Close navigation"
              onClick={() => setMenuOpen(false)}
            >
              <X size={18} />
            </button>
          </div>

          <div className="mt-7 rounded-xl border border-[#dfe6dc] bg-[#f3f4eb]/70 p-3">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-[#d5e9c2] text-[#416827]">
                <Activity size={16} />
              </span>
              <span className="min-w-0">
                <strong className="block truncate text-sm font-semibold">
                  Your gym
                </strong>
                <span className="mt-0.5 block truncate text-xs text-[#596653]">
                  {labels[role]} workspace
                </span>
              </span>
            </div>
          </div>

          <p className="mb-2 mt-7 px-3 text-[10px] font-semibold uppercase tracking-[.14em] text-[#73796b]">
            Management
          </p>
          <nav className="flex flex-col gap-1">
            {navigation[role].map(({ label, href, icon: Icon }) => {
              const isActive = pathname === href;
              return (
                <Link
                  key={href}
                  href={href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={isActive ? "page" : undefined}
                  className={`flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-semibold transition-colors ${
                    isActive
                      ? "bg-[#d5e9c2] text-[#416827]"
                      : "text-[#52604d] hover:bg-[#f3f4eb] hover:text-[#182318]"
                  }`}
                >
                  <Icon size={17} strokeWidth={1.8} />
                  <span>{label}</span>
                  {isActive && (
                    <span className="ml-auto size-1.5 rounded-full bg-[#b4f179]" />
                  )}
                </Link>
              );
            })}
          </nav>

          <div className="mt-auto" />
          <button
            type="button"
            onClick={handleLogout}
            disabled={loggingOut}
            className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg border border-[#dfe6dc] px-3 text-sm font-semibold text-[#52604d] transition-colors hover:bg-[#b4f179] hover:text-[#10170c] disabled:cursor-wait disabled:opacity-55"
            aria-label={loggingOut ? "Logging out" : "Log out"}
          >
            <LogOut size={17} aria-hidden="true" />
            {loggingOut ? "Logging out…" : "Log out"}
          </button>
        </aside>

        {menuOpen && (
          <button
            className="fixed inset-0 z-30 bg-black/65 lg:hidden"
            aria-label="Close navigation overlay"
            onClick={() => setMenuOpen(false)}
          />
        )}

        <div className="min-w-0 flex-1 lg:ml-[256px]">
          <header className="sticky top-0 z-20 flex h-14 items-center justify-between border-b border-[#dfe6dc] bg-[#f9faf1]/95 px-4 backdrop-blur-sm sm:px-7 lg:px-10">
            <div className="flex items-center gap-3">
              <button
                ref={openNavigationButtonRef}
                aria-label="Open navigation"
                aria-expanded={menuOpen}
                aria-controls="dashboard-navigation"
                className="grid size-11 place-items-center rounded-xl text-[#52604d] transition-colors hover:bg-[#edf2e9] hover:text-[#182318] lg:hidden"
                onClick={() => setMenuOpen(true)}
              >
                <Menu size={20} />
              </button>
              <span className="hidden text-xs text-[#596653] sm:block">
                {labels[role]}
              </span>
              <span className="hidden text-[#293726] sm:block">/</span>
              <span className="text-sm font-medium text-[#202d1e]">
                {currentLabel}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-2.5">
              <div
                role="group"
                aria-label={`Signed in as ${accountName || accountEmail}, ${labels[role]}`}
                className="inline-flex items-center gap-2 rounded-full border border-[#dfe6dc] bg-white py-1 pl-1.5 pr-2.5"
              >
                <span
                  aria-hidden="true"
                  className="grid size-7 place-items-center rounded-full bg-[#D5E9C2] text-[11px] font-semibold text-[#416827]"
                >
                  {getInitials(accountName || accountEmail || labels[role])}
                </span>
                <span className="hidden text-sm font-semibold text-[#1a1c17] sm:inline">
                  {accountName || accountEmail || "Account"}
                </span>
                <span
                  className="hidden text-[#73796b] sm:inline"
                  aria-hidden="true"
                >
                  ·
                </span>
                <span className="text-xs font-semibold text-[#416827]">
                  {labels[role]}
                </span>
              </div>
            </div>
          </header>
          {logoutError && (
            <p
              role="alert"
              className="mx-4 mt-3 rounded-xl border border-rose-300/20 bg-rose-300/[.07] px-3 py-2 text-xs text-rose-800 sm:mx-7 lg:mx-10"
            >
              {logoutError}
            </p>
          )}
          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto w-full max-w-[1440px] px-4 py-5 sm:px-6 sm:py-6 lg:px-7 lg:py-8"
          >
            {children}
          </main>
        </div>
      </div>
    </DashboardNotifications>
  );
}
