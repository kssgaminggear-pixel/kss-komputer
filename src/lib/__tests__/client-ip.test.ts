import { describe, expect, it } from 'vitest';
import { clientIp } from '@/lib/client-ip';

const h = (init: Record<string, string>) => new Headers(init);

describe('clientIp', () => {
  it('memakai x-forwarded-for di Vercel/lokal', () => {
    expect(clientIp(h({ 'x-forwarded-for': '1.1.1.1, 2.2.2.2' }), {})).toBe('1.1.1.1');
    expect(clientIp(h({ 'x-real-ip': '3.3.3.3' }), {})).toBe('3.3.3.3');
    expect(clientIp(h({}), {})).toBe('unknown');
  });

  it('di belakang Cloudflare hanya percaya cf-connecting-ip', () => {
    const env = { TRUSTED_PROXY: 'cloudflare' };
    expect(clientIp(h({ 'x-forwarded-for': '9.9.9.9', 'cf-connecting-ip': '4.4.4.4' }), env)).toBe('4.4.4.4');
    expect(clientIp(h({ 'x-forwarded-for': '9.9.9.9' }), env)).toBe('unknown');
  });
});
