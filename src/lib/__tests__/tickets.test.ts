import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { sql } from 'drizzle-orm';

// Di luar Next tidak ada permintaan: cookie sesi admin diatur lewat variabel ini.
let adminToken: string | undefined;
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: (name: string) => (name.includes('admin') && adminToken ? { value: adminToken } : undefined) }),
  headers: async () => new Headers(),
}));
vi.mock('next/server', async (original) => ({ ...(await original<typeof import('next/server')>()), connection: async () => {} }));
vi.mock('next/cache', () => ({ cacheTag: () => {}, cacheLife: () => {}, refresh: () => {} }));

import { registerCustomer } from '@/lib/dal/customer';
import { can } from '@/lib/dal/admin';
import {
  addTicketNoteAsAdmin,
  advanceTicketAsAdmin,
  createBookingTicket,
  createTicketAsAdmin,
  getTicketForAdmin,
  listCustomersForAdmin,
  lookupTicket,
} from '@/lib/dal/tickets';
import { getRepos } from '@/lib/data';
import { ticketWhatsAppUrl } from '@/lib/service-notify';

const form = { name: 'Budi Santoso', phoneWa: '081299998888', device: 'Laptop ASUS', complaint: 'Mati total', estimate: '150.000', linkAccount: false };
const BAD = 'Kode servis atau 4 digit akhir nomor WhatsApp tidak cocok.';

let staffToken: string;
let techToken: string;
let code: string;

async function adminSession(role: 'staff' | 'technician', email: string) {
  const { users, sessions } = await getRepos();
  const user = await users.createAdmin({ name: `Uji ${role}`, email, passwordHash: 'x', role }, { kind: 'system', id: 'uji' });
  return (await sessions.create(user.id, 'admin', {})).token;
}

beforeAll(async () => {
  staffToken = await adminSession('staff', 'staf@contoh.test');
  techToken = await adminSession('technician', 'teknisi@contoh.test');
  adminToken = staffToken;
  const created = await createTicketAsAdmin(form);
  if (!created.ok) throw new Error(created.error);
  code = created.data.code;
}, 60_000);

afterAll(() => {
  (globalThis as typeof globalThis & { __kssDb?: unknown }).__kssDb = undefined;
});

describe('cek status publik', () => {
  it('kode salah dan 4 digit salah memberi galat yang sama', async () => {
    const wrongDigits = await lookupTicket(code, '0000', 'ip-a');
    const wrongCode = await lookupTicket('SRV-AAAA-BBBB', '8888', 'ip-a');
    const junk = await lookupTicket('bukan kode', 'abcd', 'ip-a');
    expect(wrongDigits).toEqual({ ok: false, error: BAD });
    expect(wrongCode).toEqual(wrongDigits);
    expect(junk).toEqual(wrongDigits);
  });

  it('kode dan 4 digit benar: tanpa nomor, nama utuh, catatan internal, atau id', async () => {
    adminToken = staffToken;
    await advanceTicketAsAdmin(code, 'diagnosis', { public: 'Sedang dicek', internal: 'Adaptor mati, bukan board' });
    const result = await lookupTicket(code.toLowerCase(), '8888', 'ip-b');
    if (!result.ok) throw new Error(result.error);
    expect(result.status.maskedName).toBe('Bu**');
    expect(result.status.stage).toBe('diagnosis');
    const json = JSON.stringify(result.status);
    expect(json).toContain('Sedang dicek');
    expect(json).not.toMatch(/Santoso|81299998888|Adaptor mati|customerId/);
  });

  it('membatasi percobaan per kode dan per IP', async () => {
    const guesses = [];
    for (let i = 0; i < 7; i++) guesses.push(await lookupTicket('SRV-ZZZZ-ZZZZ', String(1000 + i), `ip-c${i}`));
    expect(guesses.slice(0, 5).every((r) => !r.ok && r.error === BAD)).toBe(true);
    expect(guesses[6]).toMatchObject({ ok: false, error: expect.stringContaining('Terlalu banyak') });
    let last;
    for (let i = 0; i < 22; i++) last = await lookupTicket(`SRV-AAAA-${String(i).padStart(4, '0')}`, '1234', 'ip-banjir');
    expect(last).toMatchObject({ ok: false, error: expect.stringContaining('Terlalu banyak') });
  });
});

describe('booking dari web', () => {
  it('menyimpan tiket yang bisa dilacak dengan 4 digit, dan menolak isian tidak sah', async () => {
    const saved = await createBookingTicket(
      { name: 'Sari', phoneWa: '0813 5555 1234', device: 'Laptop', complaint: 'Layar bergaris', service: 'Servis laptop' },
      'ip-booking'
    );
    if (!saved.ok) throw new Error(saved.error);
    expect(saved.last4).toBe('1234');
    expect((await lookupTicket(saved.code, '1234', 'ip-d')).ok).toBe(true);
    expect((await createBookingTicket({ name: 'S', phoneWa: '0813', device: 'x', complaint: 'pendek' }, 'ip-booking')).ok).toBe(false);
  });
});

describe('peran admin', () => {
  it('teknisi hanya melihat nama dan 4 digit; staf melihat nomor dan tautan WhatsApp', async () => {
    adminToken = techToken;
    const tech = await getTicketForAdmin(code);
    expect(tech?.phoneWa).toBeNull();
    expect(tech?.waUrl).toBeNull();
    expect(JSON.stringify(tech)).not.toContain('81299998888');
    expect(tech?.canWrite).toBe(true);
    expect(tech?.ticket.events.some((event) => event.noteInternal)).toBe(true);

    adminToken = staffToken;
    const staff = await getTicketForAdmin(code);
    expect(staff?.phoneWa).toBe('6281299998888');
    expect(staff?.waUrl).toContain('https://wa.me/6281299998888?text=');
    expect(decodeURIComponent(staff!.waUrl!)).toContain(code);
    expect(decodeURIComponent(staff!.waUrl!)).not.toContain('Adaptor mati');
  });

  it('tahap hanya maju, bisa dibatalkan, tiket ditutup tidak bisa diubah, catatan tidak mengubah tahap', async () => {
    adminToken = techToken;
    expect((await advanceTicketAsAdmin(code, 'received', {})).ok).toBe(false);
    expect((await addTicketNoteAsAdmin(code, {})).ok).toBe(false);
    expect((await addTicketNoteAsAdmin(code, { internal: 'Menunggu adaptor' })).ok).toBe(true);
    expect((await getTicketForAdmin(code))?.ticket.stage).toBe('diagnosis');
    expect((await advanceTicketAsAdmin(code, 'cancelled', { public: 'Dibatalkan pelanggan' })).ok).toBe(true);
    const closed = await advanceTicketAsAdmin(code, 'repairing', {});
    expect(closed).toEqual({ ok: false, error: 'Tiket sudah ditutup.' });
    const status = await lookupTicket(code, '8888', 'ip-e');
    expect(status.ok && status.status.stage).toBe('cancelled');
  });

  it('izin: teknisi tidak boleh melihat kontak, viewer tidak boleh menulis', async () => {
    const technician = { id: 't', name: 't', email: null, role: 'technician' as const, totpEnabled: false };
    const viewer = { ...technician, role: 'viewer' as const };
    expect(can(technician, 'customers.contact')).toBe(false);
    expect(can(technician, 'tickets.write')).toBe(true);
    expect(can(viewer, 'tickets.write')).toBe(false);
    expect(can(viewer, 'tickets.read')).toBe(true);
  });

  it('daftar pelanggan menutup kontak untuk teknisi', async () => {
    const registered = await registerCustomer(
      { name: 'Pelanggan Daftar', phoneWa: '081277776666', email: 'daftar@contoh.test', password: 'kuda-biru-lari-pagi', consent: true },
      'ip-daftar'
    );
    expect(registered.ok).toBe(true);
    adminToken = techToken;
    const tech = await listCustomersForAdmin('Pelanggan Daftar');
    expect(tech.items[0]).toMatchObject({ name: 'Pelanggan Daftar', phone: '••••6666', email: null });
    adminToken = staffToken;
    expect((await listCustomersForAdmin('pelanggan daftar')).items[0]).toMatchObject({ phone: '6281277776666', email: 'daftar@contoh.test' });
  });
});

describe('akun pelanggan', () => {
  it('tiket tertaut hanya terbaca pemiliknya dan tanpa catatan internal; hapus akun memutus tautan', async () => {
    const registered = await registerCustomer(
      { name: 'Tia', phoneWa: '081211110000', email: '', password: 'kuda-biru-lari-pagi', consent: true },
      'ip-tia'
    );
    if (!registered.ok) throw new Error(registered.error);
    adminToken = staffToken;
    const created = await createTicketAsAdmin({ ...form, name: 'Tia', phoneWa: '081211110000', linkAccount: true });
    if (!created.ok) throw new Error(created.error);
    await addTicketNoteAsAdmin(created.data.code, { public: 'Sudah diterima', internal: 'Rahasia internal' });

    const { tickets, users } = await getRepos();
    const mine = await tickets.listForCustomer(registered.userId);
    expect(mine.map((ticket) => ticket.code)).toEqual([created.data.code]);
    expect(JSON.stringify(mine)).not.toMatch(/Rahasia internal|81211110000/);
    expect(await tickets.listForCustomer('akun-lain')).toEqual([]);

    await users.softDelete(registered.userId, { kind: 'customer', id: registered.userId });
    expect(await tickets.listForCustomer(registered.userId)).toEqual([]);
    expect(await tickets.phoneOf(created.data.code)).toBeNull();
    const lookup = await lookupTicket(created.data.code, '0000', 'ip-f');
    expect(lookup.ok).toBe(false);
  });

  it('nomor di basis data terenkripsi', async () => {
    const db = (await (await import('@/lib/data/mode')).getDb())!;
    const stored = await db.execute(sql`select phone_wa_enc from service_tickets`);
    expect(JSON.stringify(stored)).not.toMatch(/6281299998888|081299998888/);
  });
});

describe('pesan WhatsApp', () => {
  it('memuat kode, tahap, dan petunjuk cek tanpa 4 digit', () => {
    const url = ticketWhatsAppUrl({ phone: '6281200000000', name: 'Budi Santoso', code: 'SRV-AAAA-BBBB', stage: 'ready', publicNote: 'Bisa diambil sore' });
    const text = decodeURIComponent(url.split('text=')[1]);
    expect(text).toContain('Halo Budi,');
    expect(text).toContain('Status: Siap diambil');
    expect(text).toContain('/cek-pesanan');
    expect(text).not.toContain('Santoso');
  });
});
