<!-- Generated 2026-06-04 by the qr-landscape-research workflow (7 research angles, 78 findings). -->

# Trajan-QR: Decision-Grade Roadmap

A premium, white-labelable QR studio for luxury real estate — synthesized from internet-wide research into the QR generation market, dynamic-code architecture, the AI-art design frontier, open-source tooling, and real-world luxury-real-estate / hospitality deployments.

---

## 1. Landscape overview

The QR market has bifurcated hard, and "make a code" is now worth nothing. The entire industry agrees on the monetization line: **static = free, dynamic + analytics = paid** ([Canva](https://www.canva.com/help/create-and-manage-dynamic-qr-codes/), [Adobe Express, Bitly](https://bitly.com/blog/dynamic-qr-codes/)). Everything above that line is where money and differentiation live.

**The leaders:**

- **Flowcode** — enterprise-grade, polished, claims 60%+ of the Fortune 500 and 711M+ engagements; SOC 2 Type 2, deep CRM/data-warehouse integrations (Salesforce, HubSpot, Snowflake, Klaviyo, Okta, Adobe). Notably has *no AI art*. ([flowcode.com](https://www.flowcode.com/))
- **Uniqode (Beaconstac)** — the compliance/enterprise heavyweight: SOC 2 Type 2 + GDPR + HIPAA + ISO 27001, Smart Rules conditional routing, per-org custom domains via CNAME, full dashboard white-label, QR Code Forms. Clients include Marriott, Hilton, Nestlé. ([uniqode.com](https://www.uniqode.com/qr-code))
- **QR Tiger / QRLynx / Scanova / QRCodeChimp** — mid-market dynamic + analytics + geofencing + reseller programs.
- **Linkly** — the contrarian: *every feature on every tier*, priced by click volume, with an uptime SLA on the redirect hop. ([linklyhq.com](https://linklyhq.com/features))

**Where the frontier is:**

1. **AI-diffusion artistic QR** — codes that *are* brand artwork (a lakefront estate, a monogram) yet still scan. State of the art is peer-reviewed: **DiffQRCoder (WACV 2025)** folds scannability feedback into the diffusion loop instead of praying on error-correction. ([WACV 2025 paper](https://openaccess.thecvf.com/content/WACV2025/papers/Liao_DiffQRCoder_Diffusion-Based_Aesthetic_QR_Code_Generation_with_Scanning_Robustness_Guided_WACV_2025_paper.pdf))
2. **Smart conditional routing** — one printed code, many programmable destinations by device/geo/time/language. ([Uniqode Smart Rules](https://docs.uniqode.com/en/articles/8494786-create-condition-based-qr-codes-using-smart-rules))
3. **Wallet passes + WebAR** — Apple/Google Wallet stay passes ([PassKit](https://passkit.com/digital-boarding-pass/)) and app-less AR virtual staging from a yard-sign scan ([AR Code / ERA](https://ar-code.com/use-cases/real-estate-property-marketing)).
4. **Security & trust** — signed/verifiable QR and NFC+QR combos, driven by a ~25% YoY surge in "quishing" ([Uniqode security](https://www.uniqode.com/blog/qr-code-security/secure-qr-codes-against-phishing-and-quishing-attacks)).

**The named luxury proof:** Sotheby's International Realty, The Corcoran Group, Brown Harris Stevens, RE/MAX, and ERA all deploy QR as part of their marketing stack — window displays, print ads, AR yard signs ([Uniqode RE](https://www.uniqode.com/qr-code-generator/for-real-estate-marketing)). The differentiators for a luxury tool are dynamic re-pointing, branded scan landing pages, analytics, Wallet passes, and WebAR — never the static code itself.

**Where Trajan-QR sits today:** a client-side `qr-code-styling` studio with URL/WiFi/vCard/raw modes and a brand-tinted center logo. That is a *complete, polished free tier* — and it sits entirely below the paywall line. The whole opportunity is building the redirect/analytics layer above it.

---

## 2. Feature catalog

Effort is rated for **our stack** (Next.js 16 / React 19 / Tailwind v4 on Vercel): **S** = days, **M** = 1–3 weeks, **L** = 1+ month or needs new infra (DB, GPU, native integration).

| Capability | Tier | Effort | Notes / source |
|---|---|---|---|
| Static URL/WiFi/vCard/raw codes | table-stakes | ✅ done | Already shipped via `qr-code-styling` |
| Branded styling (gradients, dot/eye shapes, center logo) | table-stakes | ✅ done | [qr-code-styling](https://github.com/kozakdenys/qr-code-styling) |
| SVG export (resolution-independent for print) | table-stakes | **S** | Canonical export; [print pipeline](https://imqrscan.com/blogs/qr-codes-in-print) |
| 600-DPI PNG print render + enforced 4-module quiet zone | table-stakes | **S** | Server-side; luxury collateral default |
| ECC-H guardrails (logo ≤20–25%, +20% size on rounded modules) | table-stakes | **S** | [ISO 18004 ruleset](https://www.uniqode.com/blog/qr-code-customization/qr-code-shapes) |
| **Dynamic codes** (editable destination, `/r/:id` redirect) | differentiator | **M** | The paywall line. [Mechanism](https://en.wikipedia.org/wiki/Dynamic_QR_code) |
| Scan analytics (count, time, IP-geo, device/OS) | differentiator | **M** | Log-before-redirect; [Bitly schema](https://bitly.com/blog/dynamic-qr-codes/) |
| Active→Pending→Sold lifecycle re-pointing | differentiator | **S** | (on top of dynamic) [Supercode](https://www.supercode.com/blog/real-estate-marketing) |
| Per-tenant custom domain (`qr.brand.com` CNAME) | differentiator | **M** | [Uniqode CNAME](https://docs.uniqode.com/en/articles/5039457-setting-up-your-custom-domain) |
| Branded scan landing pages / microsites | differentiator | **M** | Brand owns the experience + analytics |
| Lead-capture / gated forms before content reveal | differentiator | **M** | Hooks into existing `inquiry-store` |
| Smart conditional routing (device/geo/time/language) | differentiator | **M** | Rules engine at redirect; [Smart Rules](https://docs.uniqode.com/en/articles/8494786-create-condition-based-qr-codes-using-smart-rules) |
| Retargeting pixels (Meta/Google) on redirect | differentiator | **S** | [Uniqode](https://www.uniqode.com/dynamic-qr-code-generator) |
| GPS geofencing (radius zones, nearest-match, fallback) | differentiator | **M** | [QR Planet](https://qrplanet.com/help/article/geo-fencing-qr-codes) |
| Expiry by date or scan-count | differentiator | **S** | Atomic counter at redirect; [QRLynx](https://qrlynx.com/blog/best-dynamic-qr-code-generators) |
| CSV/XLSX bulk minting (per-row UTM, batch template) | differentiator | **M** | [Bitly bulk](https://bitly.com/blog/create-qr-codes-in-bulk/) |
| Saved brand-kit / template per tenant | differentiator | **S** | One-time setup auto-propagates |
| Multi-tenant org/workspace isolation | differentiator | **L** | [QR Tiger sub-accounts](https://www.qrcode-tiger.com/enterprise-account-management) |
| Full dashboard white-label + branded report emails | differentiator | **M** | [Uniqode white-label](https://docs.uniqode.com/en/articles/6074931-how-to-enable-white-label-from-your-uniqode-dashboard) |
| REST API + Zapier/Make integration surface | differentiator | **M** | [APITemplate](https://apitemplate.io/use-cases/qr-code-generation/) |
| CRM/webhook pipeline (scan → lead → notify) | differentiator | **M** | [Flowcode integrations](https://www.flowcode.com/) |
| Animated GIF/MP4 QR (the pattern moves) | frontier | **M** | [qrcode.ing](https://qrcode.ing/animated-qr-code-generator), ~70% more scans |
| **AI-art diffusion QR** (ControlNet / QR Monster) | frontier | **L** | GPU/hosted API; [QR Monster](https://huggingface.co/monster-labs/control_v1p_sd15_qrcode_monster) |
| Halftone / QArt image-in-code (deterministic) | frontier | **L** | [QArt](https://research.swtch.com/qart), [halftone](https://github.com/ldpalves/halftoneQrcode) |
| Apple/Google Wallet stay passes | frontier | **L** | [PassKit](https://passkit.com/digital-boarding-pass/) + signing certs |
| WebAR virtual staging from scan | frontier | **L** | [AR Code](https://ar-code.com/use-cases/real-estate-property-marketing); GLB/USDZ assets |
| NFC+QR combo (NTAG 424 DNA tap-unique URLs) | frontier | **L** | Hardware; [NXP NTAG 424](https://www.nxp.com/products/rfid-nfc/nfc-hf/ntag-for-tags-and-labels/ntag-424-dna-424-dna-tagtamper-advanced-security-and-privacy-for-trusted-iot-applications:NTAG424DNA) |
| Cryptographically signed / verifiable QR | frontier | **M** | [Certifichain](https://dl.acm.org/doi/full/10.1145/3754458) (ECDSA + verify page) |
| Apple App Clips + deferred deep linking | frontier | **L** | [Branch NativeLink](https://www.branch.io/resources/blog/nativelink-and-app-clips-solving-the-deferred-deep-linking-challenges-of-private-relay/) |
| rMQR (rectangular micro QR) for slim layouts | frontier | **M** | [rmqrcode / Zint](https://github.com/OUDON/rmqrcode-python) |
| SOC 2 / GDPR compliance posture | differentiator | **L** | Trust page now, certs later |

---

## 3. Cool / frontier ideas

### AI-art diffusion QR (the single biggest "wow")
**How it works:** A rendered QR is used as the *conditioning image* for a ControlNet, so Stable Diffusion paints a scene (a lakefront mansion, brand texture) where the artwork *is* the code. [QR Code Monster v2](https://huggingface.co/monster-labs/control_v1p_sd15_qrcode_monster) is the de-facto model; uses 16px modules + `#808080` gray background, and `controlnet_conditioning_scale` (~0.8–1.0 = readable, ~0.3–0.5 = artistic) trades scannability for art. The craft is in **multi-ControlNet stacking and start/end control-step timing** — letting the model compose freely for the first N% of steps before QR control engages ([Anthony Fu's AI QR 101](https://antfu.me/posts/ai-qrcode-101)).

The peer-reviewed state of the art, **DiffQRCoder (WACV 2025)**, fixes the "pretty but won't scan" failure by feeding **Scanning-Robust Perceptual Guidance** back into the denoising loop each step. **Feasibility:** High value, **L** effort — requires a GPU inference path (self-host QR Monster, or call a hosted API like [QR Diffusion](https://qrdiffusion.com/)) plus a *decode-verification pass* before delivery. This is an async "premium asset" generator, not a live-preview feature.

### Deterministic image-in-code (the safe luxury alternative)
When diffusion's nondeterminism is too risky for permanent signage, **QArt** ([Russ Cox](https://research.swtch.com/qart)) and **Halftone QR** ([Chu et al. SIGGRAPH Asia 2013](https://dl.acm.org/doi/10.1145/2508363.2508408)) embed an image into the *actual encoded bitstream* — mathematically guaranteed to decode (Reed-Solomon over GF(2)). Halftone subdivides each module into a 3×3 grid: the center keeps the required color (decodes), the 8 surrounding submodules render a grayscale photo. **Feasibility:** **L**, offline/server-side via [pyqart](https://github.com/7sDream/pyqart) / [ldpalves/halftoneQrcode](https://github.com/ldpalves/halftoneQrcode). A grayscale property hero photo *as* a scannable code is far classier than a logo sticker and impossible for competitors to fake.

### Wallet stay passes
**How it works:** [PassKit](https://passkit.com/digital-boarding-pass/) generates an Apple/Google Wallet pass (check-in code, WiFi, door code, concierge contact) delivered by email/SMS/QR, surfacing on the guest's lock screen with geofenced notifications. Apple's Hospitality Key API + BLE locks turn it into an actual room key. **Feasibility:** **L** — needs Apple signing certificates + a pass-generation service; the single most premium-feeling QR-adjacent feature. Maps directly to Wilson's vacation-rental segment.

### WebAR virtual staging
[AR Code](https://ar-code.com/use-cases/real-estate-property-marketing) launches app-less AR in the browser (and Apple Vision Pro); ERA deploys it on yard signs so buyers drag-drop furniture into empty rooms at correct scale/lighting. NAR cites staged homes selling up to 73% faster. **Feasibility:** **L** — needs GLB/USDZ models per listing; offer as a tier-up.

### Animated QR
[qrcode.ing](https://qrcode.ing/animated-qr-code-generator): the code *pattern* animates as a GIF/MP4 loop. Reliability rules: 8–12 fps, 1.5–2s loop, 2–4 colors, high contrast, quiet zone visible every frame. Vendors claim ~70% more scans. **Feasibility:** **M** — GIF/MP4 export for digital signage and Instagram/TikTok property promos.

### Signed / verifiable QR (the trust play)
With quishing up ~25% YoY ([Uniqode](https://www.uniqode.com/blog/qr-code-security/secure-qr-codes-against-phishing-and-quishing-attacks)), a QR whose payload carries the brokerage's ECDSA signature ([Certifichain, ACM 2025](https://dl.acm.org/doi/full/10.1145/3754458)) lets a recipient verify "this code is really from Wilson, not a scammer." **Feasibility:** **M** — sign payload with a brand key, ship a lightweight verify page. A real differentiator for contracts and high-value collateral.

### NFC+QR combo (ultra-premium physical)
[NXP NTAG 424 DNA](https://www.nxp.com/products/rfid-nfc/nfc-hf/ntag-for-tags-and-labels/ntag-424-dna-424-dna-tagtamper-advanced-security-and-privacy-for-trusted-iot-applications:NTAG424DNA) generates a fresh AES-128-signed URL on *every tap* — uncloneable. QR is the fallback, NFC tap proves authenticity. **Feasibility:** **L**, hardware-dependent. Reserve for deeds, welcome packets, branded gifts, model-home signage.

---

## 4. What luxury real-estate clients actually need (prioritized)

1. **Dynamic re-pointable codes with a status lifecycle** (Active→Pending→Sold). The yard sign is a permanent asset; the content must be live-editable without reprinting. This is the #1 reason premium agencies use dynamic over static. ([Supercode](https://www.supercode.com/blog/real-estate-marketing))
2. **Per-listing scan analytics dashboard** — scans over time, by device, by location heatmap. Lets the brokerage *prove physical-signage ROI to sellers*. ([Bitly](https://bitly.com/blog/dynamic-qr-codes/))
3. **Branded landing experience + lead capture** — codes resolve to a branded "Request a private showing" form feeding the brokerage pipeline, not a bare third-party URL. This maps onto wilson-premier's existing `inquiry-store`/concierge flow. ([Uniqode Forms](https://www.uniqode.com/dynamic-qr-code-generator))
4. **Branded short domain** (`qr.brand.com`) — a code on a $5M flyer resolving on the brokerage's own domain is a trust signal a bit.ly link can't match. Doubles as anti-quishing. ([Uniqode CNAME](https://docs.uniqode.com/en/articles/5039457-setting-up-your-custom-domain))
5. **Per-agent vCard + per-property tour codes** as standard object types. ([useqrkit](https://useqrkit.com/qr-code-real-estate))
6. **WiFi + digital guidebook codes** for the vacation-rental segment — effortless-luxury first impression, kills the #1 guest support question. ([Stay-Pilot](https://www.stay-pilot.com/blog/qr-codes-vacation-rentals-complete-guide), [StayFi](https://stayfi.com/vrm-insider/2025/07/28/digital-guidebook/))
7. **On-brand artistic codes** (subtle module/eye styling + logo at ECC-H minimum; diffusion/halftone for hero assets) — solves the "ugly black box ruins my luxury collateral" objection.
8. **Lead-magnet codes** (instant home-value estimate) — a Home-Value QR converted **13.6% of scans to listing leads, 5× the national average**. The highest-value lead type (listing inventory). ([QRLynx](https://qrlynx.com/blog/qr-codes-for-real-estate))
9. **Wallet stay passes + WebAR** — aspirational top-tier differentiators.

---

## 5. Recommended roadmap for Trajan-QR

Opinionated and not under-scoped. The architectural fork is upfront: **everything valuable lives above the dynamic-code line, which requires a database, a redirect route, and an analytics store.** Build that backbone first; it unlocks ~80% of the catalog.

### (a) Ship-now polish — make the free tier flawless

| Item | Value | Effort | Dependencies |
|---|---|---|---|
| **SVG-first export contract** (SVG canonical + 600-DPI PNG sized to print dims) | High — the single difference between a code that scans off premium stock and one that fails | **S** | qr-code-styling `getRawData()` already supports SVG |
| **ECC-H + quiet-zone guardrails** baked in (logo cap ~20%, +20% size on rounded modules, 4-module quiet zone) | High — guarantees field scannability; competitors skip this | **S** | none |
| **WiFi + vCard polish** with brand styling per property/agent | Medium — baseline for hospitality segment | **S** | none |
| **"Scannability vs artistry" preview** with live decode-check warning | Medium — prevents un-scannable brand codes | **S** | client-side decode lib |

**Opinion:** Ship (a) this sprint. It's all client-side, no new infra, and it makes the current studio genuinely best-in-class for the free tier before any backend exists.

### (b) Near-term high-value — build the dynamic backbone

| Item | Value | Effort | Dependencies |
|---|---|---|---|
| **Dynamic-code backbone**: `codes` table (id, owner/tenant, destination, status, created_at) + `/r/:id` **edge** redirect (302/307) | Critical — the paywall line; unlocks everything below | **M** | DB (Postgres/Neon/Vercel KV) + Vercel Edge |
| **Log-before-redirect analytics** (timestamp, IP-geo, UA device/OS) + per-listing dashboard | Critical — the data product; proves seller ROI | **M** | backbone |
| **Active→Pending→Sold lifecycle** + repoint UI | High — headline RE feature | **S** | backbone |
| **Branded landing page + lead-capture form** wired to existing `inquiry-store` | High — owns the experience, captures leads in-pipeline | **M** | backbone; reuses existing inquiry flow |
| **Per-tenant custom domain** (`qr.brand.com` CNAME + SSL) | High — luxury trust signal | **M** | backbone; Vercel domains API |
| **Saved brand-template per tenant** + CSV bulk minting with per-row UTM | High — agency-scale on-brand output | **M** | backbone |
| **Smart routing + geofencing + expiry** as rules at the redirect step | High — "one code, many outcomes" upsell | **M** | backbone (all are conditional logic on the same hop) |
| **Retargeting pixels** on the redirect/landing | Medium — offline→online attribution; strong agency upsell | **S** | landing page |
| **Signed/verifiable QR** + verify page | Medium — trust differentiator amid quishing surge | **M** | brand signing key |

**Opinion:** The backbone (first two rows) is the make-or-break investment. Treat **redirect uptime as a hard SLA** — a dead resolver means dead yard signs across a brokerage ([Wikipedia caveat](https://en.wikipedia.org/wiki/Dynamic_QR_code)). This is the argument for **self-hosting the redirect on Vercel Edge** rather than reselling a third party. Once the redirect-and-log layer exists, smart routing / geofencing / expiry / A-B are *all just conditional logic at the same hop* — build them as one rules engine, not separate features.

### (c) Ambitious / frontier — the luxury moat

| Item | Value | Effort | Dependencies |
|---|---|---|---|
| **AI-art diffusion QR** (QR Monster + decode-verification pass), async premium-asset generator | Very high — the signature "wow"; Flowcode/Uniqode lack it | **L** | GPU/hosted SD+ControlNet API |
| **Halftone / QArt image-in-code** (deterministic, print-safe) | High — classier than diffusion for permanent signage | **L** | Python microservice (pyqart/halftone) |
| **Animated GIF/MP4 QR** export | Medium — digital signage + social | **M** | qrcode.ing-style pipeline or amazing-qr service |
| **Apple/Google Wallet stay passes** | High (hospitality) — most premium-feeling feature | **L** | PassKit + Apple signing certs + PMS data |
| **WebAR virtual staging** code type | High — buyer "wow" from the driveway | **L** | GLB/USDZ models per listing |
| **Multi-tenant white-label dashboard** + branded report emails + REST API/Zapier | High — productizes beyond one client (reseller model, ~80% margins per [QRCodeChimp](https://www.qrcodechimp.com/reseller-solution)) | **L** | backbone + org isolation |
| **NFC+QR combo** (NTAG 424 DNA) for ultra-premium physical | Medium — narrow but unmatched authenticity | **L** | hardware procurement |
| **rMQR** for slim sign-rider/brochure-margin layouts | Low-Medium — distinctive, rarely seen | **M** | Zint/rmqrcode service + square fallback |

**Opinion:** Within (c), prioritize **AI-art QR** and **Wallet passes** — they are the two features that make Trajan-QR unmistakably a *luxury* tool rather than a generic generator, and the first directly out-features Flowcode/Uniqode. Treat **multi-tenant white-label** as the business-model unlock only if Trajan-QR is productized beyond Wilson; the proven tiering map is free/static → custom-domain+bulk+API → full white-label/reseller ([QR Tiger](https://www.qrcode-tiger.com/how-to-resell-qr-codes-as-an-agent-to-your-customers)). Defer NFC and rMQR; they're narrow.

---

## 6. Technical recommendations

### Rendering core: keep qr-code-styling, add two encoders
`qr-code-styling` is the right **primary client-side renderer** — it's the open-source standard for branded codes (gradients, 6 dot styles, independent corner-square/corner-dot shapes, center logo with `hideBackgroundDots`), MIT, dual SVG/Canvas, and `getRawData()` returns a Blob (browser) or Buffer (Node) ([repo](https://github.com/kozakdenys/qr-code-styling)). **It is *not* enough alone** for a high-budget print build:

- **Add `node-qrcode`** ([repo](https://github.com/soldair/node-qrcode), >1M downloads/wk) as the **server-side correctness workhorse** — battle-tested ECC/encoding edge cases, SVG-string output you can post-process, and exact scale-factor control for hitting a target DPI. Use it for bulk/webhook generation and as the guaranteed-correct fallback when styling isn't needed.
- **Add `segno`** (Python, [docs](https://segno.readthedocs.io/en/stable/comparison-qrcode-libs.html)) as a **small serverless microservice** for the spec-complete cases qr-code-styling can't touch: **Micro QR, Structured Append, Hanzi, and print-grade EPS/PDF/LaTeX** output for luxury collateral. It's the most spec-complete OSS generator in any language.
- **Consider `fast_qr` (Rust→Wasm)** ([repo](https://github.com/erwanvivien/fast_qr), ~6.5–7.85× faster than the Rust `qrcode` crate) for **live-preview encoding on every keystroke** and Vercel Edge generation. Hand its raw matrix to qr-code-styling theming.
- For the *do-everything backend* including rMQR + Micro QR with consistent SVG/EPS, **Zint** ([zint.org.uk](https://zint.org.uk/)) is the single-engine option.

**Export contract (do this regardless):** SVG as the canonical download (resolution-independent, DPI handled by the RIP), plus a server-rendered **600-DPI PNG** sized to the requested print dimensions, auto-enforcing the **4-module quiet zone** and a bleed-safe margin ([print best-practice](https://imqrscan.com/blogs/qr-codes-in-print)). SVG sidesteps the "exported at wrong size = blurry" raster trap entirely.

### Dynamic codes & analytics
The architecture is a three-stage pipeline ([xcan explainer](https://xcan.it/qr-code-knowledge/dynamic-qr-code-redirect-systems-explained/), [Wikipedia](https://en.wikipedia.org/wiki/Dynamic_QR_code)):

1. **DB mapping** — a `codes` table `(id, tenant_id, destination, status, rules_json, created_at)`. Use **Vercel Postgres/Neon** for relational analytics queries, or **Vercel KV** for the hot redirect lookup with Postgres for the event log. The QR encodes only `qr.brand.com/r/:id` — low module density means it scans faster on small print and under poor light.
2. **`/r/:id` redirect on Vercel Edge** — receive the GET, **log the scan event *before* forwarding** (timestamp, IP-derived geo, UA-parsed device/OS) so the event is guaranteed even if the destination later fails. Then issue a **302/307** (keep the URL mutable). All "advanced" features — device/geo/time routing, A/B, geofence (point-in-circle + nearest-neighbor + default fallback), scan-count expiry (atomic counter), password/lead-capture gate — are conditional logic at this one step. Build them as a single `rules_json` evaluator.
3. **Analytics store** — append scan events to Postgres; aggregate for the dashboard (scans over time, device split, location heatmap). Group codes by listing/agent/region with campaign tags + per-row UTMs for seller CSV exports ([Bitly Campaigns model](https://bitly.com/blog/dynamic-qr-codes/)).

**Reliability is the hard SLA** — millisecond redirect, edge-cached, CDN-fronted, graceful fallback. Self-host this layer; never resell a third party whose lapse breaks every printed sign.

### Branded short domain
Per-tenant CNAME (`qr` → your edge host) so the scanned URL is on the brokerage domain, with vendor-managed SSL after propagation ([Uniqode pattern](https://docs.uniqode.com/en/articles/5039457-setting-up-your-custom-domain)). Provision via the Vercel Domains API.

### AI QR art
Two production paths, both async (not live-preview):
- **Self-host** [QR Code Monster v2](https://huggingface.co/monster-labs/control_v1p_sd15_qrcode_monster) via HF `diffusers` (`StableDiffusionControlNetPipeline`) on a GPU worker. Expose one **"scannability vs artistry" slider** that maps to `controlnet_conditioning_scale` + start/end control-step timing ([AI QR 101](https://antfu.me/posts/ai-qrcode-101)). Stack a brightness/IoC-Lab ControlNet as auxiliary.
- **Or call a hosted API** ([QR Diffusion](https://qrdiffusion.com/)) to avoid GPU ops.

Either way, **run a decode-verification pass** (DiffQRCoder-style, or just attempt to decode the output across simulated conditions) before delivering to a client. For deterministic print-safe assets where diffusion risk is unacceptable, route to the **Python QArt/halftone microservice** ([pyqart](https://github.com/7sDream/pyqart), [halftone](https://github.com/ldpalves/halftoneQrcode)) instead. Note **`amazing-qr` is GPLv3** — run it as an isolated CLI/service, never linked into the proprietary Next.js codebase.

### Wallet passes, animated, signed
- **Wallet:** [PassKit](https://passkit.com/digital-boarding-pass/) API + Apple signing certs; generate per-stay passes server-side.
- **Animated:** GIF/MP4 pipeline (qrcode.ing-style rules) or `amazing-qr` as an isolated service.
- **Signed QR:** sign the payload with a per-tenant ECDSA key, ship a lightweight `/verify` page that checks the signature against the brokerage public key ([Certifichain approach](https://dl.acm.org/doi/full/10.1145/3754458)).

### Suggested stack summary
- **Client editor:** `qr-code-styling` (+ optional `fast_qr` Wasm for live preview)
- **Server correctness/bulk:** `node-qrcode` in Next.js Route Handlers
- **Spec-complete + print vector (Micro QR, Structured Append, EPS/PDF):** `segno` microservice (or `Zint` for rMQR too)
- **Dynamic/analytics:** Vercel Edge `/r/:id` + Postgres (Neon/Vercel Postgres) + KV hot-path
- **AI art:** GPU worker (QR Monster v2 + diffusers) or hosted QR Diffusion API, with decode-verification
- **Deterministic art:** Python QArt/halftone microservice
- **Wallet/animated/signed:** PassKit; isolated GPL services; ECDSA + verify page

The throughline: **build the dynamic redirect-and-log backbone once, on your own edge infra, and nearly every differentiator becomes a thin layer on top of it.**