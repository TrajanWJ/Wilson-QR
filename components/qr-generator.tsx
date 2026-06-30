"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useClientConfig } from "@/lib/client/context";
import { ColorPicker } from "@/components/color-picker";
import type { CardBackground } from "@/lib/client/types";
import {
  ContentMode,
  encodeRaw,
  encodeUrl,
  encodeVCard,
  encodeWifi,
  RawInput,
  UrlInput,
  VCardInput,
  WifiInput,
} from "@/lib/encode";
import { decodePreset, encodePreset } from "@/lib/preset/codec";
import { PRESET_VERSION, type Preset } from "@/lib/preset/schema";

// qr-code-styling touches `window`, so it is imported lazily on the client.
type QRInstance = {
  append: (el: HTMLElement) => void;
  update: (opts: Record<string, unknown>) => void;
  download: (opts: { name: string; extension: "png" | "svg" }) => void;
  getRawData: (ext: "png" | "svg") => Promise<Blob | null>;
};

const DOT_STYLES = [
  { id: "rounded", label: "Rounded" },
  { id: "dots", label: "Dots" },
  { id: "classy-rounded", label: "Classy" },
  { id: "square", label: "Square" },
] as const;

const CORNER_STYLES = [
  { id: "extra-rounded", label: "Rounded" },
  { id: "dot", label: "Dot" },
  { id: "square", label: "Square" },
] as const;

const MODE_LABELS: Record<ContentMode, string> = {
  url: "Link / URL",
  wifi: "WiFi",
  vcard: "Contact",
  raw: "Data (advanced)",
};

const CORE_SIZE = 1000; // internal render resolution; preview is scaled with CSS

export default function QrGenerator() {
  const cfg = useClientConfig();
  const d = cfg.qrDefaults;

  // Swatches & logo colors derived from the active brand palette.
  const swatches = useMemo(() => {
    const raw = [
      { label: "Accent", value: cfg.palette.accent as string },
      { label: "Ink", value: cfg.palette.ink as string },
      { label: "Secondary", value: cfg.palette.secondary as string },
      ...(cfg.palette.extras ?? []).map((e) => ({
        label: e.label,
        value: e.value as string,
      })),
    ];
    const seen = new Set<string>();
    return raw.filter((s) => {
      const k = s.value.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [cfg]);
  const logoColors = useMemo(() => {
    const raw = [
      { id: "ink", label: "Ink", value: cfg.palette.ink as string },
      { id: "accent", label: "Accent", value: cfg.palette.accent as string },
      { id: "secondary", label: "Secondary", value: cfg.palette.secondary as string },
      ...(cfg.palette.extras ?? []).map((e) => ({ ...e, value: e.value as string })),
      // Offer white only when the brand ink isn't already a light color
      // (avoids a redundant near-white swatch on dark themes).
      ...(isDark(cfg.palette.ink)
        ? [{ id: "white", label: "White", value: "#FFFFFF" }]
        : []),
    ];
    const seen = new Set<string>();
    return raw.filter((c) => {
      const k = c.value.toLowerCase();
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }, [cfg]);

  // A shared preset (?p=) seeds the initial UI state, falling back to the
  // client's defaults. Decoded once on mount.
  const sp = useSearchParams();
  const pathname = usePathname();
  const presetParam = sp.get("p");
  const initial = useMemo(() => decodePreset(presetParam), [presetParam]);
  const ip = initial.ok ? initial.preset : null;
  const validCardBg = (id?: string) =>
    id && cfg.cardBackgrounds.some((c) => c.id === id)
      ? id
      : cfg.cardBackgrounds[0]?.id ?? "linen";

  const [mode, setMode] = useState<ContentMode>(
    ip && cfg.enabledModes.includes(ip.mode)
      ? ip.mode
      : cfg.enabledModes[0] ?? "url",
  );

  const [urlInput, setUrlInput] = useState<UrlInput>({
    url: ip?.content.url ?? cfg.content.primaryUrl,
  });
  const [wifiInput, setWifiInput] = useState<WifiInput>(
    ip?.content.wifi ?? {
      ssid: "",
      password: "",
      encryption: "WPA",
      hidden: false,
    },
  );
  const [vcardInput, setVcardInput] = useState<VCardInput>(
    ip?.content.vcard ?? {
      firstName: "",
      lastName: "",
      org: cfg.content.orgName,
      title: "",
      phone: "",
      email: "",
      url: cfg.content.primaryUrl,
    },
  );
  const [rawInput, setRawInput] = useState<RawInput>({
    data: ip?.content.raw ?? "",
  });

  // Style
  const [dotColor, setDotColor] = useState<string>(ip?.style.dotColor ?? d.dotColor);
  const [eyeColor, setEyeColor] = useState<string>(ip?.style.eyeColor ?? d.eyeColor);
  const [bgColor, setBgColor] = useState<string>(ip?.style.bgColor ?? d.bgColor);
  const [transparentBg, setTransparentBg] = useState(
    ip?.style.transparentBg ?? false,
  );
  const [dotStyle, setDotStyle] = useState<(typeof DOT_STYLES)[number]["id"]>(
    ip?.style.dotStyle ?? d.dotStyle,
  );
  const [cornerStyle, setCornerStyle] = useState<
    (typeof CORNER_STYLES)[number]["id"]
  >(ip?.style.cornerStyle ?? d.cornerStyle);

  // Center logo
  const [logoEnabled, setLogoEnabled] = useState(ip?.logo.enabled ?? d.logoEnabled);
  const [logoTint, setLogoTint] = useState<string>(ip?.logo.tint ?? d.logoTint);
  const [logoSize, setLogoSize] = useState(ip?.logo.size ?? d.logoSize);
  const [logoDataUrl, setLogoDataUrl] = useState<string | undefined>(undefined);

  // Branded card
  const [cardEnabled, setCardEnabled] = useState(ip?.card.enabled ?? false);
  const [cardBgId, setCardBgId] = useState<string>(validCardBg(ip?.card.bgId));
  const [cardWordmark, setCardWordmark] = useState(ip?.card.wordmark ?? true);
  const [cardCaption, setCardCaption] = useState(
    ip?.card.caption ?? cfg.content.cardCaption,
  );

  // Share-preset UI state
  const [copied, setCopied] = useState(false);

  // When the active brand changes (via the header switcher / ?c=), re-seed the
  // style, logo, and card controls from the new brand's defaults so the QR
  // actually adopts that brand. Content the user typed is left untouched. The
  // ref guard skips the initial mount (which is already seeded above, including
  // any shared ?p= preset).
  const lastBrandId = useRef(cfg.id);
  useEffect(() => {
    if (lastBrandId.current === cfg.id) return;
    lastBrandId.current = cfg.id;
    const nd = cfg.qrDefaults;
    setDotColor(nd.dotColor);
    setEyeColor(nd.eyeColor);
    setBgColor(nd.bgColor);
    setTransparentBg(false);
    setDotStyle(nd.dotStyle);
    setCornerStyle(nd.cornerStyle);
    setLogoEnabled(nd.logoEnabled);
    setLogoTint(nd.logoTint);
    setLogoSize(nd.logoSize);
    setCardBgId(cfg.cardBackgrounds[0]?.id ?? "linen");
    setCardCaption(cfg.content.cardCaption);
    setMode((m) => (cfg.enabledModes.includes(m) ? m : cfg.enabledModes[0] ?? "url"));
  }, [cfg]);

  const containerRef = useRef<HTMLDivElement>(null);
  const cardCanvasRef = useRef<HTMLCanvasElement>(null);
  const instanceRef = useRef<QRInstance | null>(null);
  const ctorRef = useRef<((opts: Record<string, unknown>) => QRInstance) | null>(
    null,
  );
  const [ready, setReady] = useState(false);

  const data = useMemo(() => {
    switch (mode) {
      case "url":
        return encodeUrl(urlInput);
      case "wifi":
        return encodeWifi(wifiInput);
      case "vcard":
        return encodeVCard(vcardInput);
      case "raw":
        return encodeRaw(rawInput);
    }
  }, [mode, urlInput, wifiInput, vcardInput, rawInput]);

  const effectiveBg = transparentBg ? "rgba(0,0,0,0)" : bgColor;

  const options = useMemo(
    () => ({
      width: CORE_SIZE,
      height: CORE_SIZE,
      type: "canvas" as const,
      data: data || " ",
      margin: 14,
      qrOptions: { errorCorrectionLevel: "H" as const },
      dotsOptions: { color: dotColor, type: dotStyle },
      cornersSquareOptions: { color: eyeColor, type: cornerStyle },
      cornersDotOptions: { color: eyeColor, type: "dot" as const },
      backgroundOptions: { color: effectiveBg },
      image: logoEnabled ? logoDataUrl : undefined,
      imageOptions: {
        crossOrigin: "anonymous",
        margin: 6,
        imageSize: logoSize,
        hideBackgroundDots: true,
      },
    }),
    [
      data,
      dotColor,
      eyeColor,
      effectiveBg,
      dotStyle,
      cornerStyle,
      logoEnabled,
      logoDataUrl,
      logoSize,
    ],
  );

  // Tint the center mark to the chosen brand color (canvas mask), or use the
  // original full-color icon. Recomputes whenever the colour or toggle changes.
  useEffect(() => {
    let cancelled = false;
    if (!logoEnabled) {
      setLogoDataUrl(undefined);
      return;
    }
    if (logoTint === "original") {
      setLogoDataUrl(cfg.logos.iconColor);
      return;
    }
    const color =
      logoColors.find((c) => c.id === logoTint)?.value ?? cfg.palette.ink;
    tintImage(cfg.logos.iconMask, color).then((url) => {
      if (!cancelled) setLogoDataUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [logoEnabled, logoTint, cfg, logoColors]);

  // Load the library once.
  useEffect(() => {
    let cancelled = false;
    import("qr-code-styling").then((mod) => {
      if (cancelled) return;
      const QRCodeStyling = mod.default;
      ctorRef.current = (opts) =>
        new QRCodeStyling(opts) as unknown as QRInstance;
      setReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // (Re)build the QR whenever options change. Recreating avoids update() quirks
  // when toggling the center logo on and off.
  useEffect(() => {
    if (!ready || !ctorRef.current || !containerRef.current) return;
    const el = containerRef.current;
    el.innerHTML = "";
    const instance = ctorRef.current(options);
    instance.append(el);
    instanceRef.current = instance;
  }, [ready, options]);

  // Compose the branded card preview onto the canvas.
  const renderCard = useCallback(async () => {
    const instance = instanceRef.current;
    const canvas = cardCanvasRef.current;
    if (!instance || !canvas) return;

    const blob = await instance.getRawData("png");
    if (!blob) return;
    const qrImg = await blobToImage(blob);

    const card: CardBackground =
      cfg.cardBackgrounds.find((c) => c.id === cardBgId) ??
      cfg.cardBackgrounds[0];
    const pad = Math.round(CORE_SIZE * 0.09);
    const captionText = cardCaption.trim();
    const captionH = captionText ? Math.round(CORE_SIZE * 0.07) : 0;
    // The lockup may be mark-on-top + text-below; crop from wordmarkCropTop down
    // so only the text band renders (the mark is already in the QR center).
    const wmW = Math.round(CORE_SIZE * 0.5);
    let wordmarkImg: HTMLImageElement | null = null;
    let wmDrawH = 0;
    let wordmarkH = 0;
    if (cardWordmark) {
      const wmSrc = isDark(card.value)
        ? cfg.logos.wordmarkOnDark
        : cfg.logos.wordmarkOnLight;
      wordmarkImg = await loadImage(wmSrc);
      const cropTop = Math.round(wordmarkImg.height * cfg.logos.wordmarkCropTop);
      const cropH = wordmarkImg.height - cropTop;
      wmDrawH = Math.round((wmW * cropH) / wordmarkImg.width);
      wordmarkH = wmDrawH + Math.round(CORE_SIZE * 0.05);
    }

    const w = CORE_SIZE + pad * 2;
    const h = CORE_SIZE + pad * 2 + captionH + wordmarkH;
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d")!;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = card.value;
    ctx.fillRect(0, 0, w, h);

    ctx.drawImage(qrImg, pad, pad, CORE_SIZE, CORE_SIZE);

    let cursorY = pad + CORE_SIZE;
    if (captionText) {
      ctx.fillStyle = card.fg;
      ctx.font = `600 ${Math.round(CORE_SIZE * 0.045)}px Georgia, serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(captionText, w / 2, cursorY + captionH * 0.55);
      cursorY += captionH;
    }
    if (wordmarkImg) {
      const cropTop = Math.round(wordmarkImg.height * cfg.logos.wordmarkCropTop);
      const cropH = wordmarkImg.height - cropTop;
      ctx.drawImage(
        wordmarkImg,
        0,
        cropTop,
        wordmarkImg.width,
        cropH,
        (w - wmW) / 2,
        cursorY + Math.round(CORE_SIZE * 0.025),
        wmW,
        wmDrawH,
      );
    }
  }, [cardBgId, cardWordmark, cardCaption, cfg]);

  useEffect(() => {
    if (cardEnabled) {
      // small delay lets the freshly rebuilt QR settle before reading it
      const t = setTimeout(renderCard, 60);
      return () => clearTimeout(t);
    }
  }, [cardEnabled, options, renderCard]);

  const fileBase = useMemo(() => {
    const slug =
      mode === "url"
        ? safeSlug(urlInput.url)
        : mode === "wifi"
          ? safeSlug(wifiInput.ssid || "wifi")
          : mode === "vcard"
            ? safeSlug(
                `${vcardInput.firstName}-${vcardInput.lastName}` || "contact",
              )
            : "qr";
    return `${cfg.content.filePrefix}-${slug || "qr"}`;
  }, [mode, urlInput, wifiInput, vcardInput, cfg]);

  const downloadPng = () =>
    instanceRef.current?.download({ name: fileBase, extension: "png" });
  const downloadSvg = () =>
    instanceRef.current?.download({ name: fileBase, extension: "svg" });
  const downloadCard = async () => {
    await renderCard();
    const canvas = cardCanvasRef.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${fileBase}-card.png`;
      a.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  };

  const sharePreset = async () => {
    const preset: Preset = {
      v: PRESET_VERSION,
      clientId: cfg.id,
      mode,
      content: {
        url: urlInput.url || undefined,
        wifi: wifiInput.ssid ? wifiInput : undefined,
        vcard:
          vcardInput.firstName ||
          vcardInput.lastName ||
          vcardInput.phone ||
          vcardInput.email
            ? vcardInput
            : undefined,
        raw: rawInput.data || undefined,
      },
      style: { dotColor, eyeColor, bgColor, transparentBg, dotStyle, cornerStyle },
      logo: { enabled: logoEnabled, tint: logoTint, size: logoSize },
      card: {
        enabled: cardEnabled,
        bgId: cardBgId,
        wordmark: cardWordmark,
        caption: cardCaption,
      },
    };
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const link = `${origin}${pathname}?c=${cfg.id}&p=${encodePreset(preset)}`;
    try {
      await navigator.clipboard.writeText(link);
    } catch {
      // clipboard unavailable (non-secure context) — still flag as done
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const hasData = data.trim().length > 0;
  const f = cfg.features;

  return (
    <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 sm:gap-8 sm:px-6 sm:py-10 lg:grid-cols-[1fr_minmax(360px,440px)]">
      {/* ---- Controls ---- */}
      <section className="order-2 space-y-7 sm:space-y-8 lg:order-1">
        {initial.ok && (
          <div className="flex items-center justify-between gap-3 rounded-xl bg-chip px-4 py-3 text-sm text-ink ring-1 ring-line-soft">
            <span>
              Shared preset applied
              {initial.preset.meta?.name ? ` · ${initial.preset.meta.name}` : ""}.
            </span>
            <a
              href={pathname}
              className="shrink-0 font-semibold text-accent hover:underline"
            >
              Reset
            </a>
          </div>
        )}
        <div>
          <p className="brand-overline">Content</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {cfg.enabledModes.map((m) => (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  mode === m
                    ? "bg-accent text-white shadow-sm"
                    : "bg-card text-ink ring-1 ring-line hover:ring-accent"
                }`}
              >
                {MODE_LABELS[m]}
              </button>
            ))}
          </div>
        </div>

        {/* mode-specific inputs */}
        <div className="rounded-2xl bg-card p-5 ring-1 ring-line-soft">
          {mode === "url" && (
            <div>
              <label className="field-label">Destination URL</label>
              <input
                className="field-input"
                placeholder={cfg.content.primaryUrl ? `${cfg.content.primaryUrl}/...` : "Paste your URL here, e.g. wilson-premier.com/rentals"}
                value={urlInput.url}
                onChange={(e) => setUrlInput({ url: e.target.value })}
              />
              <p className="mt-2 text-xs text-muted">
                https:// is added automatically. mailto:, tel:, sms: also work.
              </p>
            </div>
          )}

          {mode === "wifi" && (
            <div className="space-y-4">
              <div>
                <label className="field-label">Network name (SSID)</label>
                <input
                  className="field-input"
                  value={wifiInput.ssid}
                  onChange={(e) =>
                    setWifiInput({ ...wifiInput, ssid: e.target.value })
                  }
                />
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="field-label">Password</label>
                  <input
                    className="field-input"
                    value={wifiInput.password}
                    disabled={wifiInput.encryption === "nopass"}
                    onChange={(e) =>
                      setWifiInput({ ...wifiInput, password: e.target.value })
                    }
                  />
                </div>
                <div>
                  <label className="field-label">Security</label>
                  <select
                    className="field-input"
                    value={wifiInput.encryption}
                    onChange={(e) =>
                      setWifiInput({
                        ...wifiInput,
                        encryption: e.target.value as WifiInput["encryption"],
                      })
                    }
                  >
                    <option value="WPA">WPA / WPA2</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">None</option>
                  </select>
                </div>
              </div>
              <label className="flex items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  checked={wifiInput.hidden}
                  onChange={(e) =>
                    setWifiInput({ ...wifiInput, hidden: e.target.checked })
                  }
                />
                Hidden network
              </label>
            </div>
          )}

          {mode === "vcard" && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="field-label">First name</label>
                <input
                  className="field-input"
                  value={vcardInput.firstName}
                  onChange={(e) =>
                    setVcardInput({ ...vcardInput, firstName: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="field-label">Last name</label>
                <input
                  className="field-input"
                  value={vcardInput.lastName}
                  onChange={(e) =>
                    setVcardInput({ ...vcardInput, lastName: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="field-label">Company</label>
                <input
                  className="field-input"
                  value={vcardInput.org}
                  onChange={(e) =>
                    setVcardInput({ ...vcardInput, org: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="field-label">Title</label>
                <input
                  className="field-input"
                  value={vcardInput.title}
                  onChange={(e) =>
                    setVcardInput({ ...vcardInput, title: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="field-label">Phone</label>
                <input
                  className="field-input"
                  value={vcardInput.phone}
                  onChange={(e) =>
                    setVcardInput({ ...vcardInput, phone: e.target.value })
                  }
                />
              </div>
              <div>
                <label className="field-label">Email</label>
                <input
                  className="field-input"
                  value={vcardInput.email}
                  onChange={(e) =>
                    setVcardInput({ ...vcardInput, email: e.target.value })
                  }
                />
              </div>
              <div className="col-span-2">
                <label className="field-label">Website</label>
                <input
                  className="field-input"
                  value={vcardInput.url}
                  onChange={(e) =>
                    setVcardInput({ ...vcardInput, url: e.target.value })
                  }
                />
              </div>
            </div>
          )}

          {mode === "raw" && (
            <div>
              <label className="field-label">Raw data</label>
              <textarea
                className="field-input min-h-28 resize-y font-mono text-sm"
                placeholder="Any text, payload, or deep link…"
                value={rawInput.data}
                onChange={(e) => setRawInput({ data: e.target.value })}
              />
            </div>
          )}
        </div>

        {/* style */}
        <div className="space-y-5">
          <p className="brand-overline">Style</p>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label">Dots</label>
              <ColorPicker
                label="Dots"
                value={dotColor}
                onChange={setDotColor}
                swatches={swatches}
              />
            </div>
            <div>
              <label className="field-label">Corner eyes</label>
              <ColorPicker
                label="Corner eyes"
                value={eyeColor}
                onChange={setEyeColor}
                swatches={swatches}
              />
            </div>
          </div>

          <div>
            <label className="field-label">Background</label>
            <div className="flex flex-wrap items-center gap-3">
              <ColorPicker
                label="Background"
                value={bgColor}
                onChange={(c) => {
                  setTransparentBg(false);
                  setBgColor(c);
                }}
                swatches={Array.from(
                  new Set([cfg.palette.surface, "#FFFFFF", cfg.palette.ink]),
                ).map((c) => ({ label: c, value: c }))}
              />
              {f.transparentBg && (
                <label className="flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={transparentBg}
                    onChange={(e) => setTransparentBg(e.target.checked)}
                  />
                  Transparent
                </label>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="field-label">Dot shape</label>
              <div className="flex flex-wrap gap-2">
                {DOT_STYLES.map((s) => (
                  <Chip
                    key={s.id}
                    active={dotStyle === s.id}
                    onClick={() => setDotStyle(s.id)}
                  >
                    {s.label}
                  </Chip>
                ))}
              </div>
            </div>
            <div>
              <label className="field-label">Corner shape</label>
              <div className="flex flex-wrap gap-2">
                {CORNER_STYLES.map((s) => (
                  <Chip
                    key={s.id}
                    active={cornerStyle === s.id}
                    onClick={() => setCornerStyle(s.id)}
                  >
                    {s.label}
                  </Chip>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* center logo */}
        <div className="space-y-4 rounded-2xl bg-card p-5 ring-1 ring-line-soft">
          <label className="flex items-center justify-between">
            <span className="brand-overline">Center logo</span>
            <Toggle checked={logoEnabled} onChange={setLogoEnabled} />
          </label>
          {logoEnabled && (
            <>
              {f.logoTinting && (
                <div>
                  <label className="field-label">Mark color</label>
                  <div className="flex flex-wrap items-center gap-2.5">
                    {logoColors.map((c) => (
                      <button
                        key={c.id}
                        aria-label={c.label}
                        title={c.label}
                        onClick={() => setLogoTint(c.id)}
                        className={`h-8 w-8 rounded-full ring-2 transition ${
                          logoTint === c.id
                            ? "ring-ink ring-offset-1 ring-offset-card"
                            : "ring-line-soft hover:ring-accent"
                        }`}
                        style={{ background: c.value }}
                      />
                    ))}
                    <Chip
                      active={logoTint === "original"}
                      onClick={() => setLogoTint("original")}
                    >
                      Original
                    </Chip>
                  </div>
                </div>
              )}
              <div>
                <label className="field-label">Mark size</label>
                <input
                  type="range"
                  min={0.12}
                  max={0.35}
                  step={0.01}
                  value={logoSize}
                  onChange={(e) => setLogoSize(parseFloat(e.target.value))}
                  className="w-full accent-[var(--color-accent)]"
                />
                <div className="mt-1 flex justify-between text-[10px] font-medium uppercase tracking-[0.18em] text-muted-soft">
                  <span>Subtle</span>
                  <span>Prominent</span>
                </div>
              </div>
            </>
          )}
        </div>

        {/* branded card */}
        {f.brandedCard && (
          <div className="space-y-4 rounded-2xl bg-card p-5 ring-1 ring-line-soft">
            <label className="flex items-center justify-between">
              <span className="brand-overline">Branded card frame</span>
              <Toggle checked={cardEnabled} onChange={setCardEnabled} />
            </label>
            {cardEnabled && (
              <>
                <div>
                  <label className="field-label">Background</label>
                  <div className="flex flex-wrap gap-2">
                    {cfg.cardBackgrounds.map((c) => (
                      <Chip
                        key={c.id}
                        active={cardBgId === c.id}
                        onClick={() => setCardBgId(c.id)}
                      >
                        {c.label}
                      </Chip>
                    ))}
                  </div>
                </div>
                <label className="flex items-center gap-2 text-sm text-ink">
                  <input
                    type="checkbox"
                    checked={cardWordmark}
                    onChange={(e) => setCardWordmark(e.target.checked)}
                  />
                  Include wordmark text
                </label>
                <div>
                  <label className="field-label">Caption (optional)</label>
                  <input
                    className="field-input"
                    value={cardCaption}
                    onChange={(e) => setCardCaption(e.target.value)}
                    placeholder={cfg.content.cardCaption}
                  />
                </div>
              </>
            )}
          </div>
        )}
      </section>

      {/* ---- Preview ---- */}
      <aside className="order-1 lg:sticky lg:top-8 lg:order-2 lg:self-start">
        <div className="rounded-2xl bg-card p-6 ring-1 ring-line-soft">
          <p className="brand-overline mb-4">Preview</p>

          {/* QR preview wrapper — shows SAMPLE badge when no real data */}
          <div className="relative">
            <div
              className={`flex items-center justify-center overflow-hidden rounded-xl p-4 ${
                !cardEnabled && transparentBg ? "checkerboard" : "bg-subtle"
              } ${!hasData ? "opacity-40 blur-[1px]" : ""}`}
            >
              {/* core QR (shown when card frame is off) */}
              <div
                ref={containerRef}
                className={`[&>canvas]:h-auto [&>canvas]:w-full [&>svg]:h-auto [&>svg]:w-full ${
                  cardEnabled ? "hidden" : "block w-full max-w-[320px]"
                }`}
              />
              {/* branded card canvas */}
              <canvas
                ref={cardCanvasRef}
                className={`h-auto w-full max-w-[320px] ${
                  cardEnabled ? "block" : "hidden"
                }`}
              />
            </div>

            {/* SAMPLE overlay — disappears the moment the user enters any content */}
            {!hasData && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center rounded-xl gap-2">
                <span className="rounded-md bg-accent/90 px-4 py-1.5 text-sm font-bold uppercase tracking-widest text-white shadow-lg">
                  SAMPLE
                </span>
                <span className="rounded bg-white/80 px-3 py-1 text-xs font-medium text-ink shadow">
                  Enter a URL or content below to generate your real QR code
                </span>
              </div>
            )}
          </div>

          {/* Contextual prompt below preview when empty */}
          {!hasData && (
            <div className="mt-3 rounded-lg bg-accent/8 border border-accent/20 px-4 py-3 text-center">
              <p className="text-sm font-semibold text-accent">
                👆 Paste your link in the &ldquo;Destination URL&rdquo; field above
              </p>
              <p className="mt-0.5 text-xs text-muted">
                The QR code updates instantly as you type
              </p>
            </div>
          )}

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              onClick={downloadPng}
              disabled={!hasData}
              className={`rounded-lg bg-accent px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-accent-hover disabled:opacity-40 ${
                f.svgExport ? "" : "col-span-2"
              }`}
            >
              Download PNG
            </button>
            {f.svgExport && (
              <button
                onClick={downloadSvg}
                disabled={!hasData}
                className="rounded-lg bg-strong px-4 py-2.5 text-sm font-semibold text-on-strong transition hover:bg-strong-hover disabled:opacity-40"
              >
                Download SVG
              </button>
            )}
            {f.brandedCard && (
              <button
                onClick={downloadCard}
                disabled={!hasData || !cardEnabled}
                className="col-span-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-ink ring-1 ring-accent transition hover:bg-accent hover:text-white disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-ink"
              >
                Download branded card (PNG)
              </button>
            )}
          </div>
          {f.brandedCard && !cardEnabled && (
            <p className="mt-2 text-center text-xs text-muted">
              Enable the branded card frame to download a card with the wordmark.
            </p>
          )}

          <div className="mt-5 border-t border-line-soft pt-5">
            <button
              onClick={sharePreset}
              className={`w-full rounded-lg px-4 py-2.5 text-sm font-semibold ring-1 transition ${
                copied
                  ? "bg-accent text-white ring-accent"
                  : "text-ink ring-line hover:ring-accent"
              }`}
            >
              {copied ? "Share link copied ✓" : "Copy share link"}
            </button>
            <p className="mt-2 text-center text-xs text-muted">
              Sends this exact setup — brand, style &amp; content — to whoever
              opens the link.
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}

/* ---------- small UI helpers ---------- */

function Chip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`rounded-lg px-3 py-1.5 text-sm transition ${
        active
          ? "bg-strong text-on-strong"
          : "bg-chip text-ink ring-1 ring-line-soft hover:ring-accent"
      }`}
    >
      {children}
    </button>
  );
}

function Toggle({
  checked,
  onChange,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <button
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 rounded-full transition ${
        checked ? "bg-accent" : "bg-line"
      }`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition ${
          checked ? "left-[22px]" : "left-0.5"
        }`}
      />
    </button>
  );
}

/* ---------- canvas helpers ---------- */

function blobToImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });
}

// Recolor a transparent-background mark to a solid brand color, preserving its
// silhouette (and anti-aliased edges) via the source-in composite mode.
const tintCache = new Map<string, string>();
async function tintImage(src: string, color: string): Promise<string> {
  const key = `${src}|${color}`;
  const cached = tintCache.get(key);
  if (cached) return cached;
  const img = await loadImage(src);
  const canvas = document.createElement("canvas");
  canvas.width = img.naturalWidth;
  canvas.height = img.naturalHeight;
  const ctx = canvas.getContext("2d")!;
  ctx.drawImage(img, 0, 0);
  ctx.globalCompositeOperation = "source-in";
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const url = canvas.toDataURL("image/png");
  tintCache.set(key, url);
  return url;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function isDark(hex: string): boolean {
  const h = hex.replace("#", "");
  if (h.length < 6) return false;
  const r = parseInt(h.slice(0, 2), 16);
  const g = parseInt(h.slice(2, 4), 16);
  const b = parseInt(h.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b < 140;
}

function safeSlug(s: string): string {
  return s
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}
