import { describe, expect, it, vi } from 'vitest';

vi.mock('node:dns/promises', () => ({
  lookup: vi.fn(async (hostname: string) => {
    if (hostname === 'example.com') {
      return [{ address: '93.184.216.34', family: 4 }];
    }
    throw Object.assign(new Error('ENOTFOUND'), { code: 'ENOTFOUND' });
  }),
}));

import {
  assertPublicUrl,
  isBlockedAddress,
  UrlGuardError,
} from '../../server/role-fit/url-guard';

async function guardFailure(url: string): Promise<string> {
  try {
    await assertPublicUrl(url);
  } catch (error) {
    if (error instanceof UrlGuardError) return error.code;
    return 'unexpected';
  }
  return 'allowed';
}

describe('address classification', () => {
  it('blocks every private, loopback, and link-local IPv4 range', () => {
    const blocked = [
      '0.0.0.0',
      '10.1.2.3',
      '100.64.0.1',
      '127.0.0.1',
      '169.254.169.254', // cloud metadata
      '172.16.0.1',
      '172.31.255.255',
      '192.168.1.1',
      '198.18.0.1',
      '224.0.0.1',
      '255.255.255.255',
    ];

    for (const address of blocked) {
      expect(isBlockedAddress(address, 4), address).toBe(true);
    }
  });

  it('allows ordinary public IPv4 addresses', () => {
    for (const address of ['8.8.8.8', '1.1.1.1', '172.32.0.1', '99.83.1.1']) {
      expect(isBlockedAddress(address, 4), address).toBe(false);
    }
  });

  it('blocks loopback, unique-local, and link-local IPv6', () => {
    for (const address of ['::1', '::', 'fc00::1', 'fd12:3456::1', 'fe80::1']) {
      expect(isBlockedAddress(address, 6), address).toBe(true);
    }

    expect(isBlockedAddress('2606:4700::1111', 6)).toBe(false);
  });

  it('blocks non-global, documentation, dummy, and SRv6 IPv6 prefixes at their boundaries', () => {
    for (const address of [
      '3fff::',
      '3fff:fff:ffff::1',
      '100:0:0:1::1',
      '100:0:0:2::1',
      '5f00:ffff::1',
      '5f01::1',
      'fe00::1',
      '2001:10::1',
      '2001:20::1',
    ]) {
      expect(isBlockedAddress(address, 6), address).toBe(true);
    }
    for (const address of ['3fff:1000::1', '2606:4700::1111']) {
      expect(isBlockedAddress(address, 6), address).toBe(false);
    }
  });

  it('applies the IPv4 rules to IPv4-mapped IPv6 in both dotted and hex forms', () => {
    expect(isBlockedAddress('::ffff:127.0.0.1', 6)).toBe(true);
    expect(isBlockedAddress('::ffff:169.254.169.254', 6)).toBe(true);
    expect(isBlockedAddress('::ffff:a9fe:a9fe', 6)).toBe(true);
    expect(isBlockedAddress('::ffff:a00:1', 6)).toBe(true);
    expect(isBlockedAddress('0:0:0:0:0:ffff:7f00:1', 6)).toBe(true);
    expect(isBlockedAddress('::ffff:6440:1', 6)).toBe(true); // 100.64.0.1 CGNAT
    expect(isBlockedAddress('::ffff:8.8.8.8', 6)).toBe(false);
    expect(isBlockedAddress('::ffff:808:808', 6)).toBe(false);
  });

  it('applies IPv4 rules to RFC 6052 NAT64 and blocks RFC 8215 local-use NAT64', () => {
    expect(isBlockedAddress('64:ff9b::a00:1', 6)).toBe(true); // 10.0.0.1
    expect(isBlockedAddress('64:ff9b::a9fe:a9fe', 6)).toBe(true); // 169.254.169.254
    expect(isBlockedAddress('64:ff9b::6440:1', 6)).toBe(true); // 100.64.0.1 CGNAT
    expect(isBlockedAddress('64:ff9b:1::808:808', 6)).toBe(true); // RFC 8215 local-use
    expect(isBlockedAddress('64:ff9b::3ae:ff75', 6)).toBe(false); // DNS64 public 3.174.255.117
  });

  it('blocks 6to4, Teredo, IPv4-compatible, and malformed IPv6 ranges', () => {
    for (const address of [
      '64:ff9b:1::1',
      '2002:7f00:1::',
      '2001:0::1',
      '2001:db8::1',
      '100::1',
      '::10.0.0.1',
      '::ffff:0:10.0.0.1',
      'fec0::1',
      'not-an-ip',
    ]) {
      expect(isBlockedAddress(address, 6), address).toBe(true);
    }
  });
});

describe('assertPublicUrl', () => {
  it('requires https', async () => {
    expect(await guardFailure('http://example.com/job')).toBe('not-https');
    expect(await guardFailure('file:///etc/passwd')).toBe('not-https');
  });

  it('rejects malformed input', async () => {
    expect(await guardFailure('not a url')).toBe('invalid-url');
  });

  it('rejects embedded credentials', async () => {
    expect(await guardFailure('https://user:pw@example.com/')).toBe(
      'invalid-url'
    );
  });

  it('blocks local and internal hostnames without resolving them', async () => {
    for (const host of [
      'https://localhost/x',
      'https://localhost./x',
      'https://api.localhost/x',
      'https://printer.local/x',
      'https://vault.internal/x',
      'https://metadata.google.internal/x',
      'https://metadata.google.internal./x',
    ]) {
      expect(await guardFailure(host), host).toBe('blocked-host');
    }
  });

  it('blocks literal private addresses through WHATWG URL canonicalization', async () => {
    for (const host of [
      'https://169.254.169.254/latest/meta-data/',
      'https://127.0.0.1/admin',
      'https://127.1/admin',
      'https://0x7f000001/admin',
      'https://2130706433/admin',
      'https://10.0.0.5/internal',
      'https://100.64.0.1/tailnet',
      'https://[::1]/admin',
      'https://[fd00::1]/admin',
      'https://[::ffff:a9fe:a9fe]/latest/meta-data/',
      'https://[::ffff:169.254.169.254]/latest/meta-data/',
      'https://[::ffff:10.0.0.1]/internal',
      'https://[0:0:0:0:0:ffff:7f00:1]/admin',
      'https://[64:ff9b::a00:1]/internal',
      'https://[64:ff9b:1::a00:1]/internal',
      'https://[2002:7f00:1::]/admin',
      'https://[2001:0::1]/admin',
    ]) {
      expect(await guardFailure(host), host).toBe('blocked-address');
    }
  });

  it('blocks non-443 ports on https links', async () => {
    expect(await guardFailure('https://example.com:8443/careers/1')).toBe(
      'blocked-host'
    );
    expect(await guardFailure('https://1.1.1.1:22/')).toBe('blocked-host');
    const explicit443 = await assertPublicUrl(
      'https://example.com:443/careers/1'
    );
    expect(explicit443.hostname).toBe('example.com');
  });

  it('allows a public https url', async () => {
    const url = await assertPublicUrl('https://example.com/careers/1');
    expect(url.hostname).toBe('example.com');
  });
});
