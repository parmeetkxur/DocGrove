"use client";

import React, { createContext, useContext, useState } from "react";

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
  const [activeTool, setActiveTool] = useState<ActiveTool>("compress");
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
