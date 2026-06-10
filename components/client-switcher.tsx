"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { listClients } from "@/lib/client";
import { useClientConfig } from "@/lib/client/context";
import { CUSTOM_CHANGED_EVENT, listCustomConfigs } from "@/lib/client/custom";
import type { ClientConfig } from "@/lib/client/types";

/**
 * Header pill switcher for hopping between brand profiles — built-in clients
 * plus any custom profiles saved in this browser. Switching just sets `?c=<id>`,
 * which the ClientConfigProvider reads to rebrand the studio live.
 */
export function ClientSwitcher() {
  const builtIns = listClients();
  const active = useClientConfig();
  const router = useRouter();
  const pathname = usePathname();

  // Custom profiles live in localStorage, so they load after mount (and reload
  // when the editor saves/deletes one) to avoid hydration drift.
  const [custom, setCustom] = useState<ClientConfig[]>([]);
  useEffect(() => {
    const refresh = () => setCustom(listCustomConfigs());
    refresh();
    window.addEventListener(CUSTOM_CHANGED_EVENT, refresh);
    window.addEventListener("storage", refresh);
    return () => {
      window.removeEventListener(CUSTOM_CHANGED_EVENT, refresh);
      window.removeEventListener("storage", refresh);
    };
  }, []);

  const clients = [...builtIns, ...custom];
  if (clients.length < 2) return null;

  return (
    <div
      role="group"
      aria-label="Switch brand profile"
      className="flex items-center gap-1 rounded-full border border-header-fg/15 bg-header-fg/5 p-1"
    >
      {clients.map((c) => {
        const isActive = c.id === active.id;
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={isActive}
            onClick={() => router.push(`${pathname}?c=${c.id}`, { scroll: false })}
            className={`flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium transition ${
              isActive
                ? "bg-header-fg text-header shadow-sm"
                : "text-header-fg/70 hover:bg-header-fg/10 hover:text-header-fg"
            }`}
          >
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-black/20"
              style={{ background: c.palette.accent }}
            />
            <span className="whitespace-nowrap">{c.brandName}</span>
          </button>
        );
      })}
    </div>
  );
}
