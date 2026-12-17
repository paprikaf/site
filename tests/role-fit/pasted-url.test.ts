import { describe, expect, it } from 'vitest';
import { detectPastedUrl } from '../../src/features/role-fit/pasted-url';

describe('detectPastedUrl', () => {
  it('recognizes a single HTTPS link, including IPv6 literals', () => {
    expect(
      detectPastedUrl('  HTTPS://Jobs.Example.org/123?q=full%20time\n')
    ).toBe('https://jobs.example.org/123?q=full%20time');
    expect(detectPastedUrl('https://[2606:4700::1111]:8443/job')).toBe(
      'https://[2606:4700::1111]:8443/job'
    );
  });

  it('ignores credentials, even if only one field is present', () => {
    for (const auth of [
      'name',
      ':password',
      'name:password',
      'name%40work:password',
    ]) {
      expect(detectPastedUrl(`https://${auth}@example.org/job`)).toBeNull();
    }
  });

  it('ignores prose, malformed links, oversized input, and unsupported protocols', () => {
    for (const input of [
      '',
      'https://',
      'https:///example.org',
      'https://[broken]',
      'https://localhost',
      'https://example.org/job description',
      'See https://example.org/job',
      'http://example.org/job',
      'ftp://example.org',
      'file:///tmp/role',
      'javascript:alert(1)',
      'https://example.org/' + 'a'.repeat(2048),
    ]) {
      expect(detectPastedUrl(input), input).toBeNull();
    }
  });
});
