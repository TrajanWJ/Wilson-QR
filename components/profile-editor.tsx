"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { ColorPicker } from "@/components/color-picker";
import { useClientConfig } from "@/lib/client/context";
import {
  blankDraft,
  CustomProfileDraft,
  deleteDraft,
  draftFromConfig,
  FONT_PAIRS,
  imageFileToDataUrl,
  loadDrafts,
  parseDraft,
  serializeDraft,
  upsertDraft,
  withGeneratedAssets,
} from "@/lib/client/custom";

/**
 * A minimal popup for creating, editing, and saving custom brand profiles.
 * Profiles persist to localStorage and immediately appear in the header
 * switcher. Everything here is brand-agnostic; it builds CustomProfileDrafts
 * that lib/client/custom.ts expands into full ClientConfigs.
 */
export function ProfileEditor() {
  const [open, setOpen] = useState(false);
  const [view, setView] = useState<"list" | "form">("list");
  const [draft, setDraft] = useState<CustomProfileDraft | null>(null);
  const [drafts, setDrafts] = useState<CustomProfileDraft[]>([]);
  const router = useRouter();
  const pathname = usePathname();
  const activeCfg = useClientConfig();
  const importRef = useRef<HTMLInputElement>(null);

  const refresh = () => setDrafts(loadDrafts());

  useEffect(() => {
    if (open) refresh();
  }, [open]);

  // Lock body scroll + Escape-to-close while the modal is open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const startNew = () => {
    setDraft(blankDraft());
    setView("form");
  };
  const startEdit = (d: CustomProfileDraft) => {
    setDraft({ ...d });
    setView("form");
  };
  const duplicateActive = () => {
    setDraft(draftFromConfig(activeCfg));
    setView("form");
  };

  const importFromFile = async (file: File) => {
    const text = await file.text();
    const parsed = parseDraft(text);
    if (!parsed) {
      alert("That file isn't a valid Trajan-QR profile.");
      return;
    }
    upsertDraft(parsed);
    refresh();
    setDraft(parsed);
    setView("form");
  };

  const exportCurrent = async () => {
    if (!draft) return;
    const json = serializeDraft(withGeneratedAssets(draft));
    const name = `${(draft.brandName || "profile").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "profile"}.json`;
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = name;
    a.click();
    URL.revokeObjectURL(url);
    try {
      await navigator.clipboard.writeText(json);
    } catch {
      /* clipboard may be unavailable */
    }
  };

  const save = (andUse: boolean) => {
    if (!draft) return;
    const finished = withGeneratedAssets(draft);
    upsertDraft(finished);
    refresh();
    if (andUse) {
      router.push(`${pathname}?c=${finished.id}`, { scroll: false });
      setOpen(false);
    } else {
      setView("list");
    }
  };

  const remove = (id: string) => {
    deleteDraft(id);
    refresh();
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setView("list");
          setOpen(true);
        }}
        className="flex items-center gap-1.5 rounded-full border border-header-fg/20 px-3 py-1.5 text-sm font-medium text-header-fg/80 transition hover:border-header-fg/50 hover:text-header-fg"
        aria-haspopup="dialog"
      >
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden>
          <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        <span className="hidden sm:inline">Profiles</span>
      </button>

      <input
        ref={importRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) importFromFile(file);
          e.target.value = "";
        }}
      />

      {open && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-black/50 p-0 backdrop-blur-sm sm:items-center sm:p-4"
          onClick={(e) => e.target === e.currentTarget && setOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Brand profiles"
            className="flex max-h-[92vh] w-full max-w-lg flex-col overflow-hidden rounded-t-2xl bg-card text-ink shadow-2xl ring-1 ring-line sm:rounded-2xl"
          >
            <div className="flex items-center justify-between border-b border-line-soft px-5 py-4">
              <div>
                <p className="brand-overline">Brand profiles</p>
                <h2 className="font-serif text-lg">
                  {view === "list" ? "Your saved profiles" : draft?.id && drafts.some((d) => d.id === draft.id) ? "Edit profile" : "New profile"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-chip hover:text-ink"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
                  <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                </svg>
              </button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">
              {view === "list" ? (
                <ListView
                  drafts={drafts}
                  onNew={startNew}
                  onEdit={startEdit}
                  onDelete={remove}
                  onDuplicate={duplicateActive}
                  onImport={() => importRef.current?.click()}
                />
              ) : (
                draft && <FormView draft={draft} setDraft={setDraft} />
              )}
            </div>

            {view === "form" && draft && (
              <div className="flex items-center gap-2 border-t border-line-soft px-5 py-3.5">
                <button
                  type="button"
                  onClick={() => setView("list")}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:text-ink"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={exportCurrent}
                  title="Download this profile as JSON (also copied to clipboard)"
                  className="rounded-lg px-3 py-2 text-sm font-medium text-muted transition hover:text-ink"
                >
                  Export
                </button>
                <div className="ml-auto flex gap-2">
                  <button
                    type="button"
                    onClick={() => save(false)}
                    disabled={!draft.brandName.trim()}
                    className="rounded-lg px-4 py-2 text-sm font-semibold text-ink ring-1 ring-line transition hover:ring-accent disabled:opacity-40"
                  >
                    Save
                  </button>
                  <button
                    type="button"
                    onClick={() => save(true)}
                    disabled={!draft.brandName.trim()}
                    className="rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:opacity-40"
                  >
                    Save &amp; use
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
}

/* ---------------- list view ---------------- */

function ListView({
  drafts,
  onNew,
  onEdit,
  onDelete,
  onDuplicate,
  onImport,
}: {
  drafts: CustomProfileDraft[];
  onNew: () => void;
  onEdit: (d: CustomProfileDraft) => void;
  onDelete: (id: string) => void;
  onDuplicate: () => void;
  onImport: () => void;
}) {
  return (
    <div className="space-y-3">
      {drafts.length === 0 && (
        <p className="rounded-xl bg-subtle px-4 py-6 text-center text-sm text-muted">
          No custom profiles yet. Create one to add your own logo, colors, and
          typeface — it&apos;s saved in this browser and appears in the switcher.
        </p>
      )}
      {drafts.map((d) => (
        <div
          key={d.id}
          className="flex items-center gap-3 rounded-xl border border-line-soft bg-subtle px-3 py-2.5"
        >
          <span
            className="h-9 w-9 shrink-0 overflow-hidden rounded-lg ring-1 ring-line"
            style={{ background: d.colors.surface }}
          >
            {d.assets.mark && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={d.assets.mark} alt="" className="h-full w-full object-contain p-1" />
            )}
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ink">{d.brandName || "Untitled"}</p>
            <div className="mt-1 flex gap-1">
              {[d.colors.accent, d.colors.ink, d.colors.secondary].map((c, i) => (
                <span key={i} className="h-3 w-3 rounded-full ring-1 ring-black/10" style={{ background: c }} />
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onEdit(d)}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-ink ring-1 ring-line transition hover:ring-accent"
          >
            Edit
          </button>
          <button
            type="button"
            onClick={() => onDelete(d.id)}
            aria-label={`Delete ${d.brandName}`}
            className="grid h-8 w-8 place-items-center rounded-lg text-muted transition hover:bg-chip hover:text-[#b04a3a]"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path
                d="M4 7h16M9 7V5h6v2m-8 0 1 12h8l1-12"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      ))}
      <button
        type="button"
        onClick={onNew}
        className="flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-line py-3 text-sm font-semibold text-accent transition hover:border-accent hover:bg-accent/5"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
          <path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
        </svg>
        New profile
      </button>
      <div className="flex gap-2">
        <button
          type="button"
          onClick={onDuplicate}
          className="flex-1 rounded-xl border border-line-soft py-2.5 text-sm font-medium text-ink transition hover:border-accent"
        >
          Duplicate current brand
        </button>
        <button
          type="button"
          onClick={onImport}
          className="flex-1 rounded-xl border border-line-soft py-2.5 text-sm font-medium text-ink transition hover:border-accent"
        >
          Import JSON
        </button>
      </div>
    </div>
  );
}

/* ---------------- form view ---------------- */

function FormView({
  draft,
  setDraft,
}: {
  draft: CustomProfileDraft;
  setDraft: (d: CustomProfileDraft) => void;
}) {
  const set = (patch: Partial<CustomProfileDraft>) => setDraft({ ...draft, ...patch });
  const setColor = (k: keyof CustomProfileDraft["colors"], v: string) =>
    setDraft({ ...draft, colors: { ...draft.colors, [k]: v } });

  const brandSwatches = [
    { label: "Accent", value: draft.colors.accent },
    { label: "Ink", value: draft.colors.ink },
    { label: "Surface", value: draft.colors.surface },
    { label: "Secondary", value: draft.colors.secondary },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="field-label">Brand name</label>
          <input
            className="field-input"
            value={draft.brandName}
            placeholder="Acme Studio"
            onChange={(e) => set({ brandName: e.target.value })}
          />
        </div>
        <div>
          <label className="field-label">Studio title</label>
          <input
            className="field-input"
            value={draft.studioTitle}
            placeholder="QR Studio"
            onChange={(e) => set({ studioTitle: e.target.value })}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="field-label">Theme</label>
          <div className="flex gap-2">
            {(["light", "dark"] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => set({ theme: t })}
                className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium capitalize transition ${
                  draft.theme === t
                    ? "bg-strong text-on-strong"
                    : "bg-chip text-ink ring-1 ring-line-soft hover:ring-accent"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <div>
          <label className="field-label">Typeface</label>
          <select
            className="field-input"
            value={draft.fontId}
            onChange={(e) => set({ fontId: e.target.value })}
          >
            {Object.entries(FONT_PAIRS).map(([id, p]) => (
              <option key={id} value={id}>
                {p.label} — {p.serif.family} / {p.sans.family}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="field-label">Colors</label>
        <div className="grid grid-cols-2 gap-3">
          <LabeledPicker label="Accent" value={draft.colors.accent} onChange={(v) => setColor("accent", v)} swatches={brandSwatches} />
          <LabeledPicker label="Ink / text" value={draft.colors.ink} onChange={(v) => setColor("ink", v)} swatches={brandSwatches} />
          <LabeledPicker label="Surface / bg" value={draft.colors.surface} onChange={(v) => setColor("surface", v)} swatches={brandSwatches} />
          <LabeledPicker label="Secondary" value={draft.colors.secondary} onChange={(v) => setColor("secondary", v)} swatches={brandSwatches} />
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ImageField
          label="Logo mark"
          hint="Header + QR centre. PNG with transparency works best."
          value={draft.assets.mark}
          onPick={async (file) => {
            const url = await imageFileToDataUrl(file, 512);
            set({ assets: { ...draft.assets, mark: url, markUploaded: true } });
          }}
          onClear={() => set({ assets: { ...draft.assets, mark: undefined, markUploaded: false } })}
        />
        <ImageField
          label="Wordmark (optional)"
          hint="Shown on the branded card. Falls back to the brand name."
          value={draft.assets.wordmarkLight}
          onPick={async (file) => {
            const url = await imageFileToDataUrl(file, 800);
            set({
              assets: {
                ...draft.assets,
                wordmarkLight: url,
                wordmarkDark: url,
                wordmarkUploaded: true,
              },
            });
          }}
          onClear={() =>
            set({
              assets: {
                ...draft.assets,
                wordmarkLight: undefined,
                wordmarkDark: undefined,
                wordmarkUploaded: false,
              },
            })
          }
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className="field-label">Default URL</label>
          <input
            className="field-input"
            value={draft.content.primaryUrl}
            placeholder="acme.com"
            onChange={(e) => set({ content: { ...draft.content, primaryUrl: e.target.value } })}
          />
        </div>
        <div>
          <label className="field-label">Card caption</label>
          <input
            className="field-input"
            value={draft.content.cardCaption}
            placeholder="Scan to connect"
            onChange={(e) => set({ content: { ...draft.content, cardCaption: e.target.value } })}
          />
        </div>
      </div>
    </div>
  );
}

function LabeledPicker({
  label,
  value,
  onChange,
  swatches,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  swatches: { label: string; value: string }[];
}) {
  return (
    <div>
      <p className="mb-1 text-[0.7rem] font-medium text-muted">{label}</p>
      <ColorPicker label={label} value={value} onChange={onChange} swatches={swatches} />
    </div>
  );
}

function ImageField({
  label,
  hint,
  value,
  onPick,
  onClear,
}: {
  label: string;
  hint: string;
  value?: string;
  onPick: (file: File) => void;
  onClear: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  return (
    <div>
      <label className="field-label">{label}</label>
      <div className="flex items-center gap-3 rounded-xl border border-line bg-subtle p-2.5">
        <span className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-card ring-1 ring-line-soft">
          {value ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={value} alt="" className="h-full w-full object-contain p-1" />
          ) : (
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" className="text-muted-soft">
              <path
                d="M4 16l4-4 3 3 4-5 5 6M4 5h16v14H4z"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="rounded-lg px-2.5 py-1 text-sm font-medium text-ink ring-1 ring-line transition hover:ring-accent"
            >
              {value ? "Replace" : "Upload"}
            </button>
            {value && (
              <button
                type="button"
                onClick={onClear}
                className="rounded-lg px-2.5 py-1 text-sm font-medium text-muted transition hover:text-[#b04a3a]"
              >
                Remove
              </button>
            )}
          </div>
          <p className="mt-1 line-clamp-2 text-[0.7rem] text-muted">{hint}</p>
        </div>
        <input
          ref={inputRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onPick(file);
            e.target.value = "";
          }}
        />
      </div>
    </div>
  );
}
