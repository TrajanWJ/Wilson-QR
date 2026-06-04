"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { BRAND, LOGOS } from "@/lib/brand";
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

const SWATCHES: { label: string; value: string }[] = [
  { label: "Rust", value: BRAND.rust },
  { label: "Charcoal", value: BRAND.charcoal },
  { label: "Taupe", value: BRAND.taupe },
  { label: "Ruby", value: BRAND.ruby },
  { label: "Navy", value: BRAND.navy },
  { label: "Forest", value: BRAND.forest },
];

const CENTER_LOGOS = [
  { id: "iconCharcoal", label: "Charcoal", src: LOGOS.iconCharcoal },
  { id: "iconColor", label: "Original", src: LOGOS.iconColor },
  { id: "iconLinen", label: "Linen", src: LOGOS.iconLinen },
] as const;

const CARD_BACKGROUNDS = [
  { id: "linen", label: "Linen", value: BRAND.linen, fg: BRAND.charcoal },
  { id: "white", label: "White", value: "#FFFFFF", fg: BRAND.charcoal },
  { id: "charcoal", label: "Charcoal", value: BRAND.charcoal, fg: BRAND.linen },
] as const;

const CORE_SIZE = 1000; // internal render resolution; preview is scaled with CSS

export default function QrGenerator() {
  const [mode, setMode] = useState<ContentMode>("url");

  const [urlInput, setUrlInput] = useState<UrlInput>({
    url: "wilson-premier.com",
  });
  const [wifiInput, setWifiInput] = useState<WifiInput>({
    ssid: "",
    password: "",
    encryption: "WPA",
    hidden: false,
  });
  const [vcardInput, setVcardInput] = useState<VCardInput>({
    firstName: "",
    lastName: "",
    org: "Wilson Premier Properties",
    title: "",
    phone: "",
    email: "",
    url: "wilson-premier.com",
  });
  const [rawInput, setRawInput] = useState<RawInput>({ data: "" });

  // Style
  const [dotColor, setDotColor] = useState<string>(BRAND.rust);
  const [eyeColor, setEyeColor] = useState<string>(BRAND.charcoal);
  const [bgColor, setBgColor] = useState("#FFFFFF");
  const [transparentBg, setTransparentBg] = useState(false);
  const [dotStyle, setDotStyle] = useState<(typeof DOT_STYLES)[number]["id"]>(
    "rounded",
  );
  const [cornerStyle, setCornerStyle] = useState<
    (typeof CORNER_STYLES)[number]["id"]
  >("extra-rounded");

  // Center logo
  const [logoEnabled, setLogoEnabled] = useState(true);
  const [logoKey, setLogoKey] =
    useState<(typeof CENTER_LOGOS)[number]["id"]>("iconCharcoal");
  const [logoSize, setLogoSize] = useState(0.26);

  // Branded card
  const [cardEnabled, setCardEnabled] = useState(false);
  const [cardBgId, setCardBgId] =
    useState<(typeof CARD_BACKGROUNDS)[number]["id"]>("linen");
  const [cardWordmark, setCardWordmark] = useState(true);
  const [cardCaption, setCardCaption] = useState("Scan to explore");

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
  const logoSrc = CENTER_LOGOS.find((l) => l.id === logoKey)?.src;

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
      image: logoEnabled && logoSrc ? logoSrc : undefined,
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
      logoSrc,
      logoSize,
    ],
  );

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

    const card = CARD_BACKGROUNDS.find((c) => c.id === cardBgId)!;
    const pad = Math.round(CORE_SIZE * 0.09);
    const captionText = cardCaption.trim();
    const captionH = captionText ? Math.round(CORE_SIZE * 0.07) : 0;
    let wordmarkImg: HTMLImageElement | null = null;
    let wordmarkH = 0;
    if (cardWordmark) {
      const wmSrc =
        card.id === "charcoal" ? LOGOS.lockupLinen : LOGOS.lockupCharcoal;
      wordmarkImg = await loadImage(wmSrc);
      const wmW = Math.round(CORE_SIZE * 0.42);
      wordmarkH =
        Math.round((wmW * wordmarkImg.height) / wordmarkImg.width) +
        Math.round(CORE_SIZE * 0.04);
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
      const wmW = Math.round(CORE_SIZE * 0.42);
      const wmH = Math.round((wmW * wordmarkImg.height) / wordmarkImg.width);
      ctx.drawImage(
        wordmarkImg,
        (w - wmW) / 2,
        cursorY + Math.round(CORE_SIZE * 0.02),
        wmW,
        wmH,
      );
    }
  }, [cardBgId, cardWordmark, cardCaption]);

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
    return `wilson-premier-${slug || "qr"}`;
  }, [mode, urlInput, wifiInput, vcardInput]);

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

  const hasData = data.trim().length > 0;

  return (
    <div className="mx-auto grid max-w-6xl gap-8 px-6 py-10 lg:grid-cols-[1fr_minmax(360px,440px)]">
      {/* ---- Controls ---- */}
      <section className="space-y-8">
        <div>
          <p className="brand-overline">Content</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {(
              [
                { id: "url", label: "Link / URL" },
                { id: "wifi", label: "WiFi" },
                { id: "vcard", label: "Contact" },
                { id: "raw", label: "Data (advanced)" },
              ] as { id: ContentMode; label: string }[]
            ).map((m) => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={`rounded-full px-4 py-2 text-sm font-medium transition ${
                  mode === m.id
                    ? "bg-rust text-white shadow-sm"
                    : "bg-white text-charcoal ring-1 ring-[#d8d2cc] hover:ring-rust"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* mode-specific inputs */}
        <div className="rounded-2xl bg-white p-5 ring-1 ring-[#e3ded8]">
          {mode === "url" && (
            <div>
              <label className="field-label">Destination URL</label>
              <input
                className="field-input"
                placeholder="wilson-premier.com/properties/lakeview"
                value={urlInput.url}
                onChange={(e) => setUrlInput({ url: e.target.value })}
              />
              <p className="mt-2 text-xs text-[#8a847e]">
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
              <div className="grid grid-cols-2 gap-4">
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
              <label className="flex items-center gap-2 text-sm text-charcoal">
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
            <div className="grid grid-cols-2 gap-4">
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

          <ColorRow label="Dots" value={dotColor} onChange={setDotColor} />
          <ColorRow label="Corner eyes" value={eyeColor} onChange={setEyeColor} />

          <div>
            <label className="field-label">Background</label>
            <div className="flex items-center gap-3">
              <input
                type="color"
                className="h-9 w-12 cursor-pointer rounded border border-[#d8d2cc] bg-white"
                value={bgColor}
                disabled={transparentBg}
                onChange={(e) => setBgColor(e.target.value)}
              />
              {[BRAND.linen, "#FFFFFF", BRAND.charcoal].map((c) => (
                <button
                  key={c}
                  aria-label={`background ${c}`}
                  onClick={() => {
                    setTransparentBg(false);
                    setBgColor(c);
                  }}
                  className="h-7 w-7 rounded-full ring-1 ring-[#d8d2cc]"
                  style={{ background: c }}
                />
              ))}
              <label className="ml-1 flex items-center gap-2 text-sm text-charcoal">
                <input
                  type="checkbox"
                  checked={transparentBg}
                  onChange={(e) => setTransparentBg(e.target.checked)}
                />
                Transparent
              </label>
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
        <div className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-[#e3ded8]">
          <label className="flex items-center justify-between">
            <span className="brand-overline">Center logo</span>
            <Toggle checked={logoEnabled} onChange={setLogoEnabled} />
          </label>
          {logoEnabled && (
            <>
              <div className="flex flex-wrap gap-2">
                {CENTER_LOGOS.map((l) => (
                  <Chip
                    key={l.id}
                    active={logoKey === l.id}
                    onClick={() => setLogoKey(l.id)}
                  >
                    {l.label}
                  </Chip>
                ))}
              </div>
              <div>
                <label className="field-label">
                  Logo size · {Math.round(logoSize * 100)}%
                </label>
                <input
                  type="range"
                  min={0.12}
                  max={0.35}
                  step={0.01}
                  value={logoSize}
                  onChange={(e) => setLogoSize(parseFloat(e.target.value))}
                  className="w-full accent-[#9d5f36]"
                />
                <p className="mt-1 text-xs text-[#8a847e]">
                  Codes use maximum error correction, so the logo stays scannable
                  up to ~35%.
                </p>
              </div>
            </>
          )}
        </div>

        {/* branded card */}
        <div className="space-y-4 rounded-2xl bg-white p-5 ring-1 ring-[#e3ded8]">
          <label className="flex items-center justify-between">
            <span className="brand-overline">Branded card frame</span>
            <Toggle checked={cardEnabled} onChange={setCardEnabled} />
          </label>
          {cardEnabled && (
            <>
              <div>
                <label className="field-label">Background</label>
                <div className="flex flex-wrap gap-2">
                  {CARD_BACKGROUNDS.map((c) => (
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
              <label className="flex items-center gap-2 text-sm text-charcoal">
                <input
                  type="checkbox"
                  checked={cardWordmark}
                  onChange={(e) => setCardWordmark(e.target.checked)}
                />
                Include full wordmark lockup
              </label>
              <div>
                <label className="field-label">Caption (optional)</label>
                <input
                  className="field-input"
                  value={cardCaption}
                  onChange={(e) => setCardCaption(e.target.value)}
                  placeholder="Scan to explore"
                />
              </div>
            </>
          )}
        </div>
      </section>

      {/* ---- Preview ---- */}
      <aside className="lg:sticky lg:top-8 lg:self-start">
        <div className="rounded-2xl bg-white p-6 ring-1 ring-[#e3ded8]">
          <p className="brand-overline mb-4">Preview</p>

          <div
            className={`flex items-center justify-center overflow-hidden rounded-xl p-4 ${
              !cardEnabled && transparentBg ? "checkerboard" : "bg-[#faf9f8]"
            }`}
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

          {!hasData && (
            <p className="mt-3 text-center text-xs text-[#b04a3a]">
              Enter content above to generate a code.
            </p>
          )}

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button
              onClick={downloadPng}
              disabled={!hasData}
              className="rounded-lg bg-rust px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#874f2c] disabled:opacity-40"
            >
              Download PNG
            </button>
            <button
              onClick={downloadSvg}
              disabled={!hasData}
              className="rounded-lg bg-charcoal px-4 py-2.5 text-sm font-semibold text-linen transition hover:bg-black disabled:opacity-40"
            >
              Download SVG
            </button>
            <button
              onClick={downloadCard}
              disabled={!hasData || !cardEnabled}
              className="col-span-2 rounded-lg px-4 py-2.5 text-sm font-semibold text-charcoal ring-1 ring-rust transition hover:bg-rust hover:text-white disabled:opacity-40 disabled:hover:bg-transparent disabled:hover:text-charcoal"
            >
              Download branded card (PNG)
            </button>
          </div>
          {!cardEnabled && (
            <p className="mt-2 text-center text-xs text-[#8a847e]">
              Enable the branded card frame to download a card with the wordmark.
            </p>
          )}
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
          ? "bg-charcoal text-linen"
          : "bg-[#f3f0ed] text-charcoal ring-1 ring-[#e0dad3] hover:ring-rust"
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
        checked ? "bg-rust" : "bg-[#d8d2cc]"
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

function ColorRow({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <label className="field-label">{label}</label>
      <div className="flex flex-wrap items-center gap-2">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="h-9 w-12 cursor-pointer rounded border border-[#d8d2cc] bg-white"
        />
        {SWATCHES.map((s) => (
          <button
            key={s.value}
            aria-label={s.label}
            title={s.label}
            onClick={() => onChange(s.value)}
            className={`h-7 w-7 rounded-full ring-2 transition ${
              value.toLowerCase() === s.value.toLowerCase()
                ? "ring-charcoal"
                : "ring-transparent hover:ring-[#d8d2cc]"
            }`}
            style={{ background: s.value }}
          />
        ))}
      </div>
    </div>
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

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function safeSlug(s: string): string {
  return s
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40);
}
