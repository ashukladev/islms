"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { AnanyaCallbackWidget } from "./ananya-callback-widget";

export const OPEN_CALLBACK_WIDGET_EVENT = "incepto:open-callback-widget";

export function dispatchOpenCallbackWidget(): void {
  if (typeof window === "undefined") {
    return;
  }
  window.dispatchEvent(new CustomEvent(OPEN_CALLBACK_WIDGET_EVENT));
}

export interface CallbackWidgetContextValue {
  isOpen: boolean;
  openWidget: () => void;
  closeWidget: () => void;
  toggleWidget: () => void;
}

const CallbackWidgetContext = createContext<CallbackWidgetContextValue | null>(
  null,
);

export function CallbackWidgetProvider({ children }: { children: ReactNode }) {
  const [isOpen, setIsOpen] = useState(false);

  const openWidget = useCallback(() => setIsOpen(true), []);
  const closeWidget = useCallback(() => setIsOpen(false), []);
  const toggleWidget = useCallback(() => setIsOpen((prev) => !prev), []);

  useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener(OPEN_CALLBACK_WIDGET_EVENT, handleOpen);
    return () => {
      window.removeEventListener(OPEN_CALLBACK_WIDGET_EVENT, handleOpen);
    };
  }, []);

  const value = useMemo<CallbackWidgetContextValue>(
    () => ({ isOpen, openWidget, closeWidget, toggleWidget }),
    [isOpen, openWidget, closeWidget, toggleWidget],
  );

  return (
    <CallbackWidgetContext.Provider value={value}>
      {children}
      <AnanyaCallbackWidget />
    </CallbackWidgetContext.Provider>
  );
}

export function useCallbackWidget(): CallbackWidgetContextValue {
  const context = useContext(CallbackWidgetContext);
  if (!context) {
    throw new Error(
      "useCallbackWidget must be used within a CallbackWidgetProvider.",
    );
  }
  return context;
}
