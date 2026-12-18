import { lookup } from 'node:dns/promises';
import { isIP } from 'node:net';

/**
 * Guards for fetching a visitor-supplied URL server-side.
 *
 * Fetching an arbitrary URL from the server is server-side request forgery by
 * default: the caller picks the destination and our network position does the
 * asking. These checks keep the endpoint pointed at the public internet.
 */

export type UrlGuardFailure =
  | 'invalid-url'
  | 'not-https'
  | 'blocked-host'
  | 'blocked-address';

export class UrlGuardError extends Error {
  readonly code: UrlGuardFailure;

  constructor(code: UrlGuardFailure, message: string) {
    super(message);
    this.name = 'UrlGuardError';
    this.code = code;
  }
}

const BLOCKED_HOST_MESSAGE =
  'That host cannot be loaded. Paste the description instead.';

/** Hostnames that never resolve anywhere useful and often resolve somewhere dangerous. */
const BLOCKED_HOST_PATTERNS = [
  /^localhost$/i,
  /\.localhost$/i,
  /\.local$/i,
  /\.internal$/i,
  /\.intranet$/i,
  /^metadata(\.google\.internal)?$/i,
];

function ipv4ToInt(address: string): number | null {
  const parts = address.split('.');
  if (parts.length !== 4) return null;

  let value = 0;
  for (const part of parts) {
    if (!/^\d{1,3}$/.test(part)) return null;
    const octet = Number(part);
    if (octet > 255) return null;
    value = value * 256 + octet;
  }

  return value;
}

/** CIDR blocks that are private, local, or otherwise not the public internet. */
const BLOCKED_V4_RANGES: Array<[string, number]> = [
  ['0.0.0.0', 8], // "this network"
  ['10.0.0.0', 8], // private
  ['100.64.0.0', 10], // carrier-grade NAT
  ['127.0.0.0', 8], // loopback
  ['169.254.0.0', 16], // link-local, includes cloud metadata at 169.254.169.254
  ['172.16.0.0', 12], // private
  ['192.0.0.0', 24], // IETF protocol assignments
  ['192.0.2.0', 24], // documentation
  ['192.168.0.0', 16], // private
  ['198.18.0.0', 15], // benchmarking
  ['198.51.100.0', 24], // documentation
  ['203.0.113.0', 24], // documentation
  ['224.0.0.0', 4], // multicast
  ['240.0.0.0', 4], // reserved, includes broadcast
];

function isBlockedIpv4Int(value: number): boolean {
  return BLOCKED_V4_RANGES.some(([base, bits]) => {
    const baseValue = ipv4ToInt(base);
    if (baseValue === null) return false;
    const mask = bits === 0 ? 0 : (-1 << (32 - bits)) >>> 0;
    return (value & mask) >>> 0 === (baseValue & mask) >>> 0;
  });
}

function isBlockedIpv4(address: string): boolean {
  const value = ipv4ToInt(address);
  if (value === null) return true;
  return isBlockedIpv4Int(value);
}

/**
 * Parse any IPv6 literal (compressed, full, or with an embedded dotted-quad
 * IPv4 suffix) into 8 exact 16-bit hextets. Returns null on malformed input so
 * callers fail closed.
 */
function parseIpv6Hextets(raw: string): number[] | null {
  const normalized = raw.toLowerCase().split('%')[0];
  if (!normalized) return null;

  const halves = normalized.split('::');
  if (halves.length > 2) return null;

  const parseSide = (side: string, allowIpv4Tail: boolean): number[] | null => {
    if (!side) return [];
    const tokens = side.split(':');
    const out: number[] = [];

    for (let i = 0; i < tokens.length; i += 1) {
      const token = tokens[i];
      if (allowIpv4Tail && i === tokens.length - 1 && token.includes('.')) {
        const v4 = ipv4ToInt(token);
        if (v4 === null) return null;
        out.push((v4 >>> 16) & 0xffff, v4 & 0xffff);
      } else {
        if (!/^[0-9a-f]{1,4}$/.test(token)) return null;
        out.push(Number.parseInt(token, 16));
      }
    }

    return out;
  };

  if (halves.length === 1) {
    const groups = parseSide(halves[0], true);
    return groups && groups.length === 8 ? groups : null;
  }

  const left = parseSide(halves[0], false);
  const right = parseSide(halves[1], true);
  if (!left || !right) return null;

  const missing = 8 - (left.length + right.length);
  if (missing < 1) return null;

  return [...left, ...new Array<number>(missing).fill(0), ...right];
}

function isBlockedIpv6(address: string): boolean {
  const h = parseIpv6Hextets(address);
  if (!h) return true;

  const allZeroPrefix =
    h[0] === 0 && h[1] === 0 && h[2] === 0 && h[3] === 0 && h[4] === 0;

  // Unspecified (::), loopback (::1), and deprecated IPv4-compatible (::/96).
  if (allZeroPrefix && h[5] === 0) return true;

  // IPv4-mapped (::ffff:0:0/96) inherits IPv4 rules in both hex and dotted forms
  // (WHATWG URL canonicalizes `::ffff:10.0.0.1` to `::ffff:a00:1`).
  if (allZeroPrefix && h[5] === 0xffff) {
    const v4 = ((h[6] << 16) | h[7]) >>> 0;
    return isBlockedIpv4Int(v4);
  }

  // IPv4-translated (::ffff:0:0:0/96)
  if (
    h[0] === 0 &&
    h[1] === 0 &&
    h[2] === 0 &&
    h[3] === 0 &&
    h[4] === 0xffff &&
    h[5] === 0
  ) {
    return true;
  }

  // NAT64 well-known prefix (64:ff9b::/96, RFC 6052) embeds an IPv4 address in
  // the low 32 bits (synthesized by DNS64 resolvers for IPv4-only public hosts).
  // Inherit IPv4 CIDR rules so private/metadata/CGNAT targets stay blocked while
  // DNS64-synthesized public IPv4 hosts remain reachable.
  if (
    h[0] === 0x0064 &&
    h[1] === 0xff9b &&
    h[2] === 0 &&
    h[3] === 0 &&
    h[4] === 0 &&
    h[5] === 0
  ) {
    const v4 = ((h[6] << 16) | h[7]) >>> 0;
    return isBlockedIpv4Int(v4);
  }

  // NAT64 local-use prefix (64:ff9b:1::/48, RFC 8215) is always private/local.
  if (h[0] === 0x0064 && h[1] === 0xff9b && h[2] === 0x0001) {
    return true;
  }

  // Fail closed: outside IPv4-mapped and NAT64 well-known prefixes above, only
  // IANA Global Unicast space (2000::/3) is reachable on the public internet.
  if ((h[0] & 0xe000) !== 0x2000) {
    return true;
  }

  // Non-globally-routable allocations inside 2000::/3:
  // - Teredo (2001:0000::/32)
  // - Benchmarking (2001:2::/48)
  // - ORCHID / ORCHIDv2 (2001:10::/28, 2001:20::/28)
  // - Documentation (2001:db8::/32, 3fff::/20)
  // - 6to4 (2002::/16, embeds an arbitrary IPv4 address)
  if (
    h[0] === 0x2001 &&
    (h[1] === 0x0000 ||
      (h[1] === 0x0002 && h[2] === 0x0000) ||
      (h[1] & 0xfff0) === 0x0010 ||
      (h[1] & 0xfff0) === 0x0020 ||
      h[1] === 0x0db8)
  ) {
    return true;
  }
  if (h[0] === 0x2002) return true;
  if (h[0] === 0x3fff && (h[1] & 0xf000) === 0) return true;

  return false;
}

export function isBlockedAddress(address: string, family: number): boolean {
  return family === 6 ? isBlockedIpv6(address) : isBlockedIpv4(address);
}

/**
 * Validate a URL and confirm every address its hostname resolves to is public.
 *
 * Resolution happens before the connection, so a name that points at a private
 * address is rejected rather than fetched. A rebind between this check and the
 * request remains theoretically possible; the endpoint sits in front of no
 * private network and returns only extracted page text, which keeps the
 * residual value of that race low.
 */
export async function assertPublicUrl(rawUrl: string): Promise<URL> {
  let url: URL;

  try {
    url = new URL(rawUrl);
  } catch {
    throw new UrlGuardError('invalid-url', 'That is not a valid URL.');
  }

  if (url.protocol !== 'https:') {
    throw new UrlGuardError('not-https', 'Only https:// links can be loaded.');
  }

  if (url.username || url.password) {
    throw new UrlGuardError(
      'invalid-url',
      'Remove the credentials from the link before loading it.'
    );
  }

  if (url.port && url.port !== '443') {
    throw new UrlGuardError('blocked-host', BLOCKED_HOST_MESSAGE);
  }

  const hostname = url.hostname.replace(/^\[|\]$/g, '');
  const canonicalHost = hostname.replace(/\.+$/, '');

  if (
    !canonicalHost ||
    BLOCKED_HOST_PATTERNS.some((pattern) => pattern.test(canonicalHost))
  ) {
    throw new UrlGuardError('blocked-host', BLOCKED_HOST_MESSAGE);
  }

  // A literal IP in the URL skips DNS, so classify it directly via node:net.
  const ipFamily = isIP(hostname);
  if (ipFamily === 4 || ipFamily === 6) {
    if (isBlockedAddress(hostname, ipFamily)) {
      throw new UrlGuardError('blocked-address', BLOCKED_HOST_MESSAGE);
    }
    return url;
  }

  if (hostname.includes(':')) {
    throw new UrlGuardError('blocked-address', BLOCKED_HOST_MESSAGE);
  }

  let addresses: Array<{ address: string; family: number }>;

  try {
    addresses = await lookup(hostname, { all: true });
  } catch {
    throw new UrlGuardError(
      'blocked-host',
      'That link’s domain could not be resolved. Paste the description instead.'
    );
  }

  if (addresses.length === 0) {
    throw new UrlGuardError(
      'blocked-host',
      'That link’s domain could not be resolved. Paste the description instead.'
    );
  }

  for (const entry of addresses) {
    if (isBlockedAddress(entry.address, entry.family)) {
      throw new UrlGuardError('blocked-address', BLOCKED_HOST_MESSAGE);
    }
  }

  return url;
}
