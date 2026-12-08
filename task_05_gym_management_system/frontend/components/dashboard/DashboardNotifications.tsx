"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

type NotificationVariant = "success" | "error";
type Notification = {
  id: number;
  message: string;
  variant: NotificationVariant;
};
type NotificationContextValue = {
  showNotification: (message: string, variant?: NotificationVariant) => void;
};

const NotificationContext = createContext<NotificationContextValue | null>(null);

export function useDashboardNotification() {
  const context = useContext(NotificationContext);
  if (!context) {
    throw new Error(
      "useDashboardNotification must be used within DashboardNotifications.",
    );
  }
  return context.showNotification;
}

export default function DashboardNotifications({
  children,
}: {
  children: ReactNode;
}) {
  const [notification, setNotification] = useState<Notification | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const nextIdRef = useRef(0);

  const dismissNotification = useCallback(() => {
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    setNotification(null);
  }, []);

  const showNotification = useCallback(
    (message: string, variant: NotificationVariant = "success") => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }

      setNotification({ id: ++nextIdRef.current, message, variant });
      timeoutRef.current = setTimeout(() => {
        setNotification(null);
        timeoutRef.current = null;
      }, 4500);
    },
    [],
  );

  useEffect(
    () => () => {
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current);
      }
    },
    [],
  );

  const Icon =
    notification?.variant === "error" ? AlertCircle : CheckCircle2;
  const contextValue = useMemo(
    () => ({ showNotification }),
    [showNotification],
  );

  return (
    <NotificationContext.Provider value={contextValue}>
      {children}
      {notification && (
        <div className="pointer-events-none fixed inset-x-4 top-[84px] z-[70] flex justify-end sm:inset-x-6">
          <div
            key={notification.id}
            role={notification.variant === "error" ? "alert" : "status"}
            aria-live={notification.variant === "error" ? "assertive" : "polite"}
            aria-atomic="true"
            className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border px-4 py-3 shadow-[0_12px_36px_rgba(0,0,0,.35)] ${
              notification.variant === "error"
                ? "border-rose-300/20 bg-[#fff8f6] text-rose-800"
                : "border-[#b4f179]/20 bg-white text-[#416827]"
            }`}
          >
            <Icon
              aria-hidden="true"
              className={
                notification.variant === "error"
                  ? "mt-0.5 shrink-0 text-rose-200"
                  : "mt-0.5 shrink-0 text-[#416827]"
              }
              size={17}
            />
            <p className="min-w-0 flex-1 text-sm leading-5">
              {notification.message}
            </p>
            <button
              type="button"
              onClick={dismissNotification}
              aria-label="Dismiss notification"
              className="grid size-7 shrink-0 -mr-1 -mt-1 place-items-center rounded-lg text-[#596653] transition hover:bg-[#edf2e9] hover:text-[#182318]"
            >
              <X size={15} />
            </button>
          </div>
        </div>
      )}
    </NotificationContext.Provider>
  );
}
