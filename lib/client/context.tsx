"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import type { ClientConfig } from "./types";
import { getClientConfig } from "./index";
import { getCustomConfig, CUSTOM_CHANGED_EVENT } from "./custom";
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
  const activeId = sp.get("c") ?? undefined;

  // Custom (localStorage) profiles only exist on the client, so they're resolved
  // after mount. `tick` re-resolves when the editor saves/deletes a profile.
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const bump = () => setTick((t) => t + 1);
    window.addEventListener(CUSTOM_CHANGED_EVENT, bump);
    window.addEventListener("storage", bump);
    return () => {
      window.removeEventListener(CUSTOM_CHANGED_EVENT, bump);
      window.removeEventListener("storage", bump);
    };
  }, []);

  // Brand selection precedence: ?c= built-in → ?c= custom → preset.clientId →
  // server-resolved default.
  const config = useMemo(() => {
    const byParam = getClientConfig(activeId);
    if (byParam) return byParam;
    const custom = activeId && !getClientConfig(activeId) ? getCustomConfig(activeId) : undefined;
    if (custom) return custom;
    const byPreset = getClientConfig(clientIdFromPreset(sp.get("p")) ?? undefined);
    if (byPreset) return byPreset;
    return serverConfig;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, sp, serverConfig, tick]);

  // Patch the brand CSS variables on the client for the active config. We always
  // apply (rather than skip when id matches the server default) so switching back
  // from a custom profile cleanly restores the default's variables.
  useEffect(() => {
    const root = document.documentElement;
    const vars = brandVarMap(config);
    for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v);
  }, [config]);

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
