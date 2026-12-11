import { alertBudget, DAYS_AHEAD, fitPending, MAX_PENDING, planPrayerAlerts, ALERT_PRAYERS, computeDayOn, type PrayerKey } from '../src';
import { ALGERIA, ALGIERS, algiers, hm, TROMSO } from './support/places';

const FIVE = ALERT_PRAYERS as PrayerKey[];

describe('alertBudget', () => {
  test('five prayers without heads-ups fill the ten days', () => {
    expect(alertBudget({ prayers: 5, early: false, reserved: 3, hijri: 2 })).toEqual({ days: DAYS_AHEAD, keepHijri: true });
  });

  test('heads-ups double the slots a day takes', () => {
    // 64 - 6 - 2 = 56 slots, 10 a day: 5 days.
    expect(alertBudget({ prayers: 5, early: true, reserved: 6, hijri: 2 })).toEqual({ days: 5, keepHijri: true });
  });

  test('Hijri reminders give way when alerts would cover fewer than five days', () => {
    // With them: 64 - 15 = 49 → 4 days. Without: 64 - 13 = 51 → 5 days.
    expect(alertBudget({ prayers: 5, early: true, reserved: 13, hijri: 2 })).toEqual({ days: 5, keepHijri: false });
  });

  test('never fewer than one day, even when the reminders fill everything', () => {
    expect(alertBudget({ prayers: 5, early: true, reserved: MAX_PENDING, hijri: 0 }).days).toBe(1);
  });

  test('no prayer switched on still counts one slot a day (no division by zero)', () => {
    expect(alertBudget({ prayers: 0, early: false, reserved: 0, hijri: 0 }).days).toBe(DAYS_AHEAD);
  });
});

describe('planPrayerAlerts', () => {
  const now = algiers('2026-12-05T13:00:00').getTime();

  test('only alerts still to come, with stable ids, heads-up before its prayer', () => {
    const plan = planPrayerAlerts({ place: ALGIERS, calc: ALGERIA, prayers: FIVE, leadMinutes: 10, days: 2, now });
    expect(plan.every((a) => a.at > now)).toBe(true);
    // Today: Fajr and Dhuhr are past; Asr, Maghrib, Isha remain (each with a heads-up). Tomorrow: all five.
    expect(plan).toHaveLength(3 * 2 + 5 * 2);
    expect(plan.slice(0, 2).map((a) => a.id)).toEqual(['prayer:2026-12-5:asr:early', 'prayer:2026-12-5:asr:at']);
    expect(hm(new Date(plan[0].at))).toBe('15:03');
    expect(hm(new Date(plan[1].at))).toBe('15:13');
    expect(plan[0].prayerAt).toBe(plan[1].at);
    expect(plan.at(-1)?.id).toBe('prayer:2026-12-6:isha:at');
  });

  test('no heads-ups when the lead is 0', () => {
    const plan = planPrayerAlerts({ place: ALGIERS, calc: ALGERIA, prayers: FIVE, leadMinutes: 0, days: 1, now });
    expect(plan.map((a) => a.kind)).toEqual(['at', 'at', 'at']);
  });

  test('a heads-up already past is left out while its prayer still rings', () => {
    const justBefore = algiers('2026-12-05T15:08:00').getTime();
    const plan = planPrayerAlerts({ place: ALGIERS, calc: ALGERIA, prayers: ['asr'], leadMinutes: 10, days: 1, now: justBefore });
    expect(plan.map((a) => a.id)).toEqual(['prayer:2026-12-5:asr:at']);
  });

  test("after midnight, yesterday's alerts are all past and today starts with Fajr", () => {
    const night = algiers('2026-12-05T00:30:00').getTime();
    const plan = planPrayerAlerts({ place: ALGIERS, calc: ALGERIA, prayers: FIVE, leadMinutes: 0, days: 1, now: night });
    expect(plan.map((a) => a.id)).toEqual(FIVE.map((k) => `prayer:2026-12-5:${k}:at`));
  });

  test('prayers the sun does not give (polar night) are skipped, never scheduled at an invalid time', () => {
    const polar = new Date('2026-12-21T06:00:00Z').getTime();
    const calc = { method: 'MuslimWorldLeague', madhab: 'shafi', highLatitude: 'auto' } as const;
    const day = computeDayOn(TROMSO, calc, { year: 2026, month: 12, day: 21 });
    expect(day.missing).toContain('maghrib');
    const plan = planPrayerAlerts({ place: TROMSO, calc, prayers: FIVE, leadMinutes: 0, days: 1, now: polar });
    expect(plan.every((a) => Number.isFinite(a.at))).toBe(true);
    for (const missing of day.missing) expect(plan.some((a) => a.id.endsWith(`:${missing}:at`) && a.ymd.day === 21)).toBe(false);
  });
});

describe('fitPending', () => {
  const req = (identifier: string) => ({ identifier });
  const ids = (list: { identifier: string }[]) => list.map((r) => r.identifier);

  test('everything stays when it fits', () => {
    const requests = ['a:early', 'a:at', 'b:at'].map(req);
    expect(fitPending(requests, 10, 2, 20)).toEqual({ requests, hijri: 2 });
  });

  test('Hijri reminders give way first', () => {
    const requests = ['a:early', 'a:at', 'b:at'].map(req);
    expect(fitPending(requests, 5, 2, 9)).toEqual({ requests, hijri: 1 });
  });

  test('then the farthest heads-ups, then the farthest alerts', () => {
    const requests = ['a:early', 'a:at', 'b:early', 'b:at', 'c:early', 'c:at'].map(req);
    const fitted = fitPending(requests, 0, 1, 3);
    expect(fitted.hijri).toBe(0);
    expect(ids(fitted.requests)).toEqual(['a:at', 'b:at', 'c:at']);
    expect(ids(fitPending(requests, 0, 0, 2).requests)).toEqual(['a:at', 'b:at']);
  });

  test('regression: the last alert that really rings is the last one kept, not the last one planned', () => {
    // The "alerts end soon" notice was dated from the plan before the trim, so it came a day late.
    const now = algiers('2026-12-05T13:00:00').getTime();
    const plan = planPrayerAlerts({ place: ALGIERS, calc: ALGERIA, prayers: FIVE, leadMinutes: 0, days: DAYS_AHEAD, now });
    const requests = plan.map((a) => ({ identifier: a.id, at: a.at }));
    const fitted = fitPending(requests, 20, 0);
    expect(fitted.requests).toHaveLength(MAX_PENDING - 20);
    const lastKept = Math.max(...fitted.requests.map((r) => r.at));
    expect(lastKept).toBeLessThan(plan.at(-1)!.at);
    expect(lastKept).toBe(fitted.requests.at(-1)!.at);
  });
});
