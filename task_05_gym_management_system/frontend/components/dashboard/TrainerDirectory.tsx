"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Menu } from "@base-ui/react/menu";
import useSWR from "swr";
import {
  ChevronDown,
  LoaderCircle,
  MoreHorizontal,
  Power,
  RotateCcw,
  Search,
  Trash2,
  UserPlus,
  X,
} from "lucide-react";
import { useDashboardNotification } from "@/components/dashboard/DashboardNotifications";
import { getApiErrorMessage } from "@/api/errors";
import {
  deleteTrainer,
  getTrainersPage,
  restoreTrainer,
  updateTrainer,
} from "@/api/trainers";
import { searchPeople } from "@/api/search";
import type { SearchResult } from "@/types/search";
import type { Trainer, TrainerListResponse } from "@/types/trainer";

const PAGE_SIZE = 10;
type TrainerAction = "status" | "delete" | "restore";
type PendingTrainerAction = { trainerId: string; action: TrainerAction } | null;

const actionButtonClass =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition disabled:cursor-wait disabled:opacity-55";
const statusButtonClass =
  `${actionButtonClass} border-[#dfe6dc] bg-[#edf2e9] text-[#364332] hover:border-[#dfe6dc] hover:bg-[#edf2e9] hover:text-[#182318]`;
const deleteButtonClass =
  `${actionButtonClass} border-rose-300/15 bg-rose-300/[.06] text-rose-800 hover:border-rose-300/25 hover:bg-rose-300/[.12]`;
const restoreButtonClass =
  `${actionButtonClass} border-[#b4f179]/20 bg-[#b4f179]/[.06] text-[#416827] hover:border-[#b4f179]/35 hover:bg-[#b4f179]/[.12]`;
const quietButtonClass =
  "inline-flex min-h-10 items-center justify-center rounded-lg px-3 text-xs font-medium text-[#43493d] transition hover:bg-[#edf2e9] hover:text-[#1a1c17] disabled:cursor-wait disabled:opacity-55";

export default function TrainerDirectory() {
  const showNotification = useDashboardNotification();
  const [showDeleted, setShowDeleted] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const normalizedSearch = debouncedSearchTerm.trim();

  useEffect(() => {
    const timer = window.setTimeout(
      () => setDebouncedSearchTerm(searchTerm),
      250,
    );
    return () => window.clearTimeout(timer);
  }, [searchTerm]);
  const isSearchingDirectory = !showDeleted && normalizedSearch.length >= 2;
  const { data: trainerPage, error, isLoading, mutate } = useSWR<TrainerListResponse>(
    isSearchingDirectory
      ? null
      : `admin-trainers:${showDeleted ? "deleted" : "active"}:${currentPage}`,
    () =>
      getTrainersPage(
        { limit: PAGE_SIZE, offset: (currentPage - 1) * PAGE_SIZE },
        showDeleted,
      ),
  );
  const { data: deletedTrainerPage, mutate: mutateDeletedTrainers } =
    useSWR<TrainerListResponse>(
      "admin-trainers:deleted-count",
      () => getTrainersPage({ limit: 1 }, true),
    );
  const { data: activeTrainerPage, mutate: mutateActiveTrainers } =
    useSWR<TrainerListResponse>(
    "admin-trainers:active-count",
    () => getTrainersPage({ limit: 1 }, false),
    );
  const searchKey =
    isSearchingDirectory
      ? `admin-trainer-search:${normalizedSearch}:${currentPage}`
      : null;
  const {
    data: searchResults,
    error: searchError,
    isLoading: isSearching,
    mutate: retrySearch,
  } = useSWR(searchKey, () =>
    searchPeople({
      q: normalizedSearch,
      type: "trainer",
      prefix_only: true,
      limit: PAGE_SIZE + 1,
      offset: (currentPage - 1) * PAGE_SIZE,
    }),
  );
  const visibleTrainers = useMemo(
    () => {
      if (!isSearchingDirectory) {
        return trainerPage?.data;
      }

      return searchResults?.slice(0, PAGE_SIZE).map((result: SearchResult) => ({
        id: result.id,
        full_name: result.full_name,
        phone: result.phone,
        email: result.email,
        specialization: result.specialization ?? "—",
        experience_years: result.experience_years ?? 0,
        gender: null,
        date_of_birth: null,
        emergency_contact: null,
        joining_date: "",
        is_active: result.is_active,
        deleted_at: null,
      }));
    },
    [isSearchingDirectory, searchResults, trainerPage?.data],
  );
  const trainerCount = trainerPage?.total_count ?? 0;
  const visibleTrainerCount = isSearchingDirectory
    ? Math.min(searchResults?.length ?? 0, PAGE_SIZE)
    : trainerCount;
  const hasNextPage = isSearchingDirectory
    ? (searchResults?.length ?? 0) > PAGE_SIZE
    : currentPage * PAGE_SIZE < trainerCount;
  const firstVisibleTrainer = visibleTrainers?.length
    ? (currentPage - 1) * PAGE_SIZE + 1
    : 0;
  const lastVisibleTrainer = firstVisibleTrainer + (visibleTrainers?.length ?? 0) - 1;
  const listIsLoading = isSearchingDirectory ? false : isLoading;
  const listError = isSearchingDirectory ? undefined : error;
  const refreshCurrentResults = async () => {
    if (isSearchingDirectory) {
      await retrySearch();
    } else {
      await mutate();
    }
    await mutateDeletedTrainers();
    await mutateActiveTrainers();
  };
  const [pendingTrainerAction, setPendingTrainerAction] =
    useState<PendingTrainerAction>(null);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(
    null,
  );

  useEffect(() => {
    if (
      !isSearchingDirectory &&
      !isLoading &&
      trainerPage?.data.length === 0 &&
      currentPage > 1
    ) {
      setCurrentPage((page) => page - 1);
    }
  }, [currentPage, isLoading, isSearchingDirectory, trainerPage?.data.length]);

  async function handleTrainerStatus(trainer: Trainer) {
    setPendingTrainerAction({ trainerId: trainer.id, action: "status" });
    try {
      await updateTrainer(trainer.id, { is_active: !trainer.is_active });
    } catch (actionError) {
      showNotification(
        getApiErrorMessage(actionError, "Trainer status could not be updated."),
        "error",
      );
      setPendingTrainerAction(null);
      return;
    }

    showNotification(
      `${trainer.full_name} is now ${trainer.is_active ? "inactive" : "active"}.`,
    );
    try {
      await refreshCurrentResults();
    } catch {
      showNotification(
        "Status saved, but the trainer list could not be refreshed.",
        "error",
      );
    }
    setPendingTrainerAction(null);
  }

  async function handleTrainerDelete(trainer: Trainer) {
    setPendingTrainerAction({ trainerId: trainer.id, action: "delete" });
    try {
      await deleteTrainer(trainer.id);
    } catch (actionError) {
      showNotification(
        getApiErrorMessage(actionError, "Trainer could not be deleted."),
        "error",
      );
      setPendingTrainerAction(null);
      return;
    }

    showNotification(`${trainer.full_name} moved to deleted trainers.`);
    try {
      await refreshCurrentResults();
    } catch {
      showNotification(
        "Trainer moved to deleted, but the list could not be refreshed.",
        "error",
      );
    }
    setPendingTrainerAction(null);
  }

  async function handleTrainerRestore(trainer: Trainer) {
    setPendingTrainerAction({ trainerId: trainer.id, action: "restore" });
    try {
      await restoreTrainer(trainer.id);
    } catch (actionError) {
      showNotification(
        getApiErrorMessage(actionError, "Trainer could not be restored."),
        "error",
      );
      setPendingTrainerAction(null);
      return;
    }

    showNotification(
      `${trainer.full_name} was restored. Reactivate their account separately if needed.`,
    );
    try {
      await refreshCurrentResults();
    } catch {
      showNotification(
        "Trainer restored, but the list could not be refreshed.",
        "error",
      );
    }
    setPendingTrainerAction(null);
  }

  const activeTrainerCount = activeTrainerPage?.total_count ?? 0;
  const deletedTrainerCount = deletedTrainerPage?.total_count ?? 0;
  const trainerSummary = showDeleted
    ? [
        { label: "Deleted trainers", value: deletedTrainerCount },
        {
          label: "Shown in this view",
          value: listIsLoading ? "—" : (visibleTrainers?.length ?? 0),
        },
      ]
    : [
        {
          label: "Trainer records",
          value: activeTrainerPage?.total_count ?? "—",
        },
        {
          label: "Active in results",
          value:
            listIsLoading || isSearching
              ? "—"
              : (visibleTrainers?.filter((trainer) => trainer.is_active).length ?? 0),
        },
        {
          label: "Inactive in results",
          value:
            listIsLoading || isSearching
              ? "—"
              : (visibleTrainers?.filter((trainer) => !trainer.is_active).length ?? 0),
        },
        { label: "Deleted records", value: deletedTrainerCount },
      ];

  function initials(trainer: Trainer) {
    return trainer.full_name
      .split(/\s+/)
      .map((part) => part[0] ?? "")
      .slice(0, 2)
      .join("")
      .toUpperCase();
  }

  function StatusPill({ trainer }: { trainer: Trainer }) {
    if (showDeleted) {
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFDAD6]/70 px-2.5 py-1 text-xs font-semibold text-[#93000A]">
          <span className="size-1.5 rounded-full bg-[#BA1A1A]" />
          Deleted
        </span>
      );
    }
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${
          trainer.is_active
            ? "bg-[#D5E9C2]/75 text-[#416827]"
            : "bg-[#EDEFE5] text-[#43493D]"
        }`}
      >
        <span
          className={`size-1.5 rounded-full ${
            trainer.is_active ? "bg-[#416827]" : "bg-[#73796B]"
          }`}
        />
        {trainer.is_active ? "Active" : "Inactive"}
      </span>
    );
  }

  function ManageActions({ trainer }: { trainer: Trainer }) {
    const pending = pendingTrainerAction?.trainerId === trainer.id
      ? pendingTrainerAction.action
      : null;

    if (showDeleted) {
      return (
        <button
          type="button"
          onClick={() => void handleTrainerRestore(trainer)}
          disabled={pending !== null}
          className={restoreButtonClass}
        >
          {pending === "restore" ? (
            <LoaderCircle aria-hidden="true" className="animate-spin" size={14} />
          ) : (
            <RotateCcw aria-hidden="true" size={14} />
          )}
          {pending === "restore" ? "Restoring…" : "Restore"}
        </button>
      );
    }

    if (confirmingDeleteId === trainer.id) {
      return (
        <div className="flex flex-wrap items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => void handleTrainerDelete(trainer)}
            disabled={pending !== null}
            className={deleteButtonClass}
          >
            {pending === "delete" ? (
              <LoaderCircle aria-hidden="true" className="animate-spin" size={14} />
            ) : (
              <Trash2 aria-hidden="true" size={14} />
            )}
            {pending === "delete" ? "Moving…" : "Confirm"}
          </button>
          <button
            type="button"
            onClick={() => setConfirmingDeleteId(null)}
            className={`${quietButtonClass} px-2`}
          >
            Cancel
          </button>
        </div>
      );
    }

    return (
      <div className="relative">
        <Menu.Root modal={false}>
          <Menu.Trigger
            aria-label={`Manage ${trainer.full_name}`}
            className="grid size-8 cursor-pointer list-none place-items-center rounded-md text-[#43493d] transition hover:border hover:border-[#dfe6dc] hover:bg-[#f3f4eb]"
          >
            <MoreHorizontal aria-hidden="true" size={17} />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Positioner side="top" align="end" sideOffset={6} className="z-50">
              <Menu.Popup className="w-48 overflow-hidden rounded-lg border border-[#dfe6dc] bg-white p-1 shadow-lg outline-none">
                <Menu.Item
                  onClick={() => void handleTrainerStatus(trainer)}
                  disabled={pending !== null}
                  className="flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-md px-2.5 text-xs font-medium text-[#1a1c17] transition hover:bg-[#f3f4eb] data-[highlighted]:bg-[#f3f4eb] data-[disabled]:cursor-wait data-[disabled]:opacity-55"
                >
                  {pending === "status" ? (
                    <LoaderCircle aria-hidden="true" className="animate-spin" size={14} />
                  ) : (
                    <Power aria-hidden="true" size={14} />
                  )}
                  {trainer.is_active ? "Deactivate" : "Reactivate"}
                </Menu.Item>
                <div role="separator" className="my-1 border-t border-[#dfe6dc]" />
                <Menu.Item
                  onClick={() => {
                    setConfirmingDeleteId(trainer.id);
                  }}
                  className="flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-md px-2.5 text-xs font-medium text-[#93000A] transition hover:bg-[#FFDAD6] data-[highlighted]:bg-[#FFDAD6]"
                >
                  <Trash2 aria-hidden="true" size={14} />
                  Move to deleted
                </Menu.Item>
              </Menu.Popup>
            </Menu.Positioner>
          </Menu.Portal>
        </Menu.Root>
      </div>
    );
  }

  return (
    <section>
      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-semibold tracking-[-.04em] text-[#1a1c17] sm:text-[36px]">
            Trainers
          </h1>
          <p className="mt-1 max-w-2xl text-base leading-6 text-[#43493d]">
            Trainer records and account status from your gym.
          </p>
        </div>
        <Link
          href="/admin/trainers/new"
          className="inline-flex min-h-10 shrink-0 self-start items-center justify-center gap-2 rounded-lg bg-[#b4f179] px-4 text-sm font-semibold text-[#10170c] transition hover:bg-[#c5f59a] sm:self-auto"
        >
          <UserPlus aria-hidden="true" size={16} />
          Add trainer
        </Link>
      </div>

      {listError && (
        <div role="alert" className="mb-5 rounded-lg border border-[#BA1A1A]/20 bg-[#FFDAD6]/40 px-4 py-3 text-sm text-[#93000A]">
          <p>{getApiErrorMessage(listError, "Trainers could not be loaded.")}</p>
          <button type="button" onClick={() => void refreshCurrentResults()} className="mt-2 font-semibold underline underline-offset-4">
            Try again
          </button>
        </div>
      )}
      {searchError && (
        <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#BA1A1A]/20 bg-[#FFDAD6]/40 px-4 py-3 text-sm text-[#93000A]">
          <p>{getApiErrorMessage(searchError, "Trainer search failed.")}</p>
          <button type="button" onClick={() => void retrySearch()} className="font-semibold underline underline-offset-4">
            Try again
          </button>
        </div>
      )}

      <section
        aria-label="Trainer directory summary"
        className="mb-5 rounded-xl border border-[#dfe6dc] bg-white px-4 py-4 sm:px-5"
      >
        <h2 className="mb-3 text-sm font-semibold text-[#1a1c17]">
          {showDeleted ? "Deleted records" : "Trainer overview"}
        </h2>
        <dl
          className={`grid gap-4 ${
            trainerSummary.length === 2 ? "sm:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-4"
          }`}
        >
          {trainerSummary.map((item) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-3 border-t border-[#e3e9df] pt-3 first:border-t-0 first:pt-0 sm:first:border-t-0"
            >
              <dt className="text-sm text-[#596653]">{item.label}</dt>
              <dd className="text-xl font-semibold tabular-nums text-[#1a1c17]">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
        {!showDeleted && (
          <p className="mt-3 text-xs leading-5 text-[#596653]">
            Active and inactive counts reflect the current page or search results.
          </p>
        )}
      </section>

      <section aria-label="Trainer directory" className="overflow-hidden rounded-xl border border-[#dfe6dc] bg-white shadow-[0_1px_2px_rgba(26,28,23,.04)]">
        <div className="flex flex-col gap-3 border-b border-[#dfe6dc] px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Trainer record view"
            className="grid w-full grid-cols-2 gap-1 rounded-lg border border-[#dfe6dc] bg-[#f3f4eb] p-1 sm:inline-flex sm:w-auto"
          >
            <button
              type="button"
              aria-pressed={!showDeleted}
              onClick={() => {
                setShowDeleted(false);
                setCurrentPage(1);
                setConfirmingDeleteId(null);
              }}
              className={`inline-flex min-h-8 shrink-0 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-semibold ${
                !showDeleted
                  ? "bg-[#b4f179] text-[#10170c]"
                  : "text-[#43493d] hover:bg-white"
              }`}
            >
              All trainers
              <span className="tabular-nums opacity-80">
                {isSearchingDirectory ? visibleTrainerCount : activeTrainerCount}
              </span>
            </button>
            <button
              type="button"
              aria-pressed={showDeleted}
              onClick={() => {
                setShowDeleted(true);
                setCurrentPage(1);
                setConfirmingDeleteId(null);
              }}
              className={`inline-flex min-h-8 shrink-0 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-semibold ${
                showDeleted
                  ? "bg-[#b4f179] text-[#10170c]"
                  : "text-[#43493d] hover:bg-white"
              }`}
            >
              Deleted trainers
              <span className="tabular-nums">{deletedTrainerCount}</span>
            </button>
          </div>

          {!showDeleted && (
            <div className="relative w-full lg:w-72">
              <label htmlFor="trainer-search" className="sr-only">
                Search trainers by name, email, or phone
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#73796b]"
                size={16}
              />
              <input
                id="trainer-search"
                type="search"
                value={searchTerm}
                onChange={(event) => {
                  setSearchTerm(event.target.value);
                  setCurrentPage(1);
                  setConfirmingDeleteId(null);
                }}
                placeholder="Search trainers…"
                className="min-h-9 w-full rounded-lg border border-[#dfe6dc] bg-[#f3f4eb]/60 py-1.5 pl-9 pr-9 text-sm text-[#1a1c17] outline-none placeholder:text-[#73796b] focus:border-[#2A4F11] focus:bg-white focus:ring-2 focus:ring-[#b4f179]"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchTerm("");
                    setCurrentPage(1);
                  }}
                  aria-label="Clear trainer search"
                  className="absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-items-center rounded-md text-[#73796b] hover:bg-[#edf2e9] hover:text-[#1a1c17]"
                >
                  <X aria-hidden="true" size={15} />
                </button>
              )}
            </div>
          )}
        </div>

        {(listIsLoading || (isSearchingDirectory && isSearching)) && (
          <p role="status" className="px-5 py-12 text-center text-sm text-[#43493d]">
            {isSearchingDirectory && isSearching
              ? "Searching trainers…"
              : "Loading trainers…"}
          </p>
        )}

        {!listIsLoading &&
          !isSearching &&
          !listError &&
          !searchError &&
          visibleTrainers?.length === 0 && (
            <div className="px-5 py-12 text-center">
              <p className="text-base font-semibold text-[#1a1c17]">
                {showDeleted
                  ? "No trainers are in the deleted list."
                  : "No trainers matched your search."}
              </p>
              <p className="mt-1 text-sm text-[#43493d]">
                {showDeleted
                  ? "Deleted trainer profiles will appear here."
                  : "Try a name, email, or phone number."}
              </p>
            </div>
          )}

        {!listIsLoading && !isSearching && visibleTrainers && visibleTrainers.length > 0 && (
          <>
            <div className="hidden overflow-x-auto 2xl:block">
              <table className="w-full text-left">
                <thead className="border-b border-[#dfe6dc] bg-[#f3f4eb]/50 text-[11px] font-semibold uppercase tracking-[.08em] text-[#73796b]">
                  <tr>
                    <th scope="col" className="px-5 py-3">Trainer</th>
                    <th scope="col" className="px-2.5 py-3">Status</th>
                    <th scope="col" className="px-2.5 py-3">Phone</th>
                    <th scope="col" className="px-2.5 py-3">Specialization</th>
                    <th scope="col" className="px-2.5 py-3">Experience</th>
                    <th scope="col" className="px-5 py-3 text-right">Manage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#dfe6dc]">
                  {visibleTrainers.map((trainer) => (
                    <tr key={trainer.id} className="transition-colors hover:bg-[#f3f4eb]/50">
                      <th scope="row" className="px-5 py-3.5 text-left font-normal">
                        <div className="flex items-center gap-3">
                          <span className="grid size-9 shrink-0 place-items-center rounded-full border border-[#dfe6dc] bg-[#D5E9C2]/80 text-xs font-semibold text-[#416827]">
                            {initials(trainer)}
                          </span>
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#1a1c17]">{trainer.full_name}</p>
                            <p className="mt-0.5 max-w-56 truncate text-xs text-[#43493d]">{trainer.email ?? "No email"}</p>
                          </div>
                        </div>
                      </th>
                      <td className="whitespace-nowrap px-2.5 py-3.5"><StatusPill trainer={trainer} /></td>
                      <td className="whitespace-nowrap px-2.5 py-3.5 font-mono text-xs text-[#43493d] tabular-nums">{trainer.phone}</td>
                      <td className="max-w-[185px] truncate px-2.5 py-3.5 text-sm text-[#1a1c17]">{trainer.specialization}</td>
                      <td className="whitespace-nowrap px-2.5 py-3.5 text-sm text-[#43493d] tabular-nums">{trainer.experience_years} yrs</td>
                      <td className="px-5 py-3.5 text-right"><ManageActions trainer={trainer} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-[#dfe6dc] 2xl:hidden">
              {visibleTrainers.map((trainer) => (
                <li key={trainer.id} className="px-4 py-3.5 sm:px-5">
                  <div className="flex items-start gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full border border-[#dfe6dc] bg-[#D5E9C2]/80 text-xs font-semibold text-[#416827]">
                      {initials(trainer)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-[#1a1c17]">{trainer.full_name}</p>
                        <StatusPill trainer={trainer} />
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[#43493d]">{trainer.email ?? "No email"}</p>
                      <p className="mt-1 text-xs text-[#43493d] tabular-nums">
                        {trainer.phone} · {trainer.experience_years} yrs exp
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#dfe6dc]/60 pt-2.5">
                    <span className="truncate text-xs font-semibold text-[#1a1c17]">{trainer.specialization}</span>
                    <ManageActions trainer={trainer} />
                  </div>
                </li>
              ))}
            </ul>
          </>
        )}

        {!listIsLoading &&
          !isSearching &&
          !listError &&
          !searchError &&
          visibleTrainers &&
          visibleTrainers.length > 0 && (
            <div className="flex flex-col gap-3 rounded-b-xl border-t border-[#dfe6dc] bg-[#f3f4eb]/30 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <p className="text-center text-xs text-[#43493d] tabular-nums sm:text-left">
                Showing {firstVisibleTrainer}–{lastVisibleTrainer}{" "}
                {isSearchingDirectory
                  ? "matching trainers"
                  : `of ${trainerCount} trainers`}
              </p>
              {(currentPage > 1 || hasNextPage) && (
                <nav aria-label="Trainer pagination" className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                    disabled={currentPage <= 1}
                    aria-label="Previous page"
                    className="min-h-9 rounded-md border border-[#dfe6dc] bg-white px-3 text-xs font-semibold text-[#1a1c17] transition hover:bg-[#edf2e9] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    Previous
                  </button>
                  <span aria-live="polite" className="min-w-20 text-center text-xs text-[#43493d] tabular-nums">
                    Page {currentPage}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentPage((page) => page + 1)}
                    disabled={!hasNextPage}
                    aria-label="Next page"
                    className="min-h-9 rounded-md border border-[#dfe6dc] bg-white px-3 text-xs font-semibold text-[#1a1c17] transition hover:bg-[#edf2e9] disabled:cursor-not-allowed disabled:opacity-35"
                  >
                    Next
                  </button>
                </nav>
              )}
            </div>
          )}
      </section>
    </section>
  );
}
