"use client";

import Link from "next/link";
import { useState } from "react";
import useSWR from "swr";
import { getApiErrorMessage } from "@/lib/api-errors";
import { getAllTrainers } from "@/lib/trainers-api";
import { searchPeople } from "@/lib/search-api";

export default function TrainerDirectory() {
  const [searchTerm, setSearchTerm] = useState("");
  const normalizedSearch = searchTerm.trim();
  const { data: trainers, error, isLoading, mutate } = useSWR(
    "admin-trainers",
    getAllTrainers,
  );
  const searchKey =
    normalizedSearch.length >= 2
      ? `admin-trainer-search:${normalizedSearch}`
      : null;
  const {
    data: searchResults,
    error: searchError,
    isLoading: isSearching,
  } = useSWR(searchKey, () =>
    searchPeople({ q: normalizedSearch, type: "trainer", limit: 50 }),
  );
  const matchingTrainerIds = new Set(
    searchResults?.map((result) => result.id) ?? [],
  );
  const visibleTrainers =
    normalizedSearch.length >= 2
      ? trainers?.filter((trainer) => matchingTrainerIds.has(trainer.id))
      : trainers;

  return (
    <section>
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[.14em] text-[#b4f179]">
            Gym admin
          </p>
          <h1 className="text-3xl font-semibold tracking-[-.055em] sm:text-4xl">
            Trainers
          </h1>
          <p className="mt-2 text-sm leading-6 text-white/50">
            Trainer records and account status from your gym.
          </p>
        </div>
        <Link
          href="/admin/trainers/new"
          className="inline-flex min-h-10 items-center rounded-xl bg-[#b4f179] px-4 text-sm font-semibold text-[#10170c] transition hover:bg-[#c5f59a]"
        >
          Add trainer
        </Link>
      </div>

      {error && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-300/15 bg-rose-300/[.05] px-4 py-3 text-sm text-rose-100"
        >
          <p>{getApiErrorMessage(error, "Trainers could not be loaded.")}</p>
          <button
            type="button"
            onClick={() => void mutate()}
            className="mt-2 font-medium text-[#c5f59a] underline underline-offset-4"
          >
            Try again
          </button>
        </div>
      )}

      {searchError && (
        <div
          role="alert"
          className="mb-5 rounded-xl border border-rose-300/15 bg-rose-300/[.05] px-4 py-3 text-sm text-rose-100"
        >
          <p>{getApiErrorMessage(searchError, "Trainer search failed.")}</p>
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-white/[.08] bg-[#101512]">
        <div className="flex flex-col gap-4 border-b border-white/[.06] px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h2 className="font-semibold">Trainer directory</h2>
            <p className="mt-1 text-xs text-white/40">
              {isLoading
                ? "Loading trainer records…"
                : isSearching
                  ? "Searching trainers…"
                  : normalizedSearch.length >= 2
                    ? `${visibleTrainers?.length ?? 0} matching trainers`
                    : `${trainers?.length ?? 0} trainers`}
            </p>
          </div>
          <div className="w-full sm:max-w-xs">
            <label
              htmlFor="trainer-search"
              className="mb-1.5 block text-xs text-white/50"
            >
              Search by name, email, or phone
            </label>
            <input
              id="trainer-search"
              type="search"
              value={searchTerm}
              onChange={(event) => setSearchTerm(event.target.value)}
              placeholder="Enter at least 2 characters"
              className="min-h-10 w-full rounded-xl border border-white/10 bg-[#0b100d] px-3 text-sm text-white/85 outline-none transition placeholder:text-white/35 focus-visible:border-[#b4f179]/60 focus-visible:ring-2 focus-visible:ring-[#b4f179]/15"
            />
          </div>
        </div>
        {isLoading && (
          <p role="status" className="px-5 py-10 text-center text-sm text-white/45">
            Loading trainers…
          </p>
        )}
        {!isLoading && !error && !isSearching && !searchError && visibleTrainers?.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-white/45">
            {normalizedSearch.length >= 2
              ? "No trainers matched your search."
              : "No trainers have been added yet."}
          </p>
        )}
        {!isLoading && isSearching && (
          <p role="status" className="px-5 py-10 text-center text-sm text-white/45">
            Searching trainers…
          </p>
        )}
        {!isLoading && visibleTrainers && visibleTrainers.length > 0 && (
          <ul className="divide-y divide-white/[.06]">
            {visibleTrainers.map((trainer) => (
              <li
                key={trainer.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6"
              >
                <div>
                  <p className="font-medium text-white/85">
                    {trainer.full_name}
                  </p>
                  <p className="mt-1 text-xs text-white/45">
                    {trainer.email ?? "No email"} · {trainer.phone}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-3 text-xs text-white/50">
                  <span>{trainer.specialization}</span>
                  <span>{trainer.experience_years} years’ experience</span>
                  <span
                    className={`inline-flex items-center gap-2 ${trainer.is_active ? "text-[#c5f59a]" : "text-amber-200"}`}
                  >
                    <span
                      className={`size-1.5 rounded-full ${trainer.is_active ? "bg-[#b4f179]" : "bg-amber-300"}`}
                    />
                    {trainer.is_active ? "Active" : "Inactive"}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
