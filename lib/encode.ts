// Content encoders: turn structured form input into the raw string a QR holds.

export type ContentMode = "url" | "wifi" | "vcard" | "raw";

export interface UrlInput {
  url: string;
}

export interface WifiInput {
  ssid: string;
  password: string;
  encryption: "WPA" | "WEP" | "nopass";
  hidden: boolean;
}

export interface VCardInput {
  firstName: string;
  lastName: string;
  org: string;
  title: string;
  phone: string;
  email: string;
  url: string;
}

export interface RawInput {
  data: string;
}

// Escape reserved characters in WiFi payloads per the MECARD-style spec.
function escapeWifi(value: string): string {
  return value.replace(/([\\;,:"])/g, "\\$1");
}

export function encodeUrl(input: UrlInput): string {
  const raw = input.url.trim();
  if (!raw) return "";
  // Prepend https:// when the user omits a scheme (but leave mailto:, tel:, etc).
  if (/^[a-z][a-z0-9+.-]*:/i.test(raw)) return raw;
  return `https://${raw}`;
}

export function encodeWifi(input: WifiInput): string {
  if (!input.ssid.trim()) return "";
  const parts = [`T:${input.encryption}`, `S:${escapeWifi(input.ssid)}`];
  if (input.encryption !== "nopass") {
    parts.push(`P:${escapeWifi(input.password)}`);
  }
  if (input.hidden) parts.push("H:true");
  return `WIFI:${parts.join(";")};;`;
}

export function encodeVCard(input: VCardInput): string {
  const name = `${input.lastName};${input.firstName};;;`;
  const display = `${input.firstName} ${input.lastName}`.trim();
  const lines = ["BEGIN:VCARD", "VERSION:3.0", `N:${name}`, `FN:${display}`];
  if (input.org.trim()) lines.push(`ORG:${input.org.trim()}`);
  if (input.title.trim()) lines.push(`TITLE:${input.title.trim()}`);
  if (input.phone.trim()) lines.push(`TEL;TYPE=CELL:${input.phone.trim()}`);
  if (input.email.trim()) lines.push(`EMAIL:${input.email.trim()}`);
  if (input.url.trim()) lines.push(`URL:${input.url.trim()}`);
  lines.push("END:VCARD");
  // vCard requires CRLF line breaks.
  return lines.join("\r\n");
}

export function encodeRaw(input: RawInput): string {
  return input.data;
}
