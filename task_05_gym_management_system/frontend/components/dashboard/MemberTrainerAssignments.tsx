"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
} from "react";
import { Menu } from "@base-ui/react/menu";
import { createPortal } from "react-dom";
import useSWR from "swr";
import useSWRInfinite from "swr/infinite";
import {
  ChevronDown,
  LoaderCircle,
  MoreHorizontal,
  Power,
  RotateCcw,
  Search,
  Trash2,
  UserCheck,
  UserRoundX,
  Users,
  X,
} from "lucide-react";
import { getApiErrorMessage } from "@/api/errors";
import { useDashboardNotification } from "@/components/dashboard/DashboardNotifications";
import { getTrainersPage } from "@/api/trainers";
import {
  assignTrainer,
  deleteMember,
  getAllMembers,
  getDeletedMembers,
  restoreMember,
  updateMember,
} from "@/api/members";
import type { Member } from "@/types/member";
import type { Trainer } from "@/types/trainer";

function getMessage(error: unknown) {
  return getApiErrorMessage(error, "Something went wrong. Please try again.");
}

function PageHeading() {
  return (
    <div className="mb-7">
      <h1 className="text-[28px] font-semibold tracking-[-0.04em] text-[#1a1c17] sm:text-[36px]">Members</h1>
      <p className="mt-1 max-w-2xl text-base leading-6 text-[#43493d]">Manage your members and their coaches.</p>
    </div>
  );
}

function TrainerPicker({
  member,
  assignedMemberCounts,
  saving,
  onAssign,
}: {
  member: Member;
  assignedMemberCounts: Record<string, number>;
  saving: boolean;
  onAssign: (trainerId: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [popoverPosition, setPopoverPosition] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const trainerPageSize = 20;
  const listboxId = `trainer-options-${member.id}`;
  const popoverId = `trainer-picker-${member.id}`;

  const {
    data: searchPages,
    error,
    isLoading,
    isValidating,
    size,
    setSize,
    mutate,
  } = useSWRInfinite(
    (pageIndex, previousPageData: Trainer[] | null) => {
      if (!isOpen) return null;
      if (previousPageData && previousPageData.length < trainerPageSize) {
        return null;
      }
      return ["member-trainer-options", pageIndex] as const;
    },
    ([, pageIndex]) =>
      getTrainersPage({
        limit: trainerPageSize,
        offset: pageIndex * trainerPageSize,
      }).then(({ data }) => data),
  );
  const trainers = useMemo(
    () => {
      const normalizedQuery = query.trim().toLocaleLowerCase();
      return (searchPages ?? [])
        .flat()
        .filter((trainer) => trainer.is_active)
        .filter((trainer) => {
          if (!normalizedQuery) return true;
          return [
            trainer.full_name,
            trainer.email ?? "",
            trainer.phone,
            trainer.specialization,
          ].some((value) => value.toLocaleLowerCase().includes(normalizedQuery));
        })
        .sort(
          (left, right) =>
            (assignedMemberCounts[left.id] ?? 0) -
            (assignedMemberCounts[right.id] ?? 0),
        );
    },
    [assignedMemberCounts, query, searchPages],
  );
  const lastSearchPage = searchPages?.[searchPages.length - 1];
  const canLoadMore = lastSearchPage?.length === trainerPageSize;
  const showResults = isOpen;
  const isSearchPending = isLoading && !searchPages;
  const fewestAssignedCount = trainers.length
    ? Math.min(
        ...trainers.map(
          (trainer) => assignedMemberCounts[trainer.id] ?? 0,
        ),
      )
    : 0;

  useEffect(() => {
    if (!isOpen) return;

    function updatePopoverPosition() {
      const trigger = triggerRef.current;
      if (!trigger) return;

      const rect = trigger.getBoundingClientRect();
      const padding = 12;
      const width = Math.min(320, window.innerWidth - padding * 2);
      const maxHeight = Math.min(360, window.innerHeight - padding * 2);
      const spaceBelow = window.innerHeight - rect.bottom - padding;
      const spaceAbove = rect.top - padding;
      const openBelow =
        spaceBelow >= Math.min(maxHeight, 280) || spaceBelow >= spaceAbove;
      const availableSpace = Math.max(
        160,
        openBelow ? spaceBelow : spaceAbove,
      );
      const height = Math.min(maxHeight, availableSpace);

      setPopoverPosition({
        top: openBelow ? rect.bottom + 8 : Math.max(padding, rect.top - height - 8),
        left: Math.max(
          padding,
          Math.min(rect.left, window.innerWidth - width - padding),
        ),
        width,
        maxHeight: height,
      });
    }

    updatePopoverPosition();
    window.addEventListener("resize", updatePopoverPosition);
    window.addEventListener("scroll", updatePopoverPosition, true);
    const focusFrame = window.requestAnimationFrame(() =>
      searchInputRef.current?.focus(),
    );

    return () => {
      window.removeEventListener("resize", updatePopoverPosition);
      window.removeEventListener("scroll", updatePopoverPosition, true);
      window.cancelAnimationFrame(focusFrame);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    function closeOnOutsidePointer(event: PointerEvent) {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (
        triggerRef.current?.contains(target) ||
        popoverRef.current?.contains(target)
      ) {
        return;
      }

      setIsOpen(false);
      setPopoverPosition(null);
    }

    document.addEventListener("pointerdown", closeOnOutsidePointer, true);
    return () =>
      document.removeEventListener("pointerdown", closeOnOutsidePointer, true);
  }, [isOpen]);

  function closePicker() {
    setIsOpen(false);
    setPopoverPosition(null);
    setActiveIndex(-1);
  }

  function chooseTrainer(trainer: Trainer) {
    closePicker();
    setQuery("");
    triggerRef.current?.focus();
    if (trainer.id !== member.trainer_id) onAssign(trainer.id);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Escape") {
      closePicker();
      triggerRef.current?.focus();
      return;
    }

    if (event.key === "ArrowDown" && trainers.length > 0) {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) =>
        index >= trainers.length - 1 && canLoadMore
          ? index
          : (index + 1) % trainers.length,
      );
    } else if (event.key === "ArrowUp" && trainers.length > 0) {
      event.preventDefault();
      setIsOpen(true);
      setActiveIndex((index) =>
        index <= 0 ? trainers.length - 1 : index - 1,
      );
    } else if (
      event.key === "Enter" &&
      showResults &&
      activeIndex >= 0 &&
      trainers[activeIndex]
    ) {
      event.preventDefault();
      chooseTrainer(trainers[activeIndex]);
    }
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        aria-controls={isOpen ? popoverId : undefined}
        aria-label={
          member.trainer
            ? `Change trainer for ${member.full_name}`
            : `Assign trainer to ${member.full_name}`
        }
        onClick={() => {
          if (isOpen) {
            closePicker();
          } else {
            setQuery("");
            setActiveIndex(-1);
            setPopoverPosition(null);
            setIsOpen(true);
          }
        }}
        disabled={saving}
        className="inline-flex min-h-9 max-w-full items-center justify-between gap-2 rounded-lg border border-dashed border-primary/60 bg-white px-3 text-xs font-medium text-foreground transition hover:bg-muted focus-visible:border-primary disabled:cursor-wait disabled:opacity-60"
      >
        <span className="truncate">
          {saving ? "Assigning…" : member.trainer?.full_name ?? "Assign trainer"}
        </span>
        {saving ? (
          <LoaderCircle aria-hidden="true" className="animate-spin" size={14} />
        ) : (
          <ChevronDown
            aria-hidden="true"
            className={isOpen ? "rotate-180 transition-transform" : "transition-transform"}
            size={14}
          />
        )}
      </button>
      {typeof document !== "undefined" &&
        isOpen &&
        popoverPosition &&
        createPortal(
          <div
            id={popoverId}
            ref={popoverRef}
            role="dialog"
            aria-label={`Choose a trainer for ${member.full_name}`}
            className="fixed z-[80] flex w-[320px] max-w-[calc(100vw-24px)] flex-col overflow-hidden rounded-xl border border-border bg-white shadow-xl shadow-[#182318]/15"
            onBlur={(event) => {
              const nextTarget = event.relatedTarget;
              if (
                nextTarget instanceof Node &&
                (popoverRef.current?.contains(nextTarget) ||
                  triggerRef.current?.contains(nextTarget))
              ) {
                return;
              }
              closePicker();
            }}
            style={{
              top: popoverPosition.top,
              left: popoverPosition.left,
              width: popoverPosition.width,
              maxHeight: popoverPosition.maxHeight,
            }}
          >
            <div className="shrink-0 border-b border-border p-3">
              <label
                htmlFor={`trainer-search-${member.id}`}
                className="sr-only"
              >
                Search active trainers for {member.full_name}
              </label>
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                  size={15}
                />
                <input
                  ref={searchInputRef}
                  id={`trainer-search-${member.id}`}
                  type="search"
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded={isOpen}
                  aria-controls={
                    !isSearchPending &&
                    !error &&
                    trainers.length > 0
                      ? listboxId
                      : undefined
                  }
                  aria-activedescendant={
                    !isSearchPending &&
                    !error &&
                    activeIndex >= 0
                      ? `${listboxId}-${activeIndex}`
                      : undefined
                  }
                  aria-label={`Search active trainers for ${member.full_name}`}
                  value={query}
                  onKeyDown={handleKeyDown}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActiveIndex(-1);
                  }}
                  disabled={saving}
                  placeholder="Search trainers…"
                  className="min-h-10 w-full rounded-lg border border-border bg-[#f9fbf7] py-2 pl-9 pr-3 text-sm text-foreground outline-none transition placeholder:text-muted-foreground focus-visible:border-primary focus-visible:ring-2 focus-visible:ring-primary/20 disabled:opacity-60"
                />
              </div>
            </div>
            {isSearchPending && (
              <p
                role="status"
                className="flex items-center gap-2 px-3 py-3 text-xs text-muted-foreground"
              >
                <LoaderCircle
                  aria-hidden="true"
                  className="animate-spin text-[#416827]"
                  size={14}
                />
                Searching active trainers…
              </p>
            )}
            {error && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-2 px-3 py-3 text-xs text-rose-800"
              >
                <span>
                  {getApiErrorMessage(error, "Trainer search failed.")}
                </span>
                <button
                  type="button"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => void mutate()}
                  className={quietButtonClass}
                >
                  Try again
                </button>
              </div>
            )}
            {!isSearchPending && !error && trainers.length === 0 && (
              <p className="px-3 py-3 text-xs text-muted-foreground">
                {query.trim()
                  ? "No active trainers matched. Try another name, email or phone."
                  : "No active trainers available."}
              </p>
            )}
            {!isSearchPending && !error && trainers.length > 0 && (
              <>
                <ul
                  id={listboxId}
                  role="listbox"
                  aria-label={`Active trainers matching ${query}`}
                  className="min-h-0 flex-1 overflow-y-auto py-1"
                >
                  {trainers.map((trainer, index) => {
                    const initials = trainer.full_name
                      .split(/\s+/)
                      .map((part) => part[0] ?? "")
                      .slice(0, 2)
                      .join("")
                      .toUpperCase();
                    const isCurrentTrainer = trainer.id === member.trainer_id;
                    const assignedCount = assignedMemberCounts[trainer.id] ?? 0;

                    return (
                      <li
                        key={trainer.id}
                        id={`${listboxId}-${index}`}
                        role="option"
                        aria-selected={isCurrentTrainer}
                        onMouseDown={(event) => event.preventDefault()}
                        onMouseEnter={() => setActiveIndex(index)}
                        onClick={() => chooseTrainer(trainer)}
                        className={`flex min-h-14 cursor-pointer items-center gap-3 px-3 py-2 text-sm transition ${
                          activeIndex === index
                            ? "bg-muted"
                            : "hover:bg-muted/70"
                        }`}
                      >
                        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-[#e7f2dc] text-[10px] font-semibold text-[#416827]">
                          {initials}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium text-foreground">
                            {trainer.full_name}
                            {assignedCount === fewestAssignedCount &&
                              !isCurrentTrainer && (
                                <span className="ml-1.5 rounded-full bg-primary/20 px-1.5 py-0.5 text-[10px] font-medium text-[#416827]">
                                  fewest members
                                </span>
                              )}
                          </span>
                          <span className="mt-0.5 block truncate text-xs text-muted-foreground">
                            {trainer.specialization ?? "Trainer"}
                          </span>
                        </span>
                        <span className="shrink-0 text-right text-xs text-muted-foreground">
                          {isCurrentTrainer
                            ? "Current"
                            : `${assignedCount} ${assignedCount === 1 ? "member" : "members"}`}
                        </span>
                      </li>
                    );
                  })}
                </ul>
                {canLoadMore && (
                  <div className="shrink-0 border-t border-border px-3 py-2">
                    <button
                      type="button"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => void setSize(size + 1)}
                      disabled={isValidating}
                      className={`${quietButtonClass} w-full`}
                    >
                      {isValidating ? (
                        <>
                          <LoaderCircle
                            aria-hidden="true"
                            className="animate-spin"
                            size={13}
                          />
                          Loading…
                        </>
                      ) : (
                        "Load more"
                      )}
                    </button>
                  </div>
                )}
              </>
            )}
          </div>,
          document.body,
        )}
    </>
  );
}

const PAGE_SIZE = 10;
type MemberAction = "status" | "delete" | "restore";
type MemberFilter = "all" | "unassigned" | "inactive" | "archived";
type PendingMemberAction = { memberId: string; action: MemberAction } | null;

const actionButtonClass =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-border bg-white px-3 text-xs font-medium text-foreground transition hover:bg-muted disabled:cursor-wait disabled:opacity-55";
const quietButtonClass =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-medium text-muted-foreground transition hover:bg-muted hover:text-foreground disabled:cursor-wait disabled:opacity-55";
const primaryButtonClass =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-primary px-3 text-xs font-semibold text-primary-foreground transition hover:bg-primary/85 disabled:cursor-not-allowed disabled:opacity-50";
const statusButtonClass =
  actionButtonClass;
const deleteButtonClass =
  "inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 text-xs font-medium text-rose-800 transition hover:bg-rose-100 disabled:cursor-wait disabled:opacity-55";
const restoreButtonClass =
  actionButtonClass;

function MemberActions({
  member,
  showDeleted,
  pendingAction,
  confirmingDelete,
  onStatus,
  onRequestDelete,
  onCancelDelete,
  onDelete,
  onRestore,
}: {
  member: Member;
  showDeleted: boolean;
  pendingAction: PendingMemberAction;
  confirmingDelete: boolean;
  onStatus: () => void;
  onRequestDelete: () => void;
  onCancelDelete: () => void;
  onDelete: () => void;
  onRestore: () => void;
}) {
  const pending =
    pendingAction?.memberId === member.id ? pendingAction.action : null;

  if (showDeleted) {
    return (
      <button
        type="button"
        onClick={onRestore}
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

  if (confirmingDelete) {
    return (
      <div className="inline-flex flex-wrap items-center justify-end gap-2">
        <button
          type="button"
          onClick={onDelete}
          disabled={pending !== null}
          aria-label={`Move ${member.full_name} to deleted members`}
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
          onClick={onCancelDelete}
          disabled={pending !== null}
          className={quietButtonClass}
        >
          Cancel
        </button>
      </div>
    );
  }

  return (
    <div className="ml-auto w-fit">
      <Menu.Root modal={false}>
        <Menu.Trigger
          aria-label={`Manage ${member.full_name}`}
          className="grid size-8 cursor-pointer list-none place-items-center rounded-md text-[#43493d] transition hover:border hover:border-[#dfe6dc] hover:bg-[#f3f4eb]"
        >
          <MoreHorizontal aria-hidden="true" size={17} />
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner side="top" align="end" sideOffset={6} className="z-50">
            <Menu.Popup className="w-48 overflow-hidden rounded-lg border border-[#dfe6dc] bg-white p-1 shadow-lg outline-none">
              <Menu.Item
                onClick={onStatus}
                disabled={pending !== null}
                aria-label={`${member.is_active ? "Deactivate" : "Reactivate"} ${member.full_name}`}
                className="flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-md px-2.5 text-xs font-medium text-[#1a1c17] transition hover:bg-[#f3f4eb] data-[highlighted]:bg-[#f3f4eb] data-[disabled]:cursor-wait data-[disabled]:opacity-55"
              >
                {pending === "status" ? (
                  <LoaderCircle aria-hidden="true" className="animate-spin" size={14} />
                ) : (
                  <Power aria-hidden="true" size={14} />
                )}
                {pending === "status"
                  ? "Saving…"
                  : member.is_active
                    ? "Deactivate"
                    : "Reactivate"}
              </Menu.Item>
              <div role="separator" className="my-1 border-t border-[#dfe6dc]" />
              <Menu.Item
                onClick={onRequestDelete}
                disabled={pending !== null}
                className="flex min-h-9 w-full cursor-pointer items-center gap-2 rounded-md px-2.5 text-xs font-medium text-[#93000A] transition hover:bg-[#FFDAD6] data-[highlighted]:bg-[#FFDAD6] data-[disabled]:cursor-wait data-[disabled]:opacity-55"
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

export default function MemberTrainerAssignments() {
  const showNotification = useDashboardNotification();
  const [memberFilter, setMemberFilter] = useState<MemberFilter>("all");
  const showDeleted = memberFilter === "archived";
  const { data: members = [], error, isLoading, mutate } = useSWR(
    showDeleted ? "/api/v1/members/deleted" : "/api/v1/members/",
    () => showDeleted ? getDeletedMembers() : getAllMembers(),
  );
  const [savingMemberId, setSavingMemberId] = useState<string | null>(null);
  const [pendingMemberAction, setPendingMemberAction] =
    useState<PendingMemberAction>(null);
  const [confirmingDeleteMemberId, setConfirmingDeleteMemberId] =
    useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [currentPage, setCurrentPage] = useState(1);

  const searchText = searchTerm.trim().toLocaleLowerCase();
  const searchPhone = searchTerm.replace(/\D/g, "");
  const filteredMembers = useMemo(
    () =>
      members.filter((member) => {
        if (memberFilter === "unassigned" && member.trainer_id) return false;
        if (memberFilter === "inactive" && member.is_active) return false;
        if (!searchText) return true;
        return (
          member.full_name.toLocaleLowerCase().includes(searchText) ||
          (member.email ?? "").toLocaleLowerCase().includes(searchText) ||
          member.phone.toLocaleLowerCase().includes(searchText) ||
          Boolean(
            searchPhone && member.phone.replace(/\D/g, "").includes(searchPhone),
          )
        );
      }),
    [memberFilter, members, searchPhone, searchText],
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
  const assignedMemberCounts = useMemo(
    () =>
      members.reduce<Record<string, number>>((counts, member) => {
        if (member.trainer_id) {
          counts[member.trainer_id] = (counts[member.trainer_id] ?? 0) + 1;
        }
        return counts;
      }, {}),
    [members],
  );
  const firstVisibleMember = filteredMembers.length ? (visiblePage - 1) * PAGE_SIZE + 1 : 0;
  const lastVisibleMember = Math.min(visiblePage * PAGE_SIZE, filteredMembers.length);
  const memberFilters: {
    value: MemberFilter;
    label: string;
    count?: number;
  }[] = [
    {
      value: "all",
      label: "All",
      count: !showDeleted && !isLoading ? members.length : undefined,
    },
    {
      value: "unassigned",
      label: "No trainer",
      count:
        !showDeleted && !isLoading
          ? members.filter((member) => !member.trainer_id).length
          : undefined,
    },
    {
      value: "inactive",
      label: "Inactive",
      count:
        !showDeleted && !isLoading
          ? members.filter((member) => !member.is_active).length
          : undefined,
    },
    {
      value: "archived",
      label: "Archived",
      count: showDeleted && !isLoading ? members.length : undefined,
    },
  ];
  const memberSummary = showDeleted
    ? [{ label: "Archived members", value: isLoading ? "—" : String(members.length) }]
    : [
        { label: "Total members", value: isLoading ? "—" : String(members.length) },
        {
          label: "Active",
          value: isLoading
            ? "—"
            : String(members.filter((member) => member.is_active).length),
        },
        {
          label: "Inactive",
          value: isLoading
            ? "—"
            : String(members.filter((member) => !member.is_active).length),
        },
        {
          label: "Need a trainer",
          value: isLoading
            ? "—"
            : String(members.filter((member) => !member.trainer_id).length),
        },
      ];

  async function handleAssign(member: Member, trainerId: string) {
    if (!trainerId || trainerId === member.trainer_id) return;

    setSavingMemberId(member.id);
    try {
      await assignTrainer(member.id, trainerId);
    } catch (saveError) {
      showNotification(getMessage(saveError), "error");
      setSavingMemberId(null);
      return;
    }

    showNotification(`Trainer assignment updated for ${member.full_name}.`);
    try {
      await mutate();
    } catch {
      showNotification(
        "Assignment saved, but the member list could not be refreshed.",
        "error",
      );
    }
    setSavingMemberId(null);
  }

  async function handleMemberStatus(member: Member) {
    setPendingMemberAction({ memberId: member.id, action: "status" });
    try {
      await updateMember(member.id, { is_active: !member.is_active });
    } catch (actionError) {
      showNotification(getMessage(actionError), "error");
      setPendingMemberAction(null);
      return;
    }

    showNotification(
      `${member.full_name} is now ${member.is_active ? "inactive" : "active"}.`,
    );
    try {
      await mutate();
    } catch {
      showNotification(
        "Status saved, but the member list could not be refreshed.",
        "error",
      );
    }
    setPendingMemberAction(null);
  }

  async function handleMemberDelete(member: Member) {
    setPendingMemberAction({ memberId: member.id, action: "delete" });
    try {
      await deleteMember(member.id);
    } catch (actionError) {
      showNotification(getMessage(actionError), "error");
      setPendingMemberAction(null);
      return;
    }

    showNotification(`${member.full_name} moved to deleted members.`);
    setConfirmingDeleteMemberId(null);
    try {
      await mutate();
    } catch {
      showNotification(
        "Member moved to deleted, but the list could not be refreshed.",
        "error",
      );
    }
    setPendingMemberAction(null);
  }

  async function handleMemberRestore(member: Member) {
    setPendingMemberAction({ memberId: member.id, action: "restore" });
    try {
      await restoreMember(member.id);
    } catch (actionError) {
      showNotification(getMessage(actionError), "error");
      setPendingMemberAction(null);
      return;
    }

    showNotification(
      `${member.full_name} was restored. Reactivate their account separately if needed.`,
    );
    try {
      await mutate();
    } catch {
      showNotification(
        "Member restored, but the list could not be refreshed.",
        "error",
      );
    }
    setPendingMemberAction(null);
  }

  return (
    <>
      <PageHeading />
      <section
        aria-label="Member directory summary"
        className="mb-5 rounded-xl border border-[#dfe6dc] bg-white px-4 py-4 sm:px-5"
      >
        <div className="mb-3 flex items-center gap-2">
          {showDeleted ? (
            <UserRoundX size={17} className="text-[#596653]" aria-hidden="true" />
          ) : (
            <Users size={17} className="text-[#416827]" aria-hidden="true" />
          )}
          <h2 className="text-sm font-semibold text-[#1a1c17]">
            {showDeleted ? "Archived records" : "Member overview"}
          </h2>
        </div>
        <dl
          className={`grid gap-4 ${
            memberSummary.length === 1 ? "max-w-xs" : "sm:grid-cols-2 lg:grid-cols-4"
          }`}
        >
          {memberSummary.map((item, index) => (
            <div
              key={item.label}
              className="flex items-center justify-between gap-3 border-t border-[#e3e9df] pt-3 first:border-t-0 first:pt-0 sm:first:border-t-0 lg:justify-start lg:gap-3"
            >
              {index === 1 && !showDeleted && (
                <UserCheck
                  size={15}
                  className="hidden text-[#416827] lg:block"
                  aria-hidden="true"
                />
              )}
              {index === 2 && !showDeleted && (
                <UserRoundX
                  size={15}
                  className="hidden text-[#596653] lg:block"
                  aria-hidden="true"
                />
              )}
              <dt className="text-sm text-[#596653]">{item.label}</dt>
              <dd className="text-xl font-semibold tabular-nums text-[#1a1c17]">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      {error && (
        <div
          role="alert"
          className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          <span>{getMessage(error)}</span>
          <button
            type="button"
            onClick={() => void mutate()}
            className={quietButtonClass}
          >
            Try again
          </button>
        </div>
      )}
      <section
        aria-label="Members and trainer assignments"
        className="overflow-hidden rounded-xl border border-[#dfe6dc] bg-white shadow-[0_1px_2px_rgba(26,28,23,.04)]"
      >
        <div className="flex flex-col gap-3 border-b border-[#dfe6dc] px-4 py-3.5 sm:px-5 lg:flex-row lg:items-center lg:justify-between">
          <div
            role="group"
            aria-label="Filter members"
            className="flex flex-nowrap items-center gap-1 overflow-x-auto rounded-lg border border-[#dfe6dc] bg-[#f3f4eb] p-1"
          >
            {memberFilters.map(({ value, label, count }) => {
              const isSelected = memberFilter === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setMemberFilter(value);
                    setCurrentPage(1);
                  }}
                  className={isSelected ? primaryButtonClass : quietButtonClass}
                >
                  {label}
                  {count !== undefined && (
                    <span
                      className={
                        isSelected
                          ? "text-primary-foreground"
                          : "text-muted-foreground"
                      }
                    >
                      {count}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="relative block w-full sm:w-80">
            <label htmlFor="member-search" className="sr-only">
              Search members by name, email, or phone
            </label>
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#73796b]"
              size={16}
            />
            <input
              id="member-search"
              type="search"
              value={searchTerm}
              onChange={(event) => {
                setSearchTerm(event.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search members"
              className="min-h-9 w-full rounded-lg border border-[#dfe6dc] bg-[#f3f4eb]/60 py-1.5 pl-9 pr-9 text-sm text-[#1a1c17] outline-none transition placeholder:text-[#73796b] focus:border-[#2A4F11] focus:bg-white focus:ring-2 focus:ring-[#b4f179]"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => {
                  setSearchTerm("");
                  setCurrentPage(1);
                }}
                aria-label="Clear member search"
                className={`${quietButtonClass} absolute right-1 top-1/2 size-9 -translate-y-1/2 px-0`}
              >
                <X size={15} />
              </button>
            )}
          </div>
        </div>
        {isLoading && (
          <p
            role="status"
            className="border-t border-border px-5 py-8 text-center text-sm text-muted-foreground"
          >
            Loading members…
          </p>
        )}
        {!isLoading && !error && members.length === 0 && (
          <p className="px-5 py-10 text-center text-sm text-muted-foreground">
            {showDeleted
              ? "No archived members yet."
              : "No members have been added yet."}
          </p>
        )}
        {!isLoading && !error && members.length > 0 && filteredMembers.length === 0 && (
          <div className="px-5 py-10 text-center">
            <p className="text-sm text-foreground">
              No members matched your search.
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try a name, email, or phone number.
            </p>
          </div>
        )}
        {!isLoading && !error && filteredMembers.length > 0 && <>
          <div className="hidden overflow-x-auto xl:block">
            <table className="w-full min-w-[900px] table-auto text-left text-sm">
              <colgroup>
                <col className={showDeleted ? "w-[38%]" : "w-[25%]"} />
                <col className={showDeleted ? "w-[20%]" : "w-[14%]"} />
                <col className={showDeleted ? "w-[20%]" : "w-[13%]"} />
                <col className={showDeleted ? "w-[22%]" : "w-[13%]"} />
                {!showDeleted && <col className="w-[20%]" />}
                <col className={showDeleted ? "" : "w-[15%]"} />
              </colgroup>
              <thead className="border-b border-[#dfe6dc] bg-[#f3f4eb]/50 text-[11px] font-semibold uppercase tracking-[.08em] text-[#73796b]">
                <tr>
                  <th scope="col" className="px-5 py-3">Member</th>
                  <th scope="col" className="px-3 py-3">Status</th>
                  <th scope="col" className="px-3 py-3">Phone</th>
                  <th scope="col" className="px-3 py-3">Joined</th>
                  {!showDeleted && <th scope="col" className="px-3 py-3">Trainer</th>}
                  <th scope="col" className="px-5 py-3 text-right">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#dfe6dc]">{visibleMembers.map((member) => {
                const initials = member.full_name.split(/\s+/).map((part) => part[0] ?? "").slice(0, 2).join("").toUpperCase();
                return <tr key={member.id} className="transition-colors hover:bg-[#f3f4eb]/50">
                <th scope="row" className="px-5 py-3.5 text-left font-normal">
                  <div className="flex items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-full border border-[#dfe6dc] bg-[#D5E9C2]/80 text-xs font-semibold text-[#416827]">
                      {initials}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#1a1c17]">{member.full_name}</p>
                      <p className="mt-0.5 max-w-56 truncate text-xs text-[#43493d]">{member.email}</p>
                    </div>
                  </div>
                </th>
                <td className="whitespace-nowrap px-3 py-3.5">
                  {showDeleted ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFDAD6]/70 px-2.5 py-1 text-xs font-semibold text-[#93000A]">
                      <span className="size-1.5 rounded-full bg-[#BA1A1A]" /> Archived
                    </span>
                  ) : (
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${member.is_active ? "bg-[#D5E9C2]/75 text-[#416827]" : "bg-[#EDEFE5] text-[#43493D]"}`}>
                      <span className={`size-1.5 rounded-full ${member.is_active ? "bg-[#416827]" : "bg-[#73796B]"}`} />
                      {member.is_active ? "Active" : "Inactive"}
                    </span>
                  )}
                </td>
                <td className="whitespace-nowrap px-3 py-3.5 font-mono text-xs text-[#43493d] tabular-nums">{member.phone}</td>
                <td className="whitespace-nowrap px-3 py-3.5 text-xs text-[#43493d] tabular-nums">{member.joined_at}</td>
                {!showDeleted && (
                  <td className="px-5 py-4 sm:px-6">
                    <TrainerPicker
                      key={`${member.id}:${member.trainer_id ?? "unassigned"}`}
                      member={member}
                      assignedMemberCounts={assignedMemberCounts}
                      saving={savingMemberId === member.id}
                      onAssign={(trainerId) =>
                        void handleAssign(member, trainerId)
                      }
                    />
                  </td>
                )}
                <td className="px-5 py-4 sm:px-6">
                  <MemberActions
                    member={member}
                    showDeleted={showDeleted}
                    pendingAction={pendingMemberAction}
                    confirmingDelete={confirmingDeleteMemberId === member.id}
                    onStatus={() => void handleMemberStatus(member)}
                    onRequestDelete={() => setConfirmingDeleteMemberId(member.id)}
                    onCancelDelete={() => setConfirmingDeleteMemberId(null)}
                    onDelete={() => void handleMemberDelete(member)}
                    onRestore={() => void handleMemberRestore(member)}
                  />
                </td>
              </tr>;
              })}</tbody>
            </table>
          </div>
          <ul className="divide-y divide-[#dfe6dc] xl:hidden">{visibleMembers.map((member) => {
            const initials = member.full_name.split(/\s+/).map((part) => part[0] ?? "").slice(0, 2).join("").toUpperCase();
            return <li key={`mobile-${member.id}`} className="px-4 py-3.5 sm:px-5">
            <div className="flex items-start gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-full border border-[#dfe6dc] bg-[#D5E9C2]/80 text-xs font-semibold text-[#416827]">{initials}</span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="truncate text-sm font-semibold text-[#1a1c17]">{member.full_name}</p>
                  {showDeleted ? (
                    <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-[#FFDAD6]/70 px-2.5 py-1 text-xs font-semibold text-[#93000A]"><span className="size-1.5 rounded-full bg-[#BA1A1A]" />Archived</span>
                  ) : (
                    <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${member.is_active ? "bg-[#D5E9C2]/75 text-[#416827]" : "bg-[#EDEFE5] text-[#43493D]"}`}><span className={`size-1.5 rounded-full ${member.is_active ? "bg-[#416827]" : "bg-[#73796B]"}`} />{member.is_active ? "Active" : "Inactive"}</span>
                  )}
                </div>
                <p className="mt-0.5 truncate text-xs text-[#43493d]">{member.email}</p>
                <p className="mt-1 text-xs text-[#43493d] tabular-nums">{member.phone} · {member.joined_at}</p>
              </div>
            </div>
            {!showDeleted && (
              <>
                <p className="mt-4 text-xs text-muted-foreground">Current trainer</p>
                <p className="mt-1 text-sm text-foreground">
                  {member.trainer?.full_name || (
                    <span className="text-amber-800">Not assigned</span>
                  )}
                </p>
                <div className="mt-3">
                  <TrainerPicker
                    key={`${member.id}:${member.trainer_id ?? "unassigned"}`}
                    member={member}
                    assignedMemberCounts={assignedMemberCounts}
                    saving={savingMemberId === member.id}
                    onAssign={(trainerId) =>
                      void handleAssign(member, trainerId)
                    }
                  />
                </div>
              </>
            )}
            <div className="mt-4">
              <MemberActions
                member={member}
                showDeleted={showDeleted}
                pendingAction={pendingMemberAction}
                confirmingDelete={confirmingDeleteMemberId === member.id}
                onStatus={() => void handleMemberStatus(member)}
                onRequestDelete={() => setConfirmingDeleteMemberId(member.id)}
                onCancelDelete={() => setConfirmingDeleteMemberId(null)}
                onDelete={() => void handleMemberDelete(member)}
                onRestore={() => void handleMemberRestore(member)}
              />
            </div>
          </li>;
          })}</ul>
        </>}
        {!isLoading && !error && filteredMembers.length > 0 && <div className="flex flex-col gap-3 rounded-b-xl border-t border-[#dfe6dc] bg-[#f3f4eb]/30 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between sm:px-5">
          <p className="text-center text-xs text-[#43493d] tabular-nums sm:text-left">Showing {firstVisibleMember}–{lastVisibleMember} of {filteredMembers.length} members</p>
          <nav aria-label="Member pagination" className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
            <button type="button" onClick={() => setCurrentPage((page) => Math.max(1, page - 1))} disabled={visiblePage <= 1} aria-label="Previous page" className="min-h-9 rounded-md border border-[#dfe6dc] bg-white px-3 text-xs font-semibold text-[#1a1c17] transition hover:bg-[#edf2e9] disabled:cursor-not-allowed disabled:opacity-35">Previous</button>
            <span aria-live="polite" className="min-w-20 text-center text-xs text-[#43493d] tabular-nums">Page {visiblePage} of {pageCount}</span>
            <button type="button" onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))} disabled={visiblePage >= pageCount} aria-label="Next page" className="min-h-9 rounded-md border border-[#dfe6dc] bg-white px-3 text-xs font-semibold text-[#1a1c17] transition hover:bg-[#edf2e9] disabled:cursor-not-allowed disabled:opacity-35">Next</button>
          </nav>
        </div>}
      </section>
    </>
  );
}
