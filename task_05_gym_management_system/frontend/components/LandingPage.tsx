import Link from "next/link";
import {
  Activity,
  ArrowRight,
  ChevronRight,
  Dumbbell,
  UserRound,
  Users,
} from "lucide-react";

const steps = [
  {
    title: "Set up your people",
    copy: "Keep member and trainer records together in one gym workspace.",
    icon: UserRound,
  },
  {
    title: "Connect members and trainers",
    copy: "Make and review trainer assignments as your gym grows.",
    icon: Users,
  },
  {
    title: "Keep profiles current",
    copy: "Let members and trainers update their own profile details.",
    icon: Activity,
  },
];

export default function LandingPage() {
  return (
    <main
      className="min-h-screen overflow-hidden bg-[#f6f8f4] text-[#182318]"
    >
      <a
        href="#main-content"
        className="fixed left-4 top-4 z-50 -translate-y-[150%] rounded-lg bg-[#182318] px-4 py-3 text-sm font-semibold text-white transition-transform focus:translate-y-0"
      >
        Skip to content
      </a>
      <header className="mx-auto flex max-w-[1320px] items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 rounded-lg text-[21px] font-semibold tracking-[-.06em]"
          aria-label="Forme home"
        >
          <span className="grid size-9 place-items-center rounded-xl bg-[#b4f179] text-[#10170c]">
            <Activity size={19} aria-hidden="true" />
          </span>
          forme<span className="-ml-2 text-[#416827]">.</span>
        </Link>
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-8 text-sm text-[#52604d] md:flex"
        >
          <a
            href="#how-it-works"
            className="transition-colors hover:text-[#182318]"
          >
            How it works
          </a>
          <a
            href="#workspace-preview"
            className="transition-colors hover:text-[#182318]"
          >
            Workspace preview
          </a>
        </nav>
        <div className="flex items-center gap-2 sm:gap-4">
          <Link
            href="/login"
            className="inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-3 text-sm font-medium text-[#364332] transition-colors hover:text-[#182318] sm:px-4"
          >
            Sign in
          </Link>
          <Link
            href="/signup"
            className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-full bg-[#b4f179] px-4 text-sm font-semibold text-[#10170c] transition-colors hover:bg-[#c5f59a] sm:px-5"
          >
            Join as a member <ArrowRight size={15} aria-hidden="true" />
          </Link>
        </div>
      </header>

      <section
        id="main-content"
        tabIndex={-1}
        className="mx-auto grid max-w-[1320px] items-center gap-12 px-5 pb-16 pt-10 sm:px-8 sm:pb-24 sm:pt-14 lg:grid-cols-[.95fr_1.05fr] lg:gap-16 lg:px-12 lg:pb-28 lg:pt-16"
      >
        <div className="relative z-10 max-w-[590px]">
          <h1 className="text-balance text-[clamp(3.25rem,6.4vw,5.8rem)] font-semibold leading-[.94] tracking-[-.075em]">
            Keep your gym <span className="text-[#416827]">in rhythm.</span>
          </h1>
          <p className="mt-6 max-w-[470px] text-base leading-7 text-[#4f5d4a] sm:text-lg sm:leading-8">
            Manage member and trainer profiles, assignments, and account details
            in one calm workspace.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link
              href="/login"
              className="group inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#b4f179] px-5 text-sm font-semibold text-[#10170c] shadow-[0_8px_30px_rgba(180,241,121,.12)] transition-colors hover:bg-[#c5f59a]"
            >
              Sign in to your workspace
              <ArrowRight
                size={16}
                aria-hidden="true"
                className="transition-transform group-hover:translate-x-1"
              />
            </Link>
            <Link
              href="/signup"
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-[#465441] transition-colors hover:text-[#182318]"
            >
              Create a member account
              <ChevronRight size={15} aria-hidden="true" />
            </Link>
          </div>
          <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#dfe6dc] pt-5 text-xs text-[#596653] sm:gap-x-7">
            <span className="inline-flex items-center gap-2">
              <UserRound size={14} className="text-[#416827]" aria-hidden="true" />
              Member profiles
            </span>
            <span className="inline-flex items-center gap-2">
              <Dumbbell size={14} className="text-[#416827]" aria-hidden="true" />
              Trainer assignments
            </span>
            <span className="inline-flex items-center gap-2">
              <Activity size={14} className="text-[#416827]" aria-hidden="true" />
              Profile updates
            </span>
          </div>
        </div>

        <section
          id="workspace-preview"
          aria-labelledby="workspace-preview-title"
          className="mx-auto w-full max-w-[620px] scroll-mt-10"
        >
          <div className="overflow-hidden rounded-[26px] border border-[#dfe6dc] bg-white p-2 shadow-[0_24px_70px_rgba(24,35,24,.12)] sm:rounded-[32px] sm:p-3">
            <div className="min-h-[290px] rounded-[20px] bg-[#edf2e9] p-4 sm:min-h-[430px] sm:rounded-[24px] sm:p-6">
              <div className="flex items-center justify-between gap-4 border-b border-[#dfe6dc] pb-4">
                <div>
                  <h2
                    id="workspace-preview-title"
                    className="text-xl font-semibold tracking-[-.04em] sm:text-2xl"
                  >
                    Gym overview
                  </h2>
                </div>
                <span className="rounded-full border border-[#dfe6dc] bg-white px-3 py-1.5 text-xs font-medium text-[#416827]">
                  Gym admin
                </span>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#dfe6dc] bg-white p-4 sm:p-5">
                  <span className="grid size-10 place-items-center rounded-xl bg-[#b4f179]/20 text-[#416827]">
                    <Users size={19} aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-semibold">Member directory</h3>
                  <p className="mt-1 text-sm leading-6 text-[#596653]">
                    Search profiles and manage trainer assignments.
                  </p>
                </div>
                <div className="rounded-2xl border border-[#dfe6dc] bg-white p-4 sm:p-5">
                  <span className="grid size-10 place-items-center rounded-xl bg-[#b4f179]/20 text-[#416827]">
                    <Dumbbell size={19} aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 font-semibold">Trainer directory</h3>
                  <p className="mt-1 text-sm leading-6 text-[#596653]">
                    Review coaching profiles and trainer details.
                  </p>
                </div>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dfe6dc] bg-white p-4 sm:px-5">
                <div>
                  <h3 className="font-semibold">Trainer assignments</h3>
                  <p className="mt-1 text-sm text-[#596653]">
                    Connect members with their coaching team.
                  </p>
                </div>
                <ArrowRight
                  size={18}
                  className="text-[#416827]"
                  aria-hidden="true"
                />
              </div>
            </div>
          </div>
          <p className="mt-3 text-center text-[11px] text-[#596653]">
            An illustrative preview of the tools available after sign-in.
          </p>
        </section>
      </section>

      <section
        id="how-it-works"
        className="scroll-mt-8 border-y border-[#dfe6dc] bg-[#eef2eb] px-5 py-16 sm:px-8 sm:py-20 lg:px-12"
      >
        <div className="mx-auto max-w-[1320px]">
          <div className="max-w-xl">
            <h2 className="text-balance text-3xl font-semibold leading-tight tracking-[-.055em] sm:text-4xl">
              A clearer way to care for your people.
            </h2>
            <p className="mt-3 text-sm leading-6 text-[#596653] sm:text-base">
              Keep everyday gym work connected, from profiles to coaching
              relationships.
            </p>
          </div>
          <ol className="mt-9 divide-y divide-[#dfe6dc] md:grid md:grid-cols-3 md:divide-x md:divide-y-0">
            {steps.map(({ title, copy, icon: Icon }, index) => (
              <li
                key={title}
                className="flex gap-4 py-5 first:pt-0 last:pb-0 md:px-5 md:py-0 md:first:pl-0 md:last:pr-0"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white text-[#416827]">
                  <Icon size={18} aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-medium text-[#596653]">
                    Step {index + 1}
                  </p>
                  <h3 className="mt-1 text-lg font-semibold tracking-[-.03em]">
                    {title}
                  </h3>
                  <p className="mt-2 max-w-sm text-sm leading-6 text-[#596653]">
                    {copy}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto flex max-w-[1320px] flex-col gap-6 px-5 py-14 sm:px-8 sm:py-16 md:flex-row md:items-center md:justify-between lg:px-12">
        <div>
          <h2 className="text-balance text-2xl font-semibold tracking-[-.045em] sm:text-3xl">
            A more connected gym starts here.
          </h2>
          <p className="mt-2 text-sm text-[#596653]">
            Sign in to manage your workspace or join as a member.
          </p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link
            href="/login"
            className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#b4f179] px-5 text-sm font-semibold text-[#10170c] transition-colors hover:bg-[#c5f59a]"
          >
            Sign in <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <Link
            href="/signup"
            className="inline-flex min-h-12 items-center rounded-xl border border-[#dfe6dc] px-5 text-sm font-semibold text-[#364332] transition-colors hover:bg-[#edf2e9]"
          >
            Join as a member
          </Link>
        </div>
      </section>

      <footer className="border-t border-[#dfe6dc] px-5 py-5 sm:px-8 lg:px-12">
        <div className="mx-auto flex max-w-[1320px] flex-col gap-3 text-xs text-[#596653] sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/"
            className="w-fit font-semibold tracking-[-.04em] text-[#3f4b3b]"
          >
            forme<span className="text-[#416827]">.</span>
          </Link>
          <p>
            © {new Date().getFullYear()} Forme. Your training, thoughtfully
            organized.
          </p>
          <Link
            href="/login"
            className="inline-flex min-h-11 w-fit items-center transition-colors hover:text-[#364332]"
          >
            Workspace sign in
          </Link>
        </div>
      </footer>
    </main>
  );
}
