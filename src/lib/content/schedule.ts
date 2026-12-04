/** Jadwal tayang berdasarkan tanggal kalender WIB. Dipakai server dan editor admin. */
export interface Scheduled {
  startsAt?: string;
  endsAt?: string;
}

export const todayWib = (now: number = Date.now()) => new Date(now + 7 * 36e5).toISOString().slice(0, 10);

export type ScheduleState = 'live' | 'upcoming' | 'expired';

/** Kedua batas ikut dihitung: `endsAt` hari ini masih tayang. */
export function scheduleState(item: Scheduled, today: string): ScheduleState {
  if (item.endsAt && item.endsAt.slice(0, 10) < today) return 'expired';
  if (item.startsAt && item.startsAt.slice(0, 10) > today) return 'upcoming';
  return 'live';
}

export const isLive = (item: Scheduled, today: string) => scheduleState(item, today) === 'live';
