"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Activity, CalendarDays, Dumbbell, LayoutDashboard, LogOut, Menu, Users, X } from "lucide-react";
import {
  dashboardPathForRole,
  getCurrentUser,
  submitLogout,
} from "@/lib/auth-api";
import { clearAccessToken } from "@/lib/gym-api";

type DashboardRole = "admin" | "trainer" | "member";
interface DashboardLayoutProps { role: DashboardRole; children: ReactNode }

const labels: Record<DashboardRole, string> = { admin: "Gym admin", trainer: "Trainer", member: "Member" };
const navigation = {
  admin: [{ label: "Overview", href: "/admin", icon: LayoutDashboard }, { label: "Members", href: "/admin/members", icon: Users }, { label: "Trainers", href: "/admin/trainers", icon: Dumbbell }],
  trainer: [{ label: "Overview", href: "/trainer", icon: LayoutDashboard }, { label: "My members", href: "/trainer/members", icon: Users }, { label: "My classes", href: "/trainer/classes", icon: CalendarDays }],
  member: [{ label: "Overview", href: "/member", icon: LayoutDashboard }, { label: "My classes", href: "/member/classes", icon: CalendarDays }, { label: "My membership", href: "/member/membership", icon: Users }, { label: "My profile", href: "/member/profile", icon: Activity }],
};

export default function DashboardLayout({ role, children }: DashboardLayoutProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [logoutError, setLogoutError] = useState("");
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let active = true;
    const handleExpiredSession = () => router.replace("/login");

    window.addEventListener("gym:auth-expired", handleExpiredSession);
    getCurrentUser()
      .then((user) => {
        if (!active) return;
        if (user.role !== role) {
          router.replace(dashboardPathForRole(user.role));
          return;
        }
        setAuthorized(true);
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
    };
  }, [role, router]);

  const current = navigation[role].find((item) => item.href === pathname) ?? navigation[role][0];
  const currentLabel = pathname === "/admin/trainers/new" ? "Add trainer" : current.label;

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
        className="grid min-h-screen place-items-center bg-[#090d0b] text-sm text-white/55"
      >
        Checking your gym account…
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#090d0b] text-[#f6f8f4] lg:flex">
      <aside className={`fixed inset-y-0 left-0 z-40 flex w-[264px] flex-col border-r border-white/[.08] bg-[#0d120f] px-5 py-6 transition-transform duration-300 motion-reduce:transition-none lg:translate-x-0 ${menuOpen ? "translate-x-0" : "-translate-x-full"}`} aria-label={`${labels[role]} navigation`}>
        <div className="flex items-center justify-between">
          <Link className="inline-flex items-center gap-2.5 text-[21px] font-semibold tracking-[-.06em]" href={`/${role}`} aria-label="Forme dashboard home"><span className="grid size-9 place-items-center rounded-xl bg-[#b4f179] text-[#10170c]"><Activity size={19} /></span>forme<span className="-ml-2 text-[#b4f179]">.</span></Link>
          <button className="grid size-9 place-items-center rounded-lg text-white/55 transition hover:bg-white/[.06] hover:text-white lg:hidden" aria-label="Close navigation" onClick={() => setMenuOpen(false)}><X size={18} /></button>
        </div>

        <div className="mt-9 rounded-2xl border border-white/[.08] bg-white/[.035] p-4"><p className="text-[10px] font-semibold uppercase tracking-[.16em] text-white/35">Workspace</p><div className="mt-3 flex items-center gap-3"><span className="grid size-9 place-items-center rounded-xl bg-[#b4f179]/10 text-[#b4f179]"><Activity size={17} /></span><span><strong className="block text-sm font-medium">Your gym</strong><span className="mt-0.5 block text-xs text-white/45">{labels[role]} space</span></span></div></div>

        <p className="mb-2 mt-8 px-3 text-[10px] font-semibold uppercase tracking-[.16em] text-white/35">Your space</p>
        <nav className="flex flex-col gap-1">{navigation[role].map(({ label, href, icon: Icon }) => {
          const active = pathname === href;
          return <Link key={href} href={href} onClick={() => setMenuOpen(false)} aria-current={active ? "page" : undefined} className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${active ? "bg-[#b4f179]/10 text-[#c5f59a]" : "text-white/55 hover:bg-white/[.045] hover:text-white"}`}><Icon size={17} strokeWidth={1.8} /><span>{label}</span>{active && <span className="ml-auto size-1.5 rounded-full bg-[#b4f179]" />}</Link>;
        })}</nav>

        <div className="mt-auto rounded-2xl border border-[#b4f179]/15 bg-[#b4f179]/[.06] p-4"><p className="text-sm font-medium text-white/85">One step at a time.</p><p className="mt-1.5 text-xs leading-5 text-white/45">Your schedule and membership stay close at hand.</p></div>
        <Link href="/" className="mt-4 px-3 py-2 text-xs font-medium text-white/40 transition hover:text-white/75">Back to Forme home</Link>
      </aside>

      {menuOpen && <button className="fixed inset-0 z-30 bg-black/65 lg:hidden" aria-label="Close navigation overlay" onClick={() => setMenuOpen(false)} />}

      <div className="min-w-0 flex-1 lg:ml-[264px]">
        <header className="sticky top-0 z-20 flex h-[68px] items-center justify-between border-b border-white/[.08] bg-[#090d0b]/90 px-4 backdrop-blur-xl sm:px-7 lg:px-10">
          <div className="flex items-center gap-3"><button aria-label="Open navigation" aria-expanded={menuOpen} className="grid size-10 place-items-center rounded-xl text-white/55 transition hover:bg-white/[.06] hover:text-white lg:hidden" onClick={() => setMenuOpen(true)}><Menu size={20} /></button><span className="hidden text-xs text-white/35 sm:block">{labels[role]}</span><span className="hidden text-white/20 sm:block">/</span><span className="text-sm font-medium text-white/85">{currentLabel}</span></div>
          <div className="flex items-center gap-2 sm:gap-3"><span className="hidden rounded-full border border-white/[.08] bg-white/[.035] px-3 py-1.5 text-[11px] text-white/45 sm:inline">Sample workspace</span><span aria-label={`${labels[role]} profile`} className="grid size-9 place-items-center rounded-full border border-[#b4f179]/20 bg-[#b4f179]/10 text-xs font-semibold text-[#c5f59a]">{role === "admin" ? "GA" : role === "trainer" ? "TR" : "ME"}</span><button type="button" onClick={handleLogout} disabled={loggingOut} className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-white/[.1] px-3 text-sm font-medium text-white/65 transition hover:border-white/20 hover:bg-white/[.05] hover:text-white disabled:cursor-wait disabled:opacity-60" aria-label={loggingOut ? "Logging out" : "Log out"}><LogOut size={16} aria-hidden="true" /><span className="hidden sm:inline">{loggingOut ? "Logging out…" : "Log out"}</span></button></div>
        </header>
        {logoutError && <p role="alert" className="mx-4 mt-3 rounded-xl border border-rose-300/20 bg-rose-300/[.07] px-3 py-2 text-xs text-rose-100 sm:mx-7 lg:mx-10">{logoutError}</p>}
        <main id="main-content" className="mx-auto w-full max-w-[1440px] px-4 py-7 sm:px-7 sm:py-9 lg:px-10 lg:py-10">{children}</main>
      </div>
    </div>
  );
}
