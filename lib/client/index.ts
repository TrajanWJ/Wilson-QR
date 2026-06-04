import type { ClientConfig } from "./types";
import { wilson } from "./wilson";
import { letmescale } from "./letmescale";

// Register every client here. The active one is chosen per-deploy via
// NEXT_PUBLIC_CLIENT_ID, with an optional host fallback for future multi-tenant.
const REGISTRY: Record<string, ClientConfig> = {
  wilson,
  letmescale,
};

export function listClients(): ClientConfig[] {
  return Object.values(REGISTRY);
}

export function getClientConfig(id: string | undefined): ClientConfig | undefined {
  return id ? REGISTRY[id] : undefined;
}

/** Server-side selection: env var wins, then host match, then safe default. */
export function resolveClientConfig(host?: string): ClientConfig {
  const byEnv = process.env.NEXT_PUBLIC_CLIENT_ID;
  if (byEnv && REGISTRY[byEnv]) return REGISTRY[byEnv];
  if (host) {
    const hit = Object.values(REGISTRY).find((c) =>
      c.domains.some((d) => host === d || host.endsWith(`.${d}`)),
    );
    if (hit) return hit;
  }
  return wilson;
}

export type { ClientConfig } from "./types";
