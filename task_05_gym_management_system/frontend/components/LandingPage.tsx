import Image from "next/image";
import Link from "next/link";
import { Activity, ArrowRight, CalendarDays, Check, ChevronRight, Clock3, Dumbbell, ShieldCheck, UserRound } from "lucide-react";

const steps = [
  { number: "01", title: "Create your profile", copy: "Add your member details once, then keep everything in one place.", icon: UserRound },
  { number: "02", title: "Find your next class", copy: "See what’s coming up and who’s leading your session.", icon: CalendarDays },
  { number: "03", title: "Keep your rhythm", copy: "Check your membership and stay close to your training plan.", icon: Activity },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#090d0b] text-[#f6f8f4]">
      <header className="mx-auto flex max-w-[1320px] items-center justify-between px-5 py-5 sm:px-8 lg:px-12">
        <Link href="/" className="inline-flex items-center gap-2.5 text-[21px] font-semibold tracking-[-.06em]" aria-label="Forme home">
          <span className="grid size-9 place-items-center rounded-xl bg-[#b4f179] text-[#10170c]"><Activity size={19} /></span>
          forme<span className="-ml-2 text-[#b4f179]">.</span>
        </Link>
        <nav aria-label="Main navigation" className="hidden items-center gap-8 text-sm text-white/55 md:flex">
          <a href="#member-flow" className="transition hover:text-white">How it works</a>
          <a href="#member-view" className="transition hover:text-white">Member view</a>
        </nav>
        <div className="flex items-center gap-2 sm:gap-4">
          <Link href="/login" className="rounded-full px-3 py-2.5 text-sm font-medium text-white/75 transition hover:text-white sm:px-4">Sign in</Link>
          <Link href="/signup" className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#b4f179] px-4 text-sm font-semibold text-[#10170c] transition hover:-translate-y-0.5 hover:bg-[#c5f59a] active:translate-y-0 sm:px-5">Join your gym <ArrowRight size={15} /></Link>
        </div>
      </header>

      <section className="relative mx-auto grid max-w-[1320px] items-center gap-12 px-5 pb-16 pt-10 sm:px-8 sm:pb-24 sm:pt-14 lg:grid-cols-[.95fr_1.05fr] lg:gap-16 lg:px-12 lg:pb-28 lg:pt-16">
        <div className="relative z-10 max-w-[590px]">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[.035] px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[.16em] text-[#b4f179]"><Dumbbell size={13} /> A clearer member experience</p>
          <h1 className="text-[clamp(3.25rem,6.4vw,5.8rem)] font-semibold leading-[.94] tracking-[-.075em]">Your gym life, <span className="text-[#b4f179]">in rhythm.</span></h1>
          <p className="mt-6 max-w-[470px] text-base leading-7 text-white/58 sm:text-lg sm:leading-8">Classes, membership, and the details you need—together, without the extra noise.</p>
          <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
            <Link href="/signup" className="group inline-flex min-h-12 items-center gap-2 rounded-xl bg-[#b4f179] px-5 text-sm font-semibold text-[#10170c] shadow-[0_8px_30px_rgba(180,241,121,.12)] transition hover:-translate-y-0.5 hover:bg-[#c5f59a] hover:shadow-[0_12px_34px_rgba(180,241,121,.2)] active:translate-y-0">Create your member account <ArrowRight size={16} className="transition-transform group-hover:translate-x-1" /></Link>
            <Link href="/login" className="inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-white/65 transition hover:text-white">Already a member? Sign in <ChevronRight size={15} /></Link>
          </div>
          <div className="mt-9 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/[.08] pt-5 text-xs text-white/45 sm:gap-x-7">
            <span className="inline-flex items-center gap-2"><Check size={14} className="text-[#b4f179]" /> Your classes</span>
            <span className="inline-flex items-center gap-2"><Check size={14} className="text-[#b4f179]" /> Your membership</span>
            <span className="inline-flex items-center gap-2"><Check size={14} className="text-[#b4f179]" /> Your details</span>
          </div>
        </div>

        <div id="member-view" className="relative mx-auto w-full max-w-[620px] scroll-mt-10">
          <div className="absolute -inset-10 rounded-full bg-[#b4f179]/[.07] blur-3xl" aria-hidden="true" />
          <div className="relative overflow-hidden rounded-[26px] border border-white/10 bg-[#111713] p-2 shadow-[0_32px_100px_rgba(0,0,0,.48)] sm:rounded-[32px] sm:p-3">
            <div className="relative min-h-[290px] overflow-hidden rounded-[20px] sm:min-h-[430px] sm:rounded-[24px]">
              <Image src="/forme-training.png" alt="A member training in a bright, thoughtfully designed gym" fill priority sizes="(min-width: 1024px) 52vw, 100vw" className="object-cover" />
              <div className="absolute inset-0 bg-gradient-to-t from-[#090d0b]/90 via-[#090d0b]/10 to-[#090d0b]/10" />
              <span className="absolute left-4 top-4 rounded-full border border-white/15 bg-[#090d0b]/60 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-[.14em] text-white/80 backdrop-blur sm:left-6 sm:top-6">Sample member view</span>
              <div className="absolute inset-x-4 bottom-4 grid gap-3 sm:inset-x-6 sm:bottom-6 sm:grid-cols-[1fr_190px] sm:items-end">
                <div className="rounded-2xl border border-white/10 bg-[#0b100d]/80 p-4 backdrop-blur-xl sm:p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div><p className="text-[10px] font-semibold uppercase tracking-[.15em] text-[#b4f179]">Next on your schedule</p><h2 className="mt-2 text-lg font-semibold tracking-[-.035em] sm:text-xl">Strength fundamentals</h2></div>
                    <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#b4f179]/10 text-[#b4f179]"><Dumbbell size={18} /></span>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-white/55"><span className="inline-flex items-center gap-1.5"><CalendarDays size={13} /> Today</span><span className="inline-flex items-center gap-1.5"><Clock3 size={13} /> 5:30 PM</span><span>with Alex</span></div>
                </div>
                <div className="hidden rounded-2xl border border-white/10 bg-[#0b100d]/80 p-4 backdrop-blur-xl sm:block">
                  <div className="flex items-center justify-between"><span className="text-xs text-white/55">Membership</span><ShieldCheck size={15} className="text-[#b4f179]" /></div>
                  <p className="mt-3 text-xl font-semibold">Active</p>
                  <p className="mt-1 text-xs text-white/45">Your gym, at a glance</p>
                </div>
              </div>
            </div>
          </div>
          <p className="mt-3 text-center text-[11px] text-white/35">Illustrative preview · sample information, not live member data</p>
        </div>
      </section>

      <section id="member-flow" className="scroll-mt-8 border-y border-white/[.07] bg-[#0e1310] px-5 py-16 sm:px-8 sm:py-20 lg:px-12">
        <div className="mx-auto max-w-[1320px]">
          <div className="max-w-xl"><p className="text-xs font-semibold uppercase tracking-[.16em] text-[#b4f179]">A simple flow</p><h2 className="mt-3 text-3xl font-semibold leading-tight tracking-[-.055em] sm:text-4xl">Everything you need. Nothing to figure out.</h2><p className="mt-3 text-sm leading-6 text-white/50 sm:text-base">Start with the essentials, then get straight to your training.</p></div>
          <div className="mt-9 grid gap-3 md:grid-cols-3 md:gap-4">
            {steps.map(({ number, title, copy, icon: Icon }) => <article key={number} className="group rounded-2xl border border-white/[.08] bg-[#111713] p-5 transition duration-200 hover:-translate-y-1 hover:border-[#b4f179]/25 sm:p-6"><div className="flex items-center justify-between"><span className="text-xs font-medium tracking-[.12em] text-white/35">{number}</span><span className="grid size-9 place-items-center rounded-xl bg-[#b4f179]/10 text-[#b4f179]"><Icon size={17} /></span></div><h3 className="mt-6 text-lg font-semibold tracking-[-.03em]">{title}</h3><p className="mt-2 max-w-sm text-sm leading-6 text-white/50">{copy}</p></article>)}
          </div>
        </div>
      </section>

      <section className="mx-auto flex max-w-[1320px] flex-col gap-6 px-5 py-14 sm:px-8 sm:py-16 md:flex-row md:items-center md:justify-between lg:px-12">
        <div><h2 className="text-2xl font-semibold tracking-[-.045em] sm:text-3xl">Ready for your next session?</h2><p className="mt-2 text-sm text-white/50">Create your member profile or sign in to your gym.</p></div>
        <Link href="/signup" className="inline-flex min-h-12 w-fit items-center gap-2 rounded-xl bg-[#b4f179] px-5 text-sm font-semibold text-[#10170c] transition hover:-translate-y-0.5 hover:bg-[#c5f59a]">Join your gym <ArrowRight size={16} /></Link>
      </section>

      <footer className="border-t border-white/[.07] px-5 py-5 sm:px-8 lg:px-12"><div className="mx-auto flex max-w-[1320px] flex-col gap-3 text-xs text-white/40 sm:flex-row sm:items-center sm:justify-between"><Link href="/" className="w-fit font-semibold tracking-[-.04em] text-white/70">forme<span className="text-[#b4f179]">.</span></Link><p>© {new Date().getFullYear()} Forme. Your training, thoughtfully organized.</p><Link href="/login" className="w-fit transition hover:text-white/75">Member sign in</Link></div></footer>
    </main>
  );
}
