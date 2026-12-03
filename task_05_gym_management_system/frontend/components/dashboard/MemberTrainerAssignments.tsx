"use client";

import { useState } from "react";
import useSWR from "swr";
import { Check, ChevronDown, Dumbbell, Search, UserRound, X } from "lucide-react";
import { getApiErrorMessage } from "@/lib/api-errors";
import {
  assignTrainer,
  getAllMembers,
  type Member,
} from "@/lib/members-api";
import { getAllTrainers, type Trainer } from "@/lib/trainers-api";

function getMessage(error: unknown) {
  return getApiErrorMessage(error, "Kuchh galat ho gaya. Dobara try karein.");
}

function PageHeading() {
  return (
    <div className="mb-7">
      <p className="mb-2 text-xs font-semibold uppercase tracking-[.14em] text-[#b4f179]">Member management</p>
      <h1 className="text-3xl font-semibold tracking-[-.055em] sm:text-4xl">Members</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-white/50 sm:text-base">Assign each member a trainer and keep their coaching relationship up to date.</p>
    </div>
  );
}

function TrainerSelect({
  member,
  trainers,
  selectedTrainerId,
  saving,
  loadingTrainers,
  onSelect,
  onAssign,
}: {
  member: Member;
  trainers: Trainer[];
  selectedTrainerId: string;
  saving: boolean;
  loadingTrainers: boolean;
  onSelect: (trainerId: string) => void;
  onAssign: () => void;
}) {
  return (
    <div className="flex gap-2">
      <label className="relative min-w-0 flex-1 md:flex-none">
        <span className="sr-only">Choose trainer for {member.full_name}</span>
        <select
          value={selectedTrainerId}
          onChange={(event) => onSelect(event.target.value)}
          disabled={saving || loadingTrainers || trainers.length === 0}
          className="min-h-10 w-full appearance-none rounded-xl border border-white/10 bg-[#151b17] py-2 pl-3 pr-8 text-xs text-white/75 outline-none focus-visible:border-[#b4f179]/60 focus-visible:ring-2 focus-visible:ring-[#b4f179]/20 md:w-40"
        >
          <option value="">Choose trainer</option>
          {trainers.map((trainer) => <option key={trainer.id} value={trainer.id}>{trainer.full_name}</option>)}
        </select>
        <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-white/40" size={14} />
      </label>
      <button
        type="button"
        onClick={onAssign}
        disabled={!selectedTrainerId || selectedTrainerId === member.trainer_id || saving || loadingTrainers}
        className="inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-xl bg-[#b4f179] px-3 text-xs font-semibold text-[#10170c] transition hover:bg-[#c5f59a] disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Check size={14} />{saving ? "Saving..." : "Assign"}
      </button>
    </div>
  );
}

const PAGE_SIZE = 10;

export default function MemberTrainerAssignments() {
  const { data: members = [], error, isLoading, mutate } = useSWR("/api/v1/members/", getAllMembers);
  const { data: allTrainers = [], error: trainersError, isLoading: isLoadingTrainers, mutate: reloadTrainers } = useSWR("/api/v1/trainers/", getAllTrainers);
  const trainers = allTrainers.filter((trainer) => trainer.is_active);
  const [selectedTrainers, setSelectedTrainers] = useState<Record<string, string>>({});
  const [savingMemberId, setSavingMemberId] = useState<string | null>(null);
  const [actionMessage, setActionMessage] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const searchText = searchTerm.trim().toLocaleLowerCase();
  const searchPhone = searchTerm.replace(/\D/g, "");
  const filteredMembers = members.filter((member) => {
    if (!searchText) return true;
    return member.full_name.toLocaleLowerCase().includes(searchText)
      || (member.email ?? "").toLocaleLowerCase().includes(searchText)
      || member.phone.toLocaleLowerCase().includes(searchText)
      || Boolean(searchPhone && member.phone.replace(/\D/g, "").includes(searchPhone));
  });
  const pageCount = Math.ceil(filteredMembers.length / PAGE_SIZE);
  const visiblePage = pageCount ? Math.min(currentPage, pageCount) : 1;
  const visibleMembers = filteredMembers.slice((visiblePage - 1) * PAGE_SIZE, visiblePage * PAGE_SIZE);
  const firstVisibleMember = filteredMembers.length ? (visiblePage - 1) * PAGE_SIZE + 1 : 0;
  const lastVisibleMember = Math.min(visiblePage * PAGE_SIZE, filteredMembers.length);
  const assignedCount = members.filter((member) => member.trainer_id).length;

  async function handleAssign(member: Member) {
    const trainerId = selectedTrainers[member.id] ?? member.trainer_id ?? "";
    if (!trainerId) return;

    setSavingMemberId(member.id);
    setActionMessage("");
    try {
      await assignTrainer(member.id, trainerId);
    } catch (saveError) {
      setActionMessage(getMessage(saveError));
      setSavingMemberId(null);
      return;
    }

    setActionMessage(`${member.full_name} ke trainer assignment save ho gaya.`);
    try {
      await mutate();
    } catch {
      setActionMessage(
        "Assignment saved, but the latest member list could not be refreshed.",
      );
    }
    setSavingMemberId(null);
  }

  return (
    <>
      <PageHeading />
      <section aria-label="Member assignment summary" className="mb-5 grid gap-3 sm:grid-cols-2">
        <article className="rounded-2xl border border-white/[.08] bg-[#101512] p-5">
          <p className="text-sm text-white/50">Members with a trainer</p>
          <p className="mt-3 text-3xl font-semibold tracking-[-.055em]">{isLoading ? "—" : assignedCount}<span className="ml-2 text-base font-normal text-white/35">/ {isLoading ? "—" : members.length}</span></p>
        </article>
        <article className="rounded-2xl border border-white/[.08] bg-[#101512] p-5">
          <p className="text-sm text-white/50">Available trainers</p>
          <p className="mt-3 flex items-center gap-2 text-3xl font-semibold tracking-[-.055em]"><Dumbbell className="text-[#b4f179]" size={22} />{isLoadingTrainers ? "—" : trainers.length}</p>
        </article>
      </section>

      {error && <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200/15 bg-amber-200/[.04] px-4 py-3 text-sm text-amber-100/80"><span>{getMessage(error)} API URL aur CORS settings check karein.</span><button type="button" onClick={() => mutate()} className="font-medium text-[#c5f59a] underline underline-offset-4">Retry</button></div>}
      {trainersError && <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200/15 bg-amber-200/[.04] px-4 py-3 text-sm text-amber-100/80"><span>{getMessage(trainersError)} Trainer list load nahi hui; API URL aur CORS settings check karein.</span><button type="button" onClick={() => reloadTrainers()} className="font-medium text-[#c5f59a] underline underline-offset-4">Retry</button></div>}
      {actionMessage && <p aria-live="polite" className="mb-5 text-sm text-white/65">{actionMessage}</p>}

      <section className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#101512]">
        <div className="flex flex-col gap-4 border-b border-white/[.06] bg-white/[.015] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div><h2 className="font-semibold">Trainer assignments</h2><p className="mt-1 text-xs text-white/40">Choose a trainer for each member</p></div>
          <div className="flex w-full flex-col gap-2 sm:w-auto sm:items-end">
            <div className="relative block w-full sm:w-80">
              <label htmlFor="member-search" className="sr-only">Search members by name, email, or phone</label>
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/35" size={16} />
              <input id="member-search" type="search" value={searchTerm} onChange={(event) => { setSearchTerm(event.target.value); setCurrentPage(1); }} placeholder="Search name, email, or phone" className="min-h-11 w-full rounded-xl border border-white/10 bg-[#0b100d] py-2 pl-10 pr-10 text-sm text-white/85 outline-none transition placeholder:text-white/35 focus-visible:border-[#b4f179]/60 focus-visible:ring-2 focus-visible:ring-[#b4f179]/15" />
              {searchTerm && <button type="button" onClick={() => { setSearchTerm(""); setCurrentPage(1); }} aria-label="Clear member search" className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-white/45 transition hover:bg-white/[.06] hover:text-white"><X size={15} /></button>}
            </div>
            <p role="status" aria-live="polite" className="text-xs text-white/40">{isLoading ? "Loading members..." : `${filteredMembers.length} of ${members.length} members`}</p>
          </div>
        </div>
        {isLoading && <p role="status" className="border-t border-white/[.06] px-5 py-8 text-center text-sm text-white/45">Members load ho rahe hain...</p>}
        {!isLoading && !error && members.length === 0 && <p className="px-5 py-10 text-center text-sm text-white/45">Abhi koi member nahi mila.</p>}
        {!isLoading && !error && members.length > 0 && filteredMembers.length === 0 && <div className="px-5 py-10 text-center"><p className="text-sm text-white/65">Koi member match nahi hua.</p><p className="mt-1 text-xs text-white/40">Naam, email ya phone check karein.</p></div>}
        {!isLoading && !error && filteredMembers.length > 0 && <>
          {isLoadingTrainers && <p role="status" className="border-t border-white/[.06] px-5 py-3 text-xs text-white/45">Trainer list load ho rahi hai...</p>}
          {!isLoadingTrainers && !trainersError && trainers.length === 0 && <p className="border-t border-white/[.06] px-5 py-3 text-xs text-amber-100/70">Abhi koi trainer nahi mila, isliye assignment possible nahi hai.</p>}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="border-y border-white/[.06] bg-white/[.025] text-xs text-white/45"><tr><th scope="col" className="px-5 py-3 font-medium sm:px-6">Member</th><th scope="col" className="px-5 py-3 font-medium sm:px-6">Joined</th><th scope="col" className="px-5 py-3 font-medium sm:px-6">Status</th><th scope="col" className="px-5 py-3 font-medium sm:px-6">Assigned trainer</th><th scope="col" className="px-5 py-3 font-medium sm:px-6"><span className="sr-only">Assignment action</span></th></tr></thead>
              <tbody className="divide-y divide-white/[.06]">{visibleMembers.map((member) => <tr key={member.id} className="transition-colors hover:bg-white/[.025]">
                <td className="px-5 py-4 sm:px-6"><p className="font-medium text-white/85">{member.full_name}</p><p className="mt-1 text-xs text-white/45">{member.email}</p><p className="mt-1 text-xs text-white/35">{member.phone}</p></td>
                <td className="px-5 py-4 text-white/55 sm:px-6">{member.joined_at}</td>
                <td className="px-5 py-4 sm:px-6"><span className="inline-flex items-center gap-2 text-white/65"><span className={`size-1.5 rounded-full ${member.is_active ? "bg-[#b4f179]" : "bg-amber-300"}`} />{member.is_active ? "Active" : "Inactive"}</span></td>
                <td className="px-5 py-4 sm:px-6">{member.trainer ? <span className="inline-flex items-center gap-2 text-white/75"><span className="grid size-7 place-items-center rounded-full bg-[#b4f179]/10 text-[#b4f179]"><UserRound size={14} /></span>{member.trainer.full_name}</span> : <span className="text-xs text-amber-200/80">Not assigned</span>}</td>
                <td className="px-5 py-4 sm:px-6"><TrainerSelect member={member} trainers={trainers} selectedTrainerId={selectedTrainers[member.id] ?? member.trainer_id ?? ""} saving={savingMemberId === member.id} loadingTrainers={isLoadingTrainers || Boolean(trainersError)} onSelect={(trainerId) => setSelectedTrainers((current) => ({ ...current, [member.id]: trainerId }))} onAssign={() => handleAssign(member)} /></td>
              </tr>)}</tbody>
            </table>
          </div>
          <ul className="divide-y divide-white/[.06] md:hidden">{visibleMembers.map((member) => <li key={`mobile-${member.id}`} className="px-5 py-4">
            <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="font-medium text-white/85">{member.full_name}</p><p className="mt-1 break-all text-xs text-white/45">{member.email}</p><p className="mt-1 text-xs text-white/35">{member.phone}</p></div><span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-white/60"><span className={`size-1.5 rounded-full ${member.is_active ? "bg-[#b4f179]" : "bg-amber-300"}`} />{member.is_active ? "Active" : "Inactive"}</span></div>
            <p className="mt-4 text-xs text-white/40">Current trainer</p><p className="mt-1 text-sm text-white/75">{member.trainer?.full_name || <span className="text-amber-200/80">Not assigned</span>}</p>
            <div className="mt-3"><TrainerSelect member={member} trainers={trainers} selectedTrainerId={selectedTrainers[member.id] ?? member.trainer_id ?? ""} saving={savingMemberId === member.id} loadingTrainers={isLoadingTrainers || Boolean(trainersError)} onSelect={(trainerId) => setSelectedTrainers((current) => ({ ...current, [member.id]: trainerId }))} onAssign={() => handleAssign(member)} /></div>
          </li>)}</ul>
        </>}
        {!isLoading && !error && filteredMembers.length > 0 && <div className="flex flex-col gap-3 border-t border-white/[.06] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-xs text-white/45">Showing {firstVisibleMember}–{lastVisibleMember} of {filteredMembers.length} members</p>
          <nav aria-label="Member pagination" className="flex items-center gap-2">
            <button type="button" onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} disabled={visiblePage <= 1} aria-label="Previous page" className="min-h-10 rounded-lg border border-white/10 px-3 text-xs font-medium text-white/70 transition hover:bg-white/[.05] disabled:cursor-not-allowed disabled:opacity-35">Previous</button>
            <span aria-live="polite" className="min-w-20 text-center text-xs text-white/50">Page {visiblePage} of {pageCount}</span>
            <button type="button" onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))} disabled={visiblePage >= pageCount} aria-label="Next page" className="min-h-10 rounded-lg border border-white/10 px-3 text-xs font-medium text-white/70 transition hover:bg-white/[.05] disabled:cursor-not-allowed disabled:opacity-35">Next</button>
          </nav>
        </div>}
      </section>
    </>
  );
}
