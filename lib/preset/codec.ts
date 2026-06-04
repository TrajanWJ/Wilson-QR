// Stateless preset <-> URL string codec. The first character tags the scheme so
// the decoder is self-describing and new schemes can be added without breaking
// old links:
//   L = lz-string of versioned JSON (default, compact)
//   B = base64url of versioned JSON (debug / no-decompress fallback)
import {
  compressToEncodedURIComponent,
  decompressFromEncodedURIComponent,
} from "lz-string";
import { PRESET_VERSION, validatePreset, type Preset } from "./schema";

const SCHEME_LZ = "L";
const SCHEME_B64 = "B";

function toBase64Url(json: string): string {
  const bytes = new TextEncoder().encode(json);
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function fromBase64Url(s: string): string {
  const b64 = s.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64.padEnd(Math.ceil(b64.length / 4) * 4, "="));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function encodePreset(
  preset: Preset,
  opts: { scheme?: "lz" | "b64" } = {},
): string {
  const json = JSON.stringify({ ...preset, v: PRESET_VERSION });
  if (opts.scheme === "b64") return SCHEME_B64 + toBase64Url(json);
  return SCHEME_LZ + compressToEncodedURIComponent(json);
}

export type DecodeResult =
  | { ok: true; preset: Preset }
  | {
      ok: false;
      reason:
        | "empty"
        | "corrupt"
        | "unsupported-scheme"
        | "invalid-shape"
        | "version-too-new";
    };

export function decodePreset(raw: string | null | undefined): DecodeResult {
  if (!raw) return { ok: false, reason: "empty" };
  const scheme = raw[0];
  const body = raw.slice(1);
  let json: string | null = null;
  try {
    if (scheme === SCHEME_LZ) json = decompressFromEncodedURIComponent(body);
    else if (scheme === SCHEME_B64) json = fromBase64Url(body);
    else return { ok: false, reason: "unsupported-scheme" };
  } catch {
    return { ok: false, reason: "corrupt" };
  }
  if (!json) return { ok: false, reason: "corrupt" };
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return { ok: false, reason: "corrupt" };
  }
  return validatePreset(parsed);
}

/** Read a client id from a preset string without fully trusting it. */
export function clientIdFromPreset(raw: string | null | undefined): string | null {
  const r = decodePreset(raw);
  return r.ok && r.preset.clientId ? r.preset.clientId : null;
}
