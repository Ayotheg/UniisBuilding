"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  WifiSlash,
  WifiHigh,
  WarningCircle,
  CheckCircle,
  Info,
  X,
} from "@phosphor-icons/react";
import { TOAST_EVENT } from "@/lib/toast";

export default function AppFeedbackLayer() {
  const router = useRouter();
  const [offline, setOffline] = useState(false);
  const [backOnline, setBackOnline] = useState(false);
  const [toasts, setToasts] = useState([]);
  const backOnlineTimerRef = useRef(null);

  // Track real-time browser online / offline transitions
  useEffect(() => {
    if (typeof window === "undefined") return;
    setOffline(navigator.onLine === false);

    const handleOffline = () => {
      if (backOnlineTimerRef.current) {
        window.clearTimeout(backOnlineTimerRef.current);
      }
      setBackOnline(false);
      setOffline(true);
    };

    const handleOnline = () => {
      setOffline(false);
      setBackOnline(true);
      router.refresh();
      backOnlineTimerRef.current = window.setTimeout(() => {
        setBackOnline(false);
      }, 2600);
    };

    window.addEventListener("offline", handleOffline);
    window.addEventListener("online", handleOnline);
    return () => {
      window.removeEventListener("offline", handleOffline);
      window.removeEventListener("online", handleOnline);
      if (backOnlineTimerRef.current) {
        window.clearTimeout(backOnlineTimerRef.current);
      }
    };
  }, [router]);

  // Listen for global toasts from stores, buttons, and forms
  useEffect(() => {
    const onToast = (e) => {
      const detail = e.detail;
      if (!detail?.message) return;

      setToasts((prev) => {
        // Deduplicate identical consecutive messages
        const filtered = prev.filter((t) => t.message !== detail.message);
        return [...filtered.slice(-2), detail];
      });

      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== detail.id));
      }, 3600);
    };

    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, []);

  const dismissToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  return (
    <>
      {/* Top Floating Online / Offline Status Pill */}
      {(offline || backOnline) && (
        <div
          role="status"
          aria-live="assertive"
          className="pointer-events-none fixed top-3 left-1/2 z-[95] w-max max-w-[92vw] -translate-x-1/2 px-2"
        >
          <div
            className={`pointer-events-auto inline-flex items-center gap-2 rounded-full px-3.5 py-2 text-[12.5px] font-medium shadow-lg backdrop-blur-md transition-all duration-200 ${
              offline
                ? "bg-[#111214]/95 text-white ring-1 ring-white/10"
                : "bg-[#059669] text-white"
            }`}
          >
            {offline ? (
              <>
                <WifiSlash size={15} weight="bold" className="shrink-0 text-[#F87171]" />
                <span>Offline</span>
              </>
            ) : (
              <>
                <WifiHigh size={15} weight="bold" className="shrink-0 text-white" />
                <span>Back online</span>
              </>
            )}
          </div>
        </div>
      )}

      {/* Bottom Floating Toast Stack (clears MobileDock on mobile) */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="pointer-events-none fixed bottom-24 left-1/2 z-[95] flex w-max max-w-[92vw] -translate-x-1/2 flex-col items-center gap-2 md:bottom-6"
        >
          {toasts.map((toast) => {
            const isErr = toast.variant === "error";
            const isOk = toast.variant === "success";
            return (
              <div
                key={toast.id}
                role={isErr ? "alert" : "status"}
                className="pointer-events-auto flex items-center gap-2.5 rounded-2xl bg-[#111214]/95 px-4 py-2.5 text-[13px] font-medium text-white shadow-xl ring-1 ring-white/10 backdrop-blur-md animate-rise"
              >
                {isErr ? (
                  <WarningCircle
                    size={16}
                    weight="fill"
                    className="shrink-0 text-[#F87171]"
                  />
                ) : isOk ? (
                  <CheckCircle
                    size={16}
                    weight="fill"
                    className="shrink-0 text-[#34D399]"
                  />
                ) : (
                  <Info
                    size={16}
                    weight="fill"
                    className="shrink-0 text-[#93C5FD]"
                  />
                )}
                <span className="max-w-[74vw] sm:max-w-md leading-snug">
                  {toast.message}
                </span>
                <button
                  type="button"
                  onClick={() => dismissToast(toast.id)}
                  aria-label="Dismiss notification"
                  className="ml-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-white/60 hover:bg-white/10 hover:text-white cursor-pointer"
                >
                  <X size={12} weight="bold" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
