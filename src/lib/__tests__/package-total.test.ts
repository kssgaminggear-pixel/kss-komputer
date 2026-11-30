import { describe, expect, it } from 'vitest';
import { sanitizePrebuiltDetailForPublic } from '@/lib/sanitizer';
import type { HardwarePart, PrebuiltPC } from '@/lib/types';

const part = (id: string, sellPrice: number) =>
  ({ id, name: id, category: 'ram', sellPrice, price: sellPrice, specs: {}, wattage: 5 }) as unknown as HardwarePart;

const pkg = (quantity: number) =>
  ({ baseParts: { ram: { partId: 'a', quantity } }, assemblyFee: 100 }) as unknown as PrebuiltPC;

const all = [part('a', 500), part('b', 800)];
const byId = Object.fromEntries(all.map((item) => [item.id, item]));

describe('total paket', () => {
  it.each([1, 2])('mengalikan harga dan selisih upgrade dengan jumlah %i', (quantity) => {
    const result = sanitizePrebuiltDetailForPublic(pkg(quantity), all, byId, ['ram']);
    expect(result.baseTotalPrice).toBe(500 * quantity + 100);
    const upgrade = result.upgradeOptions.ram!.find((option) => option.part.id === 'b')!;
    expect(upgrade.deltaPrice).toBe(300 * quantity);
  });
});
