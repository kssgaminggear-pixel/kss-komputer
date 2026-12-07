import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('next/cache', () => ({ cacheTag: () => {}, cacheLife: () => {} }));

import { GET } from '@/app/api/cron/payments/route';

const call = (authorization?: string) =>
  GET(new Request('http://localhost/api/cron/payments', { headers: authorization ? { authorization } : {} }));

afterEach(() => {
  vi.unstubAllEnvs();
  (globalThis as typeof globalThis & { __kssDb?: unknown }).__kssDb = undefined;
});

describe('cron pembayaran', () => {
  it('tanpa CRON_SECRET 503, rahasia salah 401, benar 200', async () => {
    vi.stubEnv('CRON_SECRET', '');
    expect((await call('Bearer apa-saja')).status).toBe(503);

    vi.stubEnv('CRON_SECRET', 'rahasia-palsu-uji');
    expect((await call()).status).toBe(401);
    expect((await call('Bearer salah')).status).toBe(401);
    expect((await call('rahasia-palsu-uji')).status).toBe(401);
    const ok = await call('Bearer rahasia-palsu-uji');
    expect(ok.status).toBe(200);
    expect(await ok.json()).toMatchObject({ ok: true });
  });
});
