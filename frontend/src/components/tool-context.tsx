"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import { trackEvent } from "@/lib/posthog";

export type ActiveTool =
  | "compress"
  | "pdf-to-word"
  | "word-to-pdf"
  | "merge"
  | "split"
  | "pdf-to-jpg"
  | "img-to-pdf"
  | "strip-metadata";

interface ToolContextValue {
  activeTool: ActiveTool;
  setActiveTool: (tool: ActiveTool) => void;
}

const ToolContext = createContext<ToolContextValue | null>(null);

export function ActiveToolProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [activeTool, setActiveToolState] = useState<ActiveTool>("compress");
  const initialTrackedRef = useRef(false);

  useEffect(() => {
    if (initialTrackedRef.current) return;
    initialTrackedRef.current = true;
    trackEvent("tool_opened", { tool_name: "compress", source: "initial" });
  }, []);

  const setActiveTool = useCallback(
    (nextTool: ActiveTool) => {
      setActiveToolState((prev) => {
        if (prev !== nextTool) {
          trackEvent("tool_opened", { tool_name: nextTool, source: "navigation" });
        }
        return nextTool;
      });
    },
    []
  );

  return (
    <ToolContext.Provider value={{ activeTool, setActiveTool }}>
      {children}
    </ToolContext.Provider>
  );
}

export function useActiveTool(): ToolContextValue {
  const ctx = useContext(ToolContext);
  if (!ctx) {
    throw new Error("useActiveTool must be used inside ActiveToolProvider");
  }
  return ctx;
}
