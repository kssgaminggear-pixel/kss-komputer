import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { getCsProvider, getCsUpstreamChain, isCsConfigured, isPrivateBase, probeCsAnswer } from '@/lib/cs-health';

const ENV_KEYS = ['NINEROUTER_BASE_URL', 'NINEROUTER_API_KEY', 'VERCEL', 'ANTHROPIC_API_KEY', 'CS_AI_PROVIDER', 'CS_AGY_GATEWAY_URL'] as const;
const saved = Object.fromEntries(ENV_KEYS.map((key) => [key, process.env[key]]));

beforeEach(() => {
  // Tes ini menguji jalur 9Router; kunci Anthropic di lingkungan pengembang tidak boleh ikut.
  delete process.env.ANTHROPIC_API_KEY;
  delete process.env.CS_AI_PROVIDER;
  delete process.env.CS_AGY_GATEWAY_URL;
  // Hermetik: sinkron memuat ~/.kss-sync/.env (NINEROUTER_BASE_URL) ke lingkungan yang diwarisi npm test.
  delete process.env.NINEROUTER_BASE_URL;
  delete process.env.VERCEL;
});

afterEach(() => {
  vi.unstubAllGlobals();
  for (const key of ENV_KEYS) {
    const value = saved[key];
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

describe('isPrivateBase', () => {
  it('menolak host loopback dan jaringan privat', () => {
    for (const url of [
      'http://localhost:20128/v1',
      'http://127.0.0.1:20128/v1',
      'http://10.1.2.3/v1',
      'http://192.168.1.9/v1',
      'http://172.16.0.4/v1',
    ]) {
      expect(isPrivateBase(url)).toBe(true);
    }
  });

  it('menerima host publik dan URL tidak valid dianggap privat', () => {
    expect(isPrivateBase('https://api.9router.ai/v1')).toBe(false);
    expect(isPrivateBase('bukan-url')).toBe(true);
  });
});

describe('isCsConfigured', () => {
  it('butuh API key', () => {
    process.env.NINEROUTER_API_KEY = '';
    expect(isCsConfigured()).toBe(false);
  });

  it('menolak upstream privat saat berjalan di Vercel', () => {
    process.env.NINEROUTER_API_KEY = 'test-key';
    process.env.NINEROUTER_BASE_URL = 'http://127.0.0.1:20128/v1';
    process.env.VERCEL = '1';
    expect(isCsConfigured()).toBe(false);
  });

  it('menerima upstream publik di Vercel', () => {
    process.env.NINEROUTER_API_KEY = 'test-key';
    process.env.NINEROUTER_BASE_URL = 'https://api.9router.ai/v1';
    process.env.VERCEL = '1';
    expect(isCsConfigured()).toBe(true);
  });
});

describe('probeCsAnswer', () => {
  const upstream = (response: () => Response | Promise<Response>) => {
    process.env.NINEROUTER_API_KEY = 'test-key';
    process.env.NINEROUTER_BASE_URL = 'https://api.9router.ai/v1';
    const fetchMock = vi.fn(async () => response());
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
  };

  it('berhasil bila model menjawab dengan pilihan balasan', async () => {
    const fetchMock = upstream(() => Response.json({ choices: [{ message: { content: 'p' } }] }));
    expect(await probeCsAnswer()).toBe(true);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://api.9router.ai/v1/chat/completions');
    expect(JSON.parse(String(init.body))).toMatchObject({ max_tokens: 1, stream: false });
  });

  it('gagal bila model menolak, mis. 503 karena model sudah tidak ada', async () => {
    upstream(() => Response.json({ error: { message: 'NOT_FOUND' } }, { status: 503 }));
    expect(await probeCsAnswer()).toBe(false);
  });

  it('gagal bila balasan kosong atau jaringan putus', async () => {
    upstream(() => Response.json({ choices: [] }));
    expect(await probeCsAnswer()).toBe(false);
    upstream(() => {
      throw new Error('putus');
    });
    expect(await probeCsAnswer()).toBe(false);
  });
});

describe('penyedia agy', () => {
  it('dipilih bila gerbang diisi dan tidak ada kunci Anthropic; 9router bila tidak', () => {
    expect(getCsProvider()).toBe('9router');
    process.env.CS_AGY_GATEWAY_URL = 'http://127.0.0.1:20131/v1';
    expect(getCsProvider()).toBe('agy');
    process.env.CS_AI_PROVIDER = '9router';
    expect(getCsProvider()).toBe('9router');
  });

  it('tidak pernah dipilih di Vercel', () => {
    process.env.CS_AGY_GATEWAY_URL = 'http://127.0.0.1:20131/v1';
    process.env.CS_AI_PROVIDER = 'agy';
    process.env.VERCEL = '1';
    expect(getCsProvider()).toBe('9router');
  });

  it('rantai: gerbang dulu, lalu 9Router langsung', () => {
    process.env.CS_AGY_GATEWAY_URL = 'http://127.0.0.1:20131/v1/';
    process.env.NINEROUTER_API_KEY = 'k';
    const chain = getCsUpstreamChain();
    expect(chain.map((c) => c.baseUrl)).toEqual(['http://127.0.0.1:20131/v1', 'http://127.0.0.1:20128/v1']);
    expect(isCsConfigured()).toBe(true);
  });
});