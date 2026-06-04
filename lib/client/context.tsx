"use client";

import { createContext, useContext } from "react";
import type { ClientConfig } from "./types";

const ClientConfigContext = createContext<ClientConfig | null>(null);

export function ClientConfigProvider({
  config,
  children,
}: {
  config: ClientConfig;
  children: React.ReactNode;
}) {
  return (
    <ClientConfigContext.Provider value={config}>
      {children}
    </ClientConfigContext.Provider>
  );
}

export function useClientConfig(): ClientConfig {
  const ctx = useContext(ClientConfigContext);
  if (!ctx) {
    throw new Error("useClientConfig must be used within a ClientConfigProvider");
  }
  return ctx;
}
