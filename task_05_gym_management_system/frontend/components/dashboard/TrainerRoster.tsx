"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import useSWR from "swr";
import { getApiErrorMessage } from "@/api/errors";
import { getMyTrainerMembers } from "@/api/trainers";

const PAGE_SIZE = 10;

export default function TrainerRoster() {
  const { data: members, error, isLoading, mutate } = useSWR(
    "trainer-members",
    getMyTrainerMembers,
  );
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const normalizedSearch = searchTerm.trim().toLocaleLowerCase();
  const digitsOnly = searchTerm.replace(/\D/g, "");
  const filteredMembers = useMemo(
    () =>
      (members ?? []).filter((member) => {
        if (!normalizedSearch) return true;
        return (
          member.full_name.toLocaleLowerCase().includes(normalizedSearch) ||
          (member.email ?? "").toLocaleLowerCase().includes(normalizedSearch) ||
          member.phone.toLocaleLowerCase().includes(normalizedSearch) ||
          Boolean(
            digitsOnly &&
              member.phone.replace(/\D/g, "").includes(digitsOnly),
          )
        );
      }),
    [digitsOnly, members, normalizedSearch],
  );
  const pageCount = Math.ceil(filteredMembers.length / PAGE_SIZE);
  const visiblePage = pageCount ? Math.min(currentPage, pageCount) : 1;
  const visibleMembers = useMemo(
    () =>
      filteredMembers.slice(
        (visiblePage - 1) * PAGE_SIZE,
        visiblePage * PAGE_SIZE,
      ),
    [filteredMembers, visiblePage],
  );
  const firstVisibleMember = filteredMembers.length
    ? (visiblePage - 1) * PAGE_SIZE + 1
    : 0;
  const lastVisibleMember = Math.min(
    visiblePage * PAGE_SIZE,
    filteredMembers.length,
  );

  return (
    <section>
      <div className="mb-7">
        <h1 className="text-[28px] font-semibold tracking-[-.04em] sm:text-[36px]">
          My members
        </h1>
        <p className="mt-2 text-sm leading-6 text-[#596653]">
          Members currently assigned to your trainer account.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-300/15 bg-rose-300/[.05] px-4 py-3 text-sm text-rose-800"
        >
          <p>{getApiErrorMessage(error, "Your member roster could not be loaded.")}</p>
          <button
            type="button"
            onClick={() => void mutate()}
            className="mt-2 font-medium text-[#416827] underline underline-offset-4"
          >
            Try again
          </button>
        </div>
      )}

      <div className="overflow-hidden rounded-xl border border-[#dfe6dc] bg-white shadow-[0_1px_2px_rgba(26,28,23,.04)]">
        <div className="flex flex-col gap-3 border-b border-[#dfe6dc] px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <div>
            <h2 className="font-semibold">Assigned members</h2>
            <p className="mt-1 text-xs text-[#596653]">
              {isLoading
                ? "Loading your roster…"
                : `${filteredMembers.length} of ${members?.length ?? 0} members`}
            </p>
          </div>
          <div className="relative w-full sm:max-w-xs">
            <label htmlFor="trainer-member-search" className="sr-only">
              Search assigned members
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#596653]"
              size={16}
            />
            <input
              id="trainer-member-search"
              type="search"
              value={searchTerm}
              onChange={(event) => {
                setSearchTerm(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search name, email, or phone"
              className="min-h-11 w-full rounded-xl border border-[#dfe6dc] bg-[#f9fbf7] py-2 pl-10 pr-10 text-sm text-[#202d1e] outline-none transition placeholder:text-[#596653] focus-visible:border-[#b4f179]/60 focus-visible:ring-2 focus-visible:ring-[#b4f179]/15"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setCurrentPage(1);
                }}
                aria-label="Clear member search"
                className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-[#596653] transition hover:bg-[#edf2e9] hover:text-[#182318]"
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>
        {isLoading && (
          <p role="status" className="px-5 py-10 text-center text-sm text-[#596653]">
            Loading your members…
          </p>
        )}
        {!isLoading && !error && (members?.length ?? 0) === 0 && (
          <p className="px-5 py-10 text-center text-sm text-[#596653]">
            No members are assigned to you yet.
          </p>
        )}
        {!isLoading &&
          !error &&
          (members?.length ?? 0) > 0 &&
          filteredMembers.length === 0 && (
            <div className="px-5 py-10 text-center">
              <p className="text-sm text-[#465441]">
                No members matched your search.
              </p>
              <p className="mt-1 text-xs text-[#596653]">
                Try a name, email, or phone number.
              </p>
            </div>
          )}
        {!isLoading && visibleMembers.length > 0 && (
          <ul className="divide-y divide-[#e3e9df]">
            {visibleMembers.map((member) => (
              <li key={member.id} className="px-5 py-4 sm:px-6">
                <p className="font-medium text-[#202d1e]">{member.full_name}</p>
                <p className="mt-1 text-xs text-[#596653]">
                  {member.email ?? "No email"} · {member.phone}
                </p>
              </li>
            ))}
          </ul>
        )}
        {!isLoading && !error && filteredMembers.length > 0 && (
          <div className="flex flex-col gap-3 border-t border-[#dfe6dc] px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="text-xs text-[#596653]">
              Showing {firstVisibleMember}–{lastVisibleMember} of{" "}
              {filteredMembers.length} members
            </p>
            {pageCount > 1 && (
              <nav
                aria-label="Member pagination"
                className="flex items-center gap-2"
              >
                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) => Math.max(1, page - 1))
                  }
                  disabled={visiblePage <= 1}
                  aria-label="Previous page"
                  className="min-h-10 rounded-lg border border-[#dfe6dc] px-3 text-xs font-medium text-[#3f4b3b] transition hover:bg-[#edf2e9] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  Previous
                </button>
                <span
                  aria-live="polite"
                  className="min-w-20 text-center text-xs text-[#596653]"
                >
                  Page {visiblePage} of {pageCount}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setCurrentPage((page) => Math.min(pageCount, page + 1))
                  }
                  disabled={visiblePage >= pageCount}
                  aria-label="Next page"
                  className="min-h-10 rounded-lg border border-[#dfe6dc] px-3 text-xs font-medium text-[#3f4b3b] transition hover:bg-[#edf2e9] disabled:cursor-not-allowed disabled:opacity-35"
                >
                  Next
                </button>
              </nav>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
