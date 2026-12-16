/**
 * Plain text rules for the `TEXT` wire packet.
 * Source: decisions.md D-025 and docs/06-protocol-and-tech-spec.md section 3.
 *
 * A note is user data, so its line breaks, blank lines, leading spaces, tabs and
 * trailing spaces all survive the composer, the wire, the card and Copy. Only
 * the outer blank edges are dropped and only the line ending style is unified.
 *
 * Pure on purpose: no React, no DOM global at module scope, no PeerJS. The Node
 * test harness compiles this file directly.
 */

/** UTF-8 budget for one note. 65,536 bytes is 64 KiB. */
export const MAX_TEXT_BYTES = 65536

/** CRLF and a lone CR both collapse to LF. */
const CARRIAGE_RETURN = /\r\n?/g

let cachedEncoder: TextEncoder | null = null

/**
 * Converts CRLF and CR to LF, removes blank lines at the start and end only,
 * and keeps every internal character exactly as typed.
 *
 * Returns an empty string when nothing but whitespace remains.
 */
export function normalizeTextPayload(value: string): string {
  const lines = value.replace(CARRIAGE_RETURN, '\n').split('\n')

  let first = 0
  let last = lines.length

  // A line counts as outer padding only when it holds no visible character.
  // Spaces and tabs inside a kept line are never touched.
  while (first < last && lines[first].trim().length === 0) first += 1
  while (last > first && lines[last - 1].trim().length === 0) last -= 1

  return lines.slice(first, last).join('\n')
}

/** UTF-8 byte count. Never the UTF-16 code unit count. */
export function textByteLength(value: string): number {
  return utf8ByteLength(value)
}

/** True while the UTF-8 payload fits the 64 KiB note budget. */
export function isTextWithinBudget(value: string): boolean {
  return textByteLength(value) <= MAX_TEXT_BYTES
}

/** LF separated line count. An empty string has zero lines. */
export function textLineCount(value: string): number {
  if (value.length === 0) return 0
  return value.split('\n').length
}

function utf8ByteLength(value: string): number {
  if (typeof TextEncoder !== 'function') return percentEncodedByteLength(value)

  cachedEncoder ??= new TextEncoder()
  return cachedEncoder.encode(value).length
}

/**
 * Fallback for a harness without `TextEncoder`.
 * Percent encoding expands every non ASCII byte to three ASCII characters, so
 * subtracting the escapes recovers the UTF-8 length that `encodeURIComponent`
 * itself would produce.
 */
function percentEncodedByteLength(value: string): number {
  const encoded = encodeURIComponent(value)
  const escapes = encoded.match(/%[0-9A-F]{2}/gi)
  return encoded.length - (escapes ? escapes.length * 2 : 0)
}
