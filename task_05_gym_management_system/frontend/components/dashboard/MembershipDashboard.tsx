"use client";

import { useState, type FormEvent } from "react";
import useSWR from "swr";
import {
  Check,
  Clock3,
  CreditCard,
  Download,
  CalendarDays,
  Pause,
  PencilLine,
  Plus,
  X,
} from "lucide-react";
import { getApiErrorMessage } from "@/api/errors";
import {
  cancelMembershipSubscription,
  createMembershipPlan,
  getMembershipPlans,
  getMembershipSubscriptions,
  getMyMembershipSubscriptions,
  requestMembershipSubscription,
  reviewMembershipSubscription,
  updateMembershipPlan,
} from "@/api/membership";
import {
  getMyMembershipPlanChangeRequests,
  requestMembershipPlanChange,
} from "@/api/member-features";
import { downloadDemoInvoice } from "@/lib/demo-invoice";
import type {
  MembershipPlan,
  MembershipSubscription,
  MembershipSubscriptionStatus,
} from "@/types/membership";
import type { MembershipPlanChangeRequest } from "@/types/member-features";

type Role = "admin" | "member";
type AdminSubscriptionFilter = "all" | "pending" | "active" | "history";

const cardClass =
  "rounded-xl border border-[#dfe6dc] bg-white p-5 shadow-[0_1px_2px_rgba(26,28,23,.04)] sm:p-6";
const fieldClass =
  "mt-1.5 min-h-10 w-full rounded-lg border border-[#dfe6dc] bg-[#f3f4eb]/60 px-3 text-sm text-[#1a1c17] outline-none focus:border-[#2A4F11] focus:bg-white focus:ring-2 focus:ring-[#b4f179]";

function formatPrice(price: number | string) {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(price));
}

function formatDate(value: string | null) {
  if (!value) return null;
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${value.slice(0, 10)}T00:00:00Z`));
}

function StatusBadge({
  status,
}: {
  status: MembershipSubscriptionStatus | "approved";
}) {
  const styles: Record<MembershipSubscriptionStatus | "approved", string> = {
    pending: "bg-amber-100 text-amber-800",
    active: "bg-[#D5E9C2] text-[#416827]",
    approved: "bg-[#D5E9C2] text-[#416827]",
    rejected: "bg-[#FFDAD6] text-[#93000A]",
    cancelled: "bg-[#edf2e9] text-[#596653]",
    expired: "bg-[#edf2e9] text-[#596653]",
  };
  return (
    <span
      className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${styles[status]}`}
    >
      {status}
    </span>
  );
}

function ErrorMessage({ children }: { children: string }) {
  return (
    <p
      role="alert"
      className="mb-5 rounded-lg border border-[#BA1A1A]/20 bg-[#FFDAD6]/40 px-4 py-3 text-sm text-[#93000A]"
    >
      {children}
    </p>
  );
}

function PlanCard({
  plan,
  busy,
  onUpdate,
  onToggle,
  onSubscribe,
  onChangePlan,
  subscribeLabel,
  isCurrent,
}: {
  plan: MembershipPlan;
  busy: boolean;
  onUpdate?: (values: {
    name: string;
    duration_days: number;
    price_inr: number;
    description: string | null;
  }) => Promise<boolean>;
  onToggle?: () => Promise<void>;
  onSubscribe?: () => Promise<void>;
  onChangePlan?: () => Promise<void>;
  subscribeLabel?: string;
  isCurrent?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(plan.name);
  const [durationDays, setDurationDays] = useState(String(plan.duration_days));
  const [price, setPrice] = useState(String(plan.price_inr));
  const [description, setDescription] = useState(plan.description ?? "");

  async function savePlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!onUpdate) return;
    const updated = await onUpdate({
      name,
      duration_days: Number(durationDays),
      price_inr: Number(price),
      description: description.trim() || null,
    });
    if (updated) setEditing(false);
  }

  return (
    <article className={cardClass}>
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold text-[#1a1c17]">{plan.name}</h3>
            {isCurrent && (
              <span className="rounded-full bg-[#d5e9c2] px-2 py-1 text-[11px] font-semibold text-[#416827]">
                Current plan
              </span>
            )}
            {onUpdate && (
              <span
                className={`rounded-full px-2 py-1 text-[11px] font-semibold ${
                  plan.is_active
                    ? "bg-[#D5E9C2] text-[#416827]"
                    : "bg-[#edf2e9] text-[#596653]"
                }`}
              >
                {plan.is_active ? "Active" : "Inactive"}
              </span>
            )}
          </div>
          <p className="mt-1 text-sm text-[#596653]">
            {plan.duration_days} days
          </p>
        </div>
        <p className="shrink-0 text-xl font-semibold text-[#1a1c17]">
          {formatPrice(plan.price_inr)}
        </p>
      </div>
      <p className="mt-4 min-h-10 whitespace-pre-line text-sm leading-5 text-[#596653]">
        {plan.description || "No plan description added."}
      </p>
      {onUpdate ? (
        <div className="mt-5 border-t border-[#dfe6dc] pt-4">
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setEditing((current) => !current)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#dfe6dc] px-3 text-sm font-semibold text-[#3f4b3b] hover:bg-[#edf2e9]"
            >
              {editing ? <X size={15} /> : <PencilLine size={15} />}
              {editing ? "Close editor" : "Edit plan"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void onToggle?.()}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#dfe6dc] px-3 text-sm font-semibold text-[#3f4b3b] hover:bg-[#edf2e9] disabled:opacity-50"
            >
              <Pause size={15} />
              {plan.is_active ? "Deactivate" : "Reactivate"}
            </button>
          </div>
          {editing && (
            <form onSubmit={savePlan} className="mt-4 grid gap-3">
              <label className="text-xs font-semibold text-[#43493d]">
                Plan name
                <input
                  required
                  minLength={2}
                  maxLength={100}
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  className={fieldClass}
                />
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-semibold text-[#43493d]">
                  Duration (days)
                  <input
                    required
                    type="number"
                    min={1}
                    max={3650}
                    value={durationDays}
                    onChange={(event) => setDurationDays(event.target.value)}
                    className={fieldClass}
                  />
                </label>
                <label className="text-xs font-semibold text-[#43493d]">
                  Price (INR)
                  <input
                    required
                    type="number"
                    min={0}
                    step="0.01"
                    value={price}
                    onChange={(event) => setPrice(event.target.value)}
                    className={fieldClass}
                  />
                </label>
              </div>
              <label className="text-xs font-semibold text-[#43493d]">
                Description
                <textarea
                  rows={2}
                  maxLength={1000}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  className={`${fieldClass} resize-y py-2.5`}
                />
              </label>
              <button
                type="submit"
                disabled={busy}
                className="min-h-10 rounded-lg bg-[#b4f179] px-4 text-sm font-semibold text-[#10170c] hover:bg-[#c5f59a] disabled:cursor-wait disabled:opacity-60"
              >
                {busy ? "Saving…" : "Save plan"}
              </button>
            </form>
          )}
        </div>
      ) : (
        <div className="mt-5 grid gap-2">
          {onSubscribe && (
            <button
              type="button"
              onClick={() => void onSubscribe()}
              disabled={busy || !plan.is_active}
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-[#b4f179] px-4 text-sm font-semibold text-[#10170c] hover:bg-[#c5f59a] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <CreditCard size={16} />
              {busy ? "Requesting…" : subscribeLabel ?? "Request subscription"}
            </button>
          )}
          {onChangePlan && (
            <button
              type="button"
              onClick={() => void onChangePlan()}
              disabled={busy || !plan.is_active}
              className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-[#cfdac7] bg-white px-4 text-sm font-semibold text-[#294719] hover:bg-[#f3f6ef] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <PencilLine size={15} />
              {busy ? "Sending request…" : "Request plan change"}
            </button>
          )}
        </div>
      )}
    </article>
  );
}

function SubscriptionRow({
  subscription,
  showMember = false,
  busy,
  onReview,
  onCancel,
}: {
  subscription: MembershipSubscription;
  showMember?: boolean;
  busy?: boolean;
  onReview?: (decision: "active" | "rejected") => Promise<void>;
  onCancel?: () => Promise<void>;
}) {
  return (
    <article className="flex flex-col gap-3 border-b border-[#dfe6dc] py-4 last:border-b-0 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold text-[#1a1c17]">
            {subscription.plan_name}
            {subscription.renewal_of_subscription_id ? " · Renewal" : ""}
          </h3>
          <StatusBadge status={subscription.status} />
        </div>
        <p className="mt-1 text-sm text-[#596653]">
          {showMember ? `${subscription.member_name} · ` : ""}
          {formatPrice(subscription.price_inr)} · {subscription.duration_days} days
        </p>
        <p className="mt-1 text-xs text-[#73796b]">
          Requested {formatDate(subscription.created_at)}
          {subscription.expires_at
            ? ` · Expires ${formatDate(subscription.expires_at)}`
            : ""}
        </p>
      </div>
      {subscription.status === "pending" && (
        <div className="flex shrink-0 gap-2">
          {onReview ? (
            <>
              <button
                type="button"
                disabled={busy}
                onClick={() => void onReview("active")}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg bg-[#b4f179] px-3 text-xs font-semibold text-[#10170c] disabled:opacity-50"
              >
                <Check size={14} /> Confirm payment
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => void onReview("rejected")}
                className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#dfe6dc] px-3 text-xs font-semibold text-[#43493d] disabled:opacity-50"
              >
                <X size={14} /> Reject
              </button>
            </>
          ) : onCancel ? (
            <button
              type="button"
              disabled={busy}
              onClick={() => void onCancel()}
              className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-[#dfe6dc] px-3 text-xs font-semibold text-[#43493d] disabled:opacity-50"
            >
              <X size={14} /> Cancel request
            </button>
          ) : null}
        </div>
      )}
    </article>
  );
}

function AdminMembershipDashboard() {
  const {
    data: plans = [],
    error: plansError,
    isLoading: plansLoading,
    mutate: reloadPlans,
  } = useSWR("membership/admin/plans", () => getMembershipPlans(true));
  const {
    data: subscriptions = [],
    error: subscriptionsError,
    isLoading: subscriptionsLoading,
    mutate: reloadSubscriptions,
  } = useSWR("membership/admin/subscriptions", getMembershipSubscriptions);
  const [name, setName] = useState("");
  const [durationDays, setDurationDays] = useState("30");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");
  const [busyId, setBusyId] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [subscriptionFilter, setSubscriptionFilter] =
    useState<AdminSubscriptionFilter>("all");
  const pendingCount = subscriptions.filter(
    (subscription) => subscription.status === "pending",
  ).length;
  const activeCount = new Set(
    subscriptions
      .filter((subscription) => subscription.status === "active")
      .map((subscription) => subscription.member_id),
  ).size;
  const historyCount = subscriptions.filter(
    (subscription) =>
      subscription.status !== "pending" && subscription.status !== "active",
  ).length;
  const filteredSubscriptions = subscriptions.filter((subscription) => {
    if (subscriptionFilter === "all") return true;
    if (subscriptionFilter === "history") {
      return subscription.status !== "pending" && subscription.status !== "active";
    }
    return subscription.status === subscriptionFilter;
  });

  async function createPlan(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsCreating(true);
    setActionError("");
    setNotice("");
    try {
      await createMembershipPlan({
        name,
        duration_days: Number(durationDays),
        price_inr: Number(price),
        description: description.trim() || null,
      });
      setName("");
      setDurationDays("30");
      setPrice("");
      setDescription("");
      setNotice("Plan created.");
      try {
        await reloadPlans();
      } catch (refreshError) {
        setActionError(
          getApiErrorMessage(
            refreshError,
            "Plan created, but the plan list could not be refreshed.",
          ),
        );
      }
    } catch (error) {
      setActionError(getApiErrorMessage(error, "Could not create the plan."));
    } finally {
      setIsCreating(false);
    }
  }

  async function updatePlan(
    plan: MembershipPlan,
    values: {
      name: string;
      duration_days: number;
      price_inr: number;
      description: string | null;
    },
  ): Promise<boolean> {
    setBusyId(plan.id);
    setActionError("");
    try {
      await updateMembershipPlan(plan.id, values);
      try {
        await reloadPlans();
      } catch (refreshError) {
        setActionError(
          getApiErrorMessage(
            refreshError,
            "Plan updated, but the plan list could not be refreshed.",
          ),
        );
      }
      return true;
    } catch (error) {
      setActionError(getApiErrorMessage(error, "Could not update the plan."));
      return false;
    } finally {
      setBusyId("");
    }
  }

  async function togglePlan(plan: MembershipPlan) {
    setBusyId(plan.id);
    setActionError("");
    try {
      await updateMembershipPlan(plan.id, { is_active: !plan.is_active });
      try {
        await reloadPlans();
      } catch (refreshError) {
        setActionError(
          getApiErrorMessage(
            refreshError,
            "Plan updated, but the plan list could not be refreshed.",
          ),
        );
      }
    } catch (error) {
      setActionError(getApiErrorMessage(error, "Could not update the plan."));
    } finally {
      setBusyId("");
    }
  }

  async function review(
    subscription: MembershipSubscription,
    decision: "active" | "rejected",
  ) {
    setBusyId(subscription.id);
    setActionError("");
    setNotice("");
    try {
      await reviewMembershipSubscription(subscription.id, decision);
      setNotice(
        decision === "active"
          ? "Payment confirmed and subscription activated."
          : "Subscription request rejected.",
      );
      try {
        await reloadSubscriptions();
      } catch (refreshError) {
        setActionError(
          getApiErrorMessage(
            refreshError,
            "Subscription updated, but the list could not be refreshed.",
          ),
        );
      }
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, "Could not update the subscription."),
      );
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="min-w-0">
      <header className="mb-7">
        <h1 className="text-[28px] font-semibold tracking-[-.04em] text-[#1a1c17] sm:text-[36px]">
          Plans & subscriptions
        </h1>
        <p className="mt-1 max-w-2xl text-base leading-6 text-[#596653]">
          Create gym plans and review member subscription requests. Payment is
          confirmed manually for now.
        </p>
      </header>
      {actionError && <ErrorMessage>{actionError}</ErrorMessage>}
      {notice && (
        <p role="status" className="mb-5 rounded-lg bg-[#D5E9C2] px-4 py-3 text-sm text-[#416827]">
          {notice}
        </p>
      )}
      <section
        aria-label="Membership overview"
        className="mb-7 rounded-xl border border-[#dfe6dc] bg-white px-4 py-4 sm:px-5"
      >
        <dl className="grid gap-y-4 sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
          <div className="sm:pr-5">
            <dt className="text-xs text-[#596653]">Active plans</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums text-[#1a1c17]">
              {plansLoading ? "—" : plans.filter((plan) => plan.is_active).length}
            </dd>
          </div>
          <div className="sm:border-l sm:border-[#e3e9df] sm:px-5">
            <dt className="text-xs text-[#596653]">Pending requests</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums text-[#1a1c17]">
              {subscriptionsLoading ? "—" : pendingCount}
            </dd>
          </div>
          <div className="sm:border-t sm:border-[#e3e9df] sm:pt-4 lg:border-t-0 lg:border-l lg:px-5 lg:pt-0">
            <dt className="text-xs text-[#596653]">Active memberships</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums text-[#1a1c17]">
              {subscriptionsLoading ? "—" : activeCount}
            </dd>
          </div>
          <div className="sm:border-t sm:border-[#e3e9df] sm:pt-4 lg:border-l lg:pt-0">
            <dt className="text-xs text-[#596653]">Past requests</dt>
            <dd className="mt-1 text-xl font-semibold tabular-nums text-[#1a1c17]">
              {subscriptionsLoading ? "—" : historyCount}
            </dd>
          </div>
        </dl>
      </section>
      <section className={`${cardClass} mb-7`}>
        <h2 className="text-lg font-semibold text-[#1a1c17]">Add a plan</h2>
        <form onSubmit={createPlan} className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="text-xs font-semibold text-[#43493d]">
            Plan name
            <input
              required
              minLength={2}
              maxLength={100}
              value={name}
              onChange={(event) => setName(event.target.value)}
              className={fieldClass}
              placeholder="Monthly membership"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="text-xs font-semibold text-[#43493d]">
              Duration (days)
              <input
                required
                type="number"
                min={1}
                max={3650}
                value={durationDays}
                onChange={(event) => setDurationDays(event.target.value)}
                className={fieldClass}
              />
            </label>
            <label className="text-xs font-semibold text-[#43493d]">
              Price (INR)
              <input
                required
                type="number"
                min={0}
                step="0.01"
                value={price}
                onChange={(event) => setPrice(event.target.value)}
                className={fieldClass}
                placeholder="999"
              />
            </label>
          </div>
          <label className="text-xs font-semibold text-[#43493d] sm:col-span-2">
            Description
            <textarea
              rows={2}
              maxLength={1000}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              className={`${fieldClass} resize-y py-2.5`}
              placeholder="What is included in this plan?"
            />
          </label>
          <button
            type="submit"
            disabled={isCreating}
            className="inline-flex min-h-10 items-center justify-center gap-2 justify-self-start rounded-lg bg-[#b4f179] px-4 text-sm font-semibold text-[#10170c] hover:bg-[#c5f59a] disabled:cursor-wait disabled:opacity-60"
          >
            <Plus size={16} /> {isCreating ? "Creating…" : "Create plan"}
          </button>
        </form>
      </section>

      <section className="mb-8">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-xl font-semibold text-[#1a1c17]">Gym plans</h2>
          <span className="text-xs text-[#596653]">{plans.length} total</span>
        </div>
        {plansLoading ? (
          <p role="status" className="py-8 text-center text-sm text-[#596653]">Loading plans…</p>
        ) : plansError ? (
          <ErrorMessage>{getApiErrorMessage(plansError, "Plans could not be loaded.")}</ErrorMessage>
        ) : plans.length === 0 ? (
          <p className={`${cardClass} text-sm text-[#596653]`}>
            No plans yet. Add a plan above to make it available to your members.
          </p>
        ) : (
          <div className="grid min-w-0 gap-4 lg:grid-cols-2">
            {plans.map((plan) => (
              <div key={plan.id} className="relative min-w-0">
                <PlanCard
                  plan={plan}
                  busy={busyId === plan.id}
                  onUpdate={(values) => updatePlan(plan, values)}
                  onToggle={() => togglePlan(plan)}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className={cardClass}>
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-[#1a1c17]">
              Subscription requests
            </h2>
            <p className="mt-1 text-sm text-[#596653]">
              Confirm payment to activate a member’s plan.
            </p>
          </div>
          <Clock3 size={19} className="text-[#416827]" aria-hidden="true" />
        </div>
        {!subscriptionsLoading &&
          !subscriptionsError &&
          subscriptions.length > 0 && (
          <div
            role="group"
            aria-label="Filter subscription requests"
            className="mt-4 flex flex-wrap gap-1 rounded-lg border border-[#dfe6dc] bg-[#f3f4eb] p-1"
          >
            {(
              [
                { value: "all", label: "All", count: subscriptions.length },
                { value: "pending", label: "Pending", count: pendingCount },
                { value: "active", label: "Active", count: activeCount },
                { value: "history", label: "Past", count: historyCount },
              ] as const
            ).map((filter) => (
              <button
                key={filter.value}
                type="button"
                aria-pressed={subscriptionFilter === filter.value}
                onClick={() => setSubscriptionFilter(filter.value)}
                className={`inline-flex min-h-9 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#416827] ${
                  subscriptionFilter === filter.value
                    ? "bg-[#d5e9c2] text-[#294719]"
                    : "text-[#596653] hover:bg-white hover:text-[#1a1c17]"
                }`}
              >
                {filter.label}
                <span className="tabular-nums opacity-75">{filter.count}</span>
              </button>
            ))}
          </div>
          )}
        {subscriptionsLoading ? (
          <p role="status" className="py-8 text-center text-sm text-[#596653]">Loading subscriptions…</p>
        ) : subscriptionsError ? (
          <div className="mt-4">
            <ErrorMessage>
              {getApiErrorMessage(subscriptionsError, "Subscriptions could not be loaded.")}
            </ErrorMessage>
          </div>
        ) : subscriptions.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#596653]">
            No members have requested a subscription yet.
          </p>
        ) : filteredSubscriptions.length === 0 ? (
          <p className="py-8 text-center text-sm text-[#596653]">
            No {subscriptionFilter === "history" ? "past" : subscriptionFilter} requests.
          </p>
        ) : (
          <div className="mt-2">
            {filteredSubscriptions.map((subscription) => (
              <SubscriptionRow
                key={subscription.id}
                subscription={subscription}
                showMember
                busy={busyId === subscription.id}
                onReview={(decision) => review(subscription, decision)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

function MemberMembershipDashboard() {
  const {
    data: plans = [],
    error: plansError,
    isLoading: plansLoading,
    mutate: reloadPlans,
  } = useSWR("membership/member/plans", () => getMembershipPlans());
  const {
    data: subscriptions = [],
    error: subscriptionsError,
    isLoading: subscriptionsLoading,
    mutate: reloadSubscriptions,
  } = useSWR("membership/member/subscriptions", getMyMembershipSubscriptions);
  const {
    data: planChangeRequests = [],
    error: planChangeError,
    isLoading: planChangeLoading,
    mutate: reloadPlanChanges,
  } = useSWR("membership/member/plan-change-requests", getMyMembershipPlanChangeRequests);
  const [busyId, setBusyId] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const pendingSubscription = subscriptions.find(
    (subscription) => subscription.status === "pending",
  );
  const activeSubscription = subscriptions.find(
    (subscription) => subscription.status === "active",
  );
  const hasPendingPlanChange = planChangeRequests.some(
    (request) => request.status === "pending",
  );
  const latestPastSubscription = subscriptions.find(
    (subscription) =>
      subscription.status === "expired" ||
      (subscription.status === "cancelled" && subscription.activated_at),
  );
  const confirmedSubscriptions = subscriptions.filter(
    (subscription) => subscription.activated_at !== null,
  );

  async function subscribe(plan: MembershipPlan) {
    setBusyId(plan.id);
    setActionError("");
    setNotice("");
    try {
      await requestMembershipSubscription(plan.id);
      setNotice(
        activeSubscription
          ? "Renewal requested. Your current expiry will be extended after the gym admin confirms payment."
          : "Request sent. Your gym admin will confirm payment and activate it.",
      );
      try {
        await reloadSubscriptions();
      } catch (refreshError) {
        setActionError(
          getApiErrorMessage(
            refreshError,
            "Request sent, but your subscription list could not be refreshed.",
          ),
        );
      }
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, "Could not request the subscription."),
      );
    } finally {
      setBusyId("");
    }
  }

  async function changePlan(plan: MembershipPlan) {
    setBusyId(plan.id);
    setActionError("");
    setNotice("");
    try {
      await requestMembershipPlanChange(plan.id);
      setNotice("Plan change requested. Your gym admin will review it.");
      try {
        await reloadPlanChanges();
      } catch (refreshError) {
        setActionError(
          getApiErrorMessage(
            refreshError,
            "Request sent, but your plan request history could not be refreshed.",
          ),
        );
      }
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, "Could not request the plan change."),
      );
    } finally {
      setBusyId("");
    }
  }

  async function cancel(subscription: MembershipSubscription) {
    setBusyId(subscription.id);
    setActionError("");
    setNotice("");
    try {
      await cancelMembershipSubscription(subscription.id);
      setNotice("Subscription request cancelled.");
      try {
        await reloadSubscriptions();
      } catch (refreshError) {
        setActionError(
          getApiErrorMessage(
            refreshError,
            "Request cancelled, but your subscription list could not be refreshed.",
          ),
        );
      }
    } catch (error) {
      setActionError(
        getApiErrorMessage(error, "Could not cancel the subscription request."),
      );
    } finally {
      setBusyId("");
    }
  }

  return (
    <div className="min-w-0">
      <header className="mb-7">
        <h1 className="text-[28px] font-semibold tracking-[-.04em] text-[#1a1c17] sm:text-[36px]">
          Plans & subscription
        </h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#596653] sm:text-base">
          Review your membership, explore available plans, and keep renewals and
          plan changes in one place.
        </p>
      </header>
      {actionError && <ErrorMessage>{actionError}</ErrorMessage>}
      {notice && (
        <p role="status" className="mb-5 rounded-lg bg-[#D5E9C2] px-4 py-3 text-sm text-[#416827]">
          {notice}
        </p>
      )}

      <section
        aria-label="Current membership"
        className={`${cardClass} mb-6`}
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg font-semibold text-[#1a1c17]">
                {activeSubscription ? "Current membership" : "Membership status"}
              </h2>
              {activeSubscription && <StatusBadge status="active" />}
              {pendingSubscription && <StatusBadge status="pending" />}
            </div>
            {subscriptionsLoading ? (
              <p role="status" className="mt-3 text-sm text-[#596653]">
                Loading your membership…
              </p>
            ) : subscriptionsError ? (
              <div className="mt-3">
                <ErrorMessage>
                  {getApiErrorMessage(
                    subscriptionsError,
                    "Membership details could not be loaded.",
                  )}
                </ErrorMessage>
                <button
                  type="button"
                  onClick={() => void reloadSubscriptions()}
                  className="min-h-9 text-sm font-semibold text-[#416827] underline underline-offset-4"
                >
                  Try again
                </button>
              </div>
            ) : activeSubscription ? (
              <>
                <p className="mt-3 text-base font-semibold text-[#1a1c17]">
                  {activeSubscription.plan_name}
                </p>
                <p className="mt-1 text-sm text-[#596653]">
                  {formatPrice(activeSubscription.price_inr)} ·{" "}
                  {activeSubscription.duration_days} days
                </p>
                <p className="mt-2 flex items-center gap-1.5 text-sm text-[#3f4b3b]">
                  <CalendarDays size={15} aria-hidden="true" />
                  {activeSubscription.expires_at
                    ? `Expires ${formatDate(activeSubscription.expires_at)}`
                    : "Expiry date unavailable"}
                </p>
                <p className="mt-2 text-xs leading-5 text-[#596653]">
                  Renew this plan before it expires. Admin approval extends the
                  current expiry by the selected plan duration.
                </p>
              </>
            ) : pendingSubscription ? (
              <>
                <p className="mt-3 text-base font-semibold text-[#1a1c17]">
                  {pendingSubscription.plan_name}
                  {pendingSubscription.renewal_of_subscription_id
                    ? " renewal"
                    : ""}
                </p>
                <p className="mt-1 text-sm text-[#596653]">
                  {formatPrice(pendingSubscription.price_inr)} ·{" "}
                  {pendingSubscription.duration_days} days
                </p>
                <p className="mt-2 text-sm text-[#596653]">
                  Waiting for the gym admin to confirm payment.
                </p>
              </>
            ) : (
              <p className="mt-3 max-w-2xl text-sm leading-6 text-[#596653]">
                {latestPastSubscription
                  ? "Your last membership has ended. Choose a plan below to renew or start another membership."
                  : "You do not have a current membership yet. Browse the available plans below."}
              </p>
            )}
          </div>
          {pendingSubscription && !activeSubscription && (
            <button
              type="button"
              disabled={busyId === pendingSubscription.id}
              onClick={() => void cancel(pendingSubscription)}
              className="inline-flex min-h-9 shrink-0 items-center justify-center gap-1 rounded-lg border border-[#dfe6dc] px-3 text-xs font-semibold text-[#43493d] transition-colors hover:bg-[#f3f4eb] disabled:cursor-wait disabled:opacity-50"
            >
              <X size={14} aria-hidden="true" />
              {busyId === pendingSubscription.id
                ? "Cancelling…"
                : "Cancel request"}
            </button>
          )}
        </div>
      </section>
      {pendingSubscription && activeSubscription && (
        <section
          aria-label="Pending renewal request"
          className={`${cardClass} mb-6 flex flex-wrap items-center justify-between gap-3`}
        >
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-semibold text-[#1a1c17]">
                Renewal requested · {pendingSubscription.plan_name}
              </h2>
              <StatusBadge status="pending" />
            </div>
            <p className="mt-1 text-sm text-[#596653]">
              Waiting for payment confirmation. Your current membership remains
              active until {formatDate(activeSubscription.expires_at)}.
            </p>
          </div>
          <button
            type="button"
            disabled={busyId === pendingSubscription.id}
            onClick={() => void cancel(pendingSubscription)}
            className="inline-flex min-h-9 items-center justify-center gap-1 rounded-lg border border-[#dfe6dc] px-3 text-xs font-semibold text-[#43493d] transition-colors hover:bg-[#f3f4eb] disabled:cursor-wait disabled:opacity-50"
          >
            <X size={14} aria-hidden="true" />
            {busyId === pendingSubscription.id ? "Cancelling…" : "Cancel request"}
          </button>
        </section>
      )}

      <section className="mb-8">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-[#1a1c17]">
              {activeSubscription ? "Explore plan options" : "Available plans"}
            </h2>
            <p className="mt-1 text-sm text-[#596653]">
              {pendingSubscription
                ? "A subscription request is already being reviewed."
                : hasPendingPlanChange
                  ? "Your plan change request is under review. Wait for the admin’s decision before requesting another change or renewal."
                : activeSubscription
                  ? "Renew your current plan or request an upgrade or downgrade."
                  : "Choose the plan that fits your next training block."}
            </p>
          </div>
        </div>
        {plansLoading ? (
          <p role="status" className={`${cardClass} text-center text-sm text-[#596653]`}>
            Loading membership plans…
          </p>
        ) : plansError ? (
          <div>
            <ErrorMessage>
              {getApiErrorMessage(plansError, "Plans could not be loaded.")}
            </ErrorMessage>
            <button
              type="button"
              onClick={() => void reloadPlans()}
              className="min-h-9 text-sm font-semibold text-[#416827] underline underline-offset-4"
            >
              Try again
            </button>
          </div>
        ) : pendingSubscription ? (
          <p className={`${cardClass} text-sm leading-6 text-[#596653]`}>
            Your request is under review. Available plans will become actionable
            after the admin confirms or rejects it.
          </p>
        ) : plans.length === 0 ? (
          <p className={`${cardClass} text-sm leading-6 text-[#596653]`}>
            Your gym has not published any plans yet. Please contact the gym
            administrator.
          </p>
        ) : (
          <div className="grid min-w-0 gap-4 lg:grid-cols-2">
            {plans.map((plan) => {
              const isCurrent = plan.id === activeSubscription?.plan_id;
              return (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  busy={busyId === plan.id}
                  isCurrent={isCurrent}
                  subscribeLabel={
                    activeSubscription
                      ? "Request renewal"
                      : latestPastSubscription?.plan_id === plan.id
                        ? "Renew this plan"
                        : "Request subscription"
                  }
                  onSubscribe={
                    !activeSubscription || (isCurrent && !hasPendingPlanChange)
                      ? () => subscribe(plan)
                      : undefined
                  }
                  onChangePlan={
                    activeSubscription &&
                    !isCurrent &&
                    !hasPendingPlanChange
                      ? () => changePlan(plan)
                      : undefined
                  }
                />
              );
            })}
          </div>
        )}
      </section>

      <section className={`${cardClass} mb-6`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#1a1c17]">
              Plan change requests
            </h2>
            <p className="mt-1 text-sm leading-6 text-[#596653]">
              Admin approval switches your plan immediately and preserves your
              current expiry date. No online payment is collected.
            </p>
          </div>
          {hasPendingPlanChange && <StatusBadge status="pending" />}
        </div>
        {planChangeLoading ? (
          <p role="status" className="mt-4 text-sm text-[#596653]">
            Loading plan change requests…
          </p>
        ) : planChangeError ? (
          <div className="mt-4">
            <ErrorMessage>
              {getApiErrorMessage(
                planChangeError,
                "Plan change requests could not be loaded.",
              )}
            </ErrorMessage>
            <button
              type="button"
              onClick={() => void reloadPlanChanges()}
              className="min-h-9 text-sm font-semibold text-[#416827] underline underline-offset-4"
            >
              Try again
            </button>
          </div>
        ) : planChangeRequests.length === 0 ? (
          <p className="mt-4 text-sm text-[#596653]">No plan change requests yet.</p>
        ) : (
          <ul className="mt-3 divide-y divide-[#e3e9df]">
            {planChangeRequests.map((request: MembershipPlanChangeRequest) => (
              <li
                key={request.id}
                className="flex flex-wrap items-center justify-between gap-2 py-3"
              >
                <div>
                  <p className="text-sm font-medium text-[#1a1c17]">
                    {request.current_plan_name} → {request.requested_plan_name}
                  </p>
                  <p className="mt-1 text-xs text-[#596653]">
                    Requested {formatDate(request.created_at)}
                  </p>
                </div>
                <StatusBadge status={request.status} />
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={`${cardClass} mb-6`}>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-[#1a1c17]">
              Demo payment history
            </h2>
            <p className="mt-1 text-sm leading-6 text-[#596653]">
              Admin-confirmed subscriptions appear here. Downloadable receipts
              are demos, not tax invoices or payment processor records.
            </p>
          </div>
          <CreditCard size={18} className="mt-1 text-[#416827]" aria-hidden="true" />
        </div>
        {subscriptionsLoading ? (
          <p role="status" className="mt-4 text-sm text-[#596653]">
            Loading payment history…
          </p>
        ) : subscriptionsError ? (
          <p className="mt-4 text-sm text-[#842b22]">Payment history is unavailable.</p>
        ) : confirmedSubscriptions.length === 0 ? (
          <p className="mt-4 text-sm text-[#596653]">
            Confirmed membership payments will appear here.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-[#e3e9df]">
            {confirmedSubscriptions.slice(0, 8).map((subscription) => (
              <li
                key={subscription.id}
                className="flex flex-col gap-3 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0">
                  <p className="font-medium text-[#1a1c17]">
                    {subscription.plan_name}
                    {subscription.renewal_of_subscription_id ? " · Renewal" : ""}
                  </p>
                  <p className="mt-1 text-xs text-[#596653]">
                    Confirmed {formatDate(subscription.activated_at!)}
                    {subscription.expires_at
                      ? ` · Valid through ${formatDate(subscription.expires_at)}`
                      : ""}
                  </p>
                </div>
                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <span className="text-sm font-semibold tabular-nums text-[#1a1c17]">
                    {formatPrice(subscription.price_inr)}
                  </span>
                  <button
                    type="button"
                    onClick={() => downloadDemoInvoice(subscription)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-[#dfe6dc] px-3 text-xs font-semibold text-[#416827] transition-colors hover:bg-[#f3f6ef] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#416827]"
                  >
                    <Download size={14} aria-hidden="true" />
                    Demo invoice
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className={cardClass}>
        <div className="flex items-center gap-2">
          <Clock3 size={18} className="text-[#416827]" aria-hidden="true" />
          <h2 className="text-lg font-semibold text-[#1a1c17]">
            Subscription history
          </h2>
        </div>
        {subscriptionsLoading ? (
          <p role="status" className="py-6 text-sm text-[#596653]">
            Loading subscription history…
          </p>
        ) : subscriptionsError ? (
          <p className="py-6 text-sm text-[#842b22]">Subscription history is unavailable.</p>
        ) : subscriptions.length === 0 ? (
          <p className="py-6 text-sm text-[#596653]">No subscriptions yet.</p>
        ) : (
          <div className="mt-2">
            {subscriptions.map((subscription) => (
              <SubscriptionRow
                key={subscription.id}
                subscription={subscription}
                busy={busyId === subscription.id}
                onCancel={
                  subscription.status === "pending"
                    ? () => cancel(subscription)
                    : undefined
                }
              />
            ))}
          </div>
        )}
      </section>
      <p className="mt-4 flex items-start gap-2 text-xs leading-5 text-[#73796b]">
        <Check size={14} className="mt-0.5 shrink-0 text-[#416827]" />
        Online payments are not enabled. The gym admin confirms payment
        manually; demo invoices do not verify a payment.
      </p>
    </div>
  );
}

export default function MembershipDashboard({ role }: { role: Role }) {
  return role === "admin" ? (
    <AdminMembershipDashboard />
  ) : (
    <MemberMembershipDashboard />
  );
}
