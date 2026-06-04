"use client";

import { createContext, useContext, useEffect, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import type { ClientConfig } from "./types";
import { getClientConfig } from "./index";
import { brandVarMap } from "./css";
import { clientIdFromPreset } from "@/lib/preset/codec";

const ClientConfigContext = createContext<ClientConfig | null>(null);

export function ClientConfigProvider({
  config: serverConfig,
  children,
}: {
  config: ClientConfig;
  children: React.ReactNode;
}) {
  const sp = useSearchParams();

  // Brand selection precedence: ?c= → preset.clientId → server-resolved default.
  const config = useMemo(() => {
    const byParam = getClientConfig(sp.get("c") ?? undefined);
    if (byParam) return byParam;
    const byPreset = getClientConfig(
      clientIdFromPreset(sp.get("p")) ?? undefined,
    );
    if (byPreset) return byPreset;
    return serverConfig;
  }, [sp, serverConfig]);

  // When the active brand differs from the server default (a cross-brand link),
  // patch the brand CSS variables on the client. Same-brand links no-op (the
  // server already injected these), so there's no flash for the common case.
  useEffect(() => {
    if (config.id === serverConfig.id) return;
    const root = document.documentElement;
    const vars = brandVarMap(config);
    for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  }, [config, serverConfig.id]);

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
