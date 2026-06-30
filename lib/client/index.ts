import type { ClientConfig } from "./types";
import { wilson } from "./wilson";

// Wilson-QR is a single-brand deployment — only Wilson Premier Properties.
const REGISTRY: Record<string, ClientConfig> = {
  wilson,
};

export function listClients(): ClientConfig[] {
  return Object.values(REGISTRY);
}

export function getClientConfig(id: string | undefined): ClientConfig | undefined {
  return id ? REGISTRY[id] : undefined;
}

/** Always returns Wilson for this deployment. */
export function resolveClientConfig(_host?: string): ClientConfig {
  return wilson;
}

export type { ClientConfig } from "./types";
