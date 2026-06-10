"use client";

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";

/* ------------------------------------------------------------------ *
 * A sleek, self-contained color picker popover.
 *
 *  - SV (saturation/value) panel with a draggable thumb
 *  - rainbow hue slider
 *  - hex + R/G/B numeric inputs
 *  - native eyedropper (where the browser supports it)
 *  - brand swatches + a remembered "recent colors" strip
 *
 * Touch-first: the SV panel and hue slider use pointer events with capture so a
 * drag keeps tracking even when the finger/cursor leaves the control. The whole
 * popover is sized to fit a 320px viewport.
 * ------------------------------------------------------------------ */

type Swatch = { label: string; value: string };

type EyeDropperCtor = new () => { open: () => Promise<{ sRGBHex: string }> };

const RECENT_KEY = "qr-recent-colors";
const RECENT_MAX = 10;

export function ColorPicker({
  label,
  value,
  onChange,
  swatches = [],
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  swatches?: Swatch[];
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const popRef = useRef<HTMLDivElement>(null);
  const [drop, setDrop] = useState<"down" | "up">("down");
  const popId = useId();

  // Close on outside click / Escape.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  // Flip the popover above the trigger if there isn't room below.
  useLayoutEffect(() => {
    if (!open || !rootRef.current) return;
    const r = rootRef.current.getBoundingClientRect();
    const below = window.innerHeight - r.bottom;
    setDrop(below < 380 && r.top > below ? "up" : "down");
  }, [open]);

  return (
    <div className="relative" ref={rootRef}>
      <button
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={popId}
        onClick={() => setOpen((o) => !o)}
        className={`flex items-center gap-2.5 rounded-xl border bg-card px-2.5 py-2 text-sm transition ${
          open ? "border-accent ring-2 ring-accent/15" : "border-line hover:border-accent"
        }`}
      >
        <span
          className="h-7 w-7 shrink-0 rounded-lg ring-1 ring-black/10"
          style={{
            background:
              "linear-gradient(45deg,#0001 25%,transparent 25%,transparent 75%,#0001 75%),linear-gradient(45deg,#0001 25%,transparent 25%,transparent 75%,#0001 75%)",
            backgroundSize: "10px 10px",
            backgroundPosition: "0 0,5px 5px",
          }}
        >
          <span
            className="block h-full w-full rounded-lg"
            style={{ background: value }}
          />
        </span>
        <span className="font-mono uppercase tracking-wide text-ink">
          {value}
        </span>
        <svg
          width="12"
          height="12"
          viewBox="0 0 12 12"
          className={`ml-0.5 text-muted transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
        >
          <path
            d="M2.5 4.5 6 8l3.5-3.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open && (
        <div
          id={popId}
          role="dialog"
          aria-label={`${label} color picker`}
          ref={popRef}
          className={`absolute left-0 z-50 w-[280px] rounded-2xl border border-line bg-card p-3.5 shadow-2xl shadow-black/10 ${
            drop === "up" ? "bottom-full mb-2" : "top-full mt-2"
          }`}
        >
          <PickerBody
            value={value}
            onChange={onChange}
            swatches={swatches}
            label={label}
          />
        </div>
      )}
    </div>
  );
}

function PickerBody({
  value,
  onChange,
  swatches,
  label,
}: {
  value: string;
  onChange: (v: string) => void;
  swatches: Swatch[];
  label: string;
}) {
  // Track hue locally so it survives passing through grey (where hue is
  // mathematically undefined). The SV/hue come from the incoming hex unless we
  // are the ones who just emitted it.
  const [hsv, setHsv] = useState(() => rgbToHsv(hexToRgb(value) ?? { r: 0, g: 0, b: 0 }));
  const selfHex = useRef(value.toLowerCase());

  useEffect(() => {
    if (value.toLowerCase() === selfHex.current) return;
    const rgb = hexToRgb(value);
    if (rgb) setHsv((prev) => ({ ...rgbToHsv(rgb), h: rgb.r === rgb.g && rgb.g === rgb.b ? prev.h : rgbToHsv(rgb).h }));
  }, [value]);

  const emit = useCallback(
    (next: HSV) => {
      setHsv(next);
      const hex = rgbToHex(hsvToRgb(next));
      selfHex.current = hex.toLowerCase();
      onChange(hex);
    },
    [onChange],
  );

  const rgb = hsvToRgb(hsv);
  const hex = rgbToHex(rgb);

  const [recent, setRecent] = useState<string[]>([]);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(RECENT_KEY);
      if (raw) setRecent(JSON.parse(raw));
    } catch {
      /* ignore */
    }
  }, []);
  const remember = useCallback((color: string) => {
    setRecent((prev) => {
      const next = [color, ...prev.filter((c) => c.toLowerCase() !== color.toLowerCase())].slice(
        0,
        RECENT_MAX,
      );
      try {
        localStorage.setItem(RECENT_KEY, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      return next;
    });
  }, []);

  const setFromHex = (raw: string) => {
    const parsed = hexToRgb(raw);
    if (parsed) emit(rgbToHsv(parsed));
  };

  const hasEyeDropper =
    typeof window !== "undefined" && "EyeDropper" in window;
  const pickEyeDropper = async () => {
    try {
      const Ctor = (window as unknown as { EyeDropper: EyeDropperCtor }).EyeDropper;
      const res = await new Ctor().open();
      setFromHex(res.sRGBHex);
      remember(res.sRGBHex);
    } catch {
      /* user cancelled */
    }
  };

  return (
    <div className="space-y-3">
      <SVPanel hsv={hsv} onChange={emit} onCommit={() => remember(rgbToHex(hsvToRgb(hsv)))} />
      <HueSlider hue={hsv.h} onChange={(h) => emit({ ...hsv, h })} />

      <div className="flex items-center gap-2">
        {hasEyeDropper && (
          <button
            type="button"
            onClick={pickEyeDropper}
            title="Pick a color from the screen"
            aria-label="Eyedropper"
            className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-line text-ink transition hover:border-accent hover:text-accent"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
              <path
                d="M18.5 2.5a2.12 2.12 0 0 1 3 3L13 14l-4 1 1-4 8.5-8.5Z"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="m13 5 6 6M11 15l-7.5 7.5"
                stroke="currentColor"
                strokeWidth="1.6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        )}
        <div className="flex flex-1 items-center rounded-lg border border-line bg-subtle px-2 focus-within:border-accent">
          <span className="text-sm text-muted">#</span>
          <input
            value={hex.replace("#", "").toUpperCase()}
            onChange={(e) => setFromHex("#" + e.target.value)}
            onBlur={() => remember(hex)}
            spellCheck={false}
            maxLength={6}
            aria-label={`${label} hex value`}
            className="w-full bg-transparent px-1 py-1.5 font-mono text-base uppercase tracking-wide text-ink outline-none"
          />
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {(["r", "g", "b"] as const).map((ch) => (
          <label key={ch} className="flex items-center gap-1 rounded-lg border border-line bg-subtle px-2 py-1 focus-within:border-accent">
            <span className="text-[10px] font-semibold uppercase text-muted">{ch}</span>
            <input
              type="number"
              min={0}
              max={255}
              value={rgb[ch]}
              onChange={(e) => {
                const n = Math.max(0, Math.min(255, parseInt(e.target.value || "0", 10)));
                emit(rgbToHsv({ ...rgb, [ch]: n }));
              }}
              onBlur={() => remember(hex)}
              className="w-full bg-transparent py-0.5 text-base tabular-nums text-ink outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
            />
          </label>
        ))}
      </div>

      {swatches.length > 0 && (
        <Strip
          title="Brand"
          colors={swatches.map((s) => s.value)}
          current={hex}
          onPick={(c) => {
            setFromHex(c);
            remember(c);
          }}
        />
      )}
      {recent.length > 0 && (
        <Strip
          title="Recent"
          colors={recent}
          current={hex}
          onPick={(c) => setFromHex(c)}
        />
      )}
    </div>
  );
}

function Strip({
  title,
  colors,
  current,
  onPick,
}: {
  title: string;
  colors: string[];
  current: string;
  onPick: (c: string) => void;
}) {
  return (
    <div>
      <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-soft">
        {title}
      </p>
      <div className="flex flex-wrap gap-1.5">
        {colors.map((c, i) => (
          <button
            key={`${c}-${i}`}
            type="button"
            aria-label={c}
            title={c}
            onClick={() => onPick(c)}
            className={`h-6 w-6 rounded-md ring-1 transition ${
              current.toLowerCase() === c.toLowerCase()
                ? "ring-2 ring-ink ring-offset-1 ring-offset-card"
                : "ring-black/10 hover:scale-110"
            }`}
            style={{ background: c }}
          />
        ))}
      </div>
    </div>
  );
}

/* -------- saturation / value panel -------- */

function SVPanel({
  hsv,
  onChange,
  onCommit,
}: {
  hsv: HSV;
  onChange: (hsv: HSV) => void;
  onCommit: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const apply = (clientX: number, clientY: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const s = clamp01((clientX - r.left) / r.width);
    const v = clamp01(1 - (clientY - r.top) / r.height);
    onChange({ ...hsv, s, v });
  };

  return (
    <div
      ref={ref}
      role="slider"
      aria-label="Saturation and brightness"
      aria-valuetext={`saturation ${Math.round(hsv.s * 100)}%, brightness ${Math.round(hsv.v * 100)}%`}
      tabIndex={0}
      className="relative h-36 w-full cursor-crosshair touch-none rounded-xl"
      style={{
        background: `linear-gradient(to top, #000, transparent), linear-gradient(to right, #fff, transparent), hsl(${hsv.h} 100% 50%)`,
      }}
      onPointerDown={(e) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        apply(e.clientX, e.clientY);
      }}
      onPointerMove={(e) => {
        if (dragging.current) apply(e.clientX, e.clientY);
      }}
      onPointerUp={(e) => {
        dragging.current = false;
        e.currentTarget.releasePointerCapture(e.pointerId);
        onCommit();
      }}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 0.1 : 0.02;
        if (e.key === "ArrowLeft") onChange({ ...hsv, s: clamp01(hsv.s - step) });
        else if (e.key === "ArrowRight") onChange({ ...hsv, s: clamp01(hsv.s + step) });
        else if (e.key === "ArrowUp") onChange({ ...hsv, v: clamp01(hsv.v + step) });
        else if (e.key === "ArrowDown") onChange({ ...hsv, v: clamp01(hsv.v - step) });
        else return;
        e.preventDefault();
      }}
    >
      <span
        className="pointer-events-none absolute h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.4)]"
        style={{
          left: `${hsv.s * 100}%`,
          top: `${(1 - hsv.v) * 100}%`,
          background: rgbToHex(hsvToRgb(hsv)),
        }}
      />
    </div>
  );
}

/* -------- hue slider -------- */

function HueSlider({
  hue,
  onChange,
}: {
  hue: number;
  onChange: (h: number) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);

  const apply = (clientX: number) => {
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    onChange(Math.round(clamp01((clientX - r.left) / r.width) * 360));
  };

  return (
    <div
      ref={ref}
      role="slider"
      aria-label="Hue"
      aria-valuemin={0}
      aria-valuemax={360}
      aria-valuenow={Math.round(hue)}
      tabIndex={0}
      className="relative h-4 w-full cursor-pointer touch-none rounded-full"
      style={{
        background:
          "linear-gradient(to right,#f00 0%,#ff0 17%,#0f0 33%,#0ff 50%,#00f 67%,#f0f 83%,#f00 100%)",
      }}
      onPointerDown={(e) => {
        dragging.current = true;
        e.currentTarget.setPointerCapture(e.pointerId);
        apply(e.clientX);
      }}
      onPointerMove={(e) => {
        if (dragging.current) apply(e.clientX);
      }}
      onPointerUp={(e) => {
        dragging.current = false;
        e.currentTarget.releasePointerCapture(e.pointerId);
      }}
      onKeyDown={(e) => {
        const step = e.shiftKey ? 10 : 2;
        if (e.key === "ArrowLeft") onChange((hue - step + 360) % 360);
        else if (e.key === "ArrowRight") onChange((hue + step) % 360);
        else return;
        e.preventDefault();
      }}
    >
      <span
        className="pointer-events-none absolute top-1/2 h-5 w-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow-[0_0_0_1px_rgba(0,0,0,0.3)]"
        style={{ left: `${(hue / 360) * 100}%`, background: `hsl(${hue} 100% 50%)` }}
      />
    </div>
  );
}

/* -------- color math -------- */

type RGB = { r: number; g: number; b: number };
type HSV = { h: number; s: number; v: number };

const clamp01 = (n: number) => Math.max(0, Math.min(1, n));

function hexToRgb(hex: string): RGB | null {
  let h = hex.trim().replace(/^#/, "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

function rgbToHex({ r, g, b }: RGB): string {
  const to = (n: number) => Math.round(clamp01(n / 255) * 255).toString(16).padStart(2, "0");
  return `#${to(r)}${to(g)}${to(b)}`;
}

function rgbToHsv({ r, g, b }: RGB): HSV {
  const rn = r / 255,
    gn = g / 255,
    bn = b / 255;
  const max = Math.max(rn, gn, bn),
    min = Math.min(rn, gn, bn);
  const d = max - min;
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h = Math.round(h * 60);
    if (h < 0) h += 360;
  }
  return { h, s: max === 0 ? 0 : d / max, v: max };
}

function hsvToRgb({ h, s, v }: HSV): RGB {
  const c = v * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = v - c;
  let r = 0,
    g = 0,
    b = 0;
  if (h < 60) [r, g, b] = [c, x, 0];
  else if (h < 120) [r, g, b] = [x, c, 0];
  else if (h < 180) [r, g, b] = [0, c, x];
  else if (h < 240) [r, g, b] = [0, x, c];
  else if (h < 300) [r, g, b] = [x, 0, c];
  else [r, g, b] = [c, 0, x];
  return {
    r: Math.round((r + m) * 255),
    g: Math.round((g + m) * 255),
    b: Math.round((b + m) * 255),
  };
}
