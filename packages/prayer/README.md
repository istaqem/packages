# @istaqem/prayer

The prayer-time code behind [Istaqem](https://istaqem.com): plain TypeScript, no React and no native code, so it
runs the same in a React Native app, a website, a browser extension or on a server.

- **Prayer times** for any place and any day, past or future, from the package's own solar calculation (Jean
  Meeus, _Astronomical Algorithms_). Its only dependency is [@istaqem/hijri](https://www.npmjs.com/package/@istaqem/hijri).
- **15 calculation methods**, among them four regional authorities with the minutes each adds to Dhuhr and
  Maghrib in its own timetable: Algeria, Morocco, Tunisia and France.
- **High latitudes and polar regions:** three rules to hold Fajr and Isha where twilight lasts all night, an
  `auto` choice by latitude, and Fajr and Isha from the nearest latitude where the sun still rises and sets.
- **Umm al-Qura in Ramadan:** Isha 120 minutes after Maghrib instead of 90.
- **The place's own clock:** which day it is and what time it reads come from the place's IANA time zone, not the
  device's.
- **Qibla:** bearing from true north, distance to the Kaaba, and magnetic declination (World Magnetic Model 2025)
  to turn a compass reading into a true heading.
- **Alert planning:** which prayer alerts fit in iOS's 64 pending notifications.

## Install

```sh
npm install @istaqem/prayer
```

## Prayer times

```ts
import { computeDayOn, defaultMethodFor, PRAYERS } from '@istaqem/prayer';

const algiers = { latitude: 36.7538, longitude: 3.0588, country: 'DZ', timeZone: 'Africa/Algiers' };
const settings = { ...defaultMethodFor(algiers.country), highLatitude: 'auto' as const };
// { method: 'algeria', madhab: 'shafi', highLatitude: 'auto' }

const day = computeDayOn(algiers, settings, { year: 2026, month: 12, day: 5 });

// Times are Dates (instants). Read them on the place's clock:
const clock = (time: Date) => time.toLocaleTimeString('en-GB', { timeZone: algiers.timeZone, hour: '2-digit', minute: '2-digit' });

PRAYERS.map((key) => `${key} ${clock(day.times[key])}`);
// ['fajr 06:13', 'sunrise 07:45', 'dhuhr 12:40', 'asr 15:13', 'maghrib 17:34', 'isha 18:58']

clock(day.midnight); // '23:54': halfway from Maghrib to the next Fajr, the end of Isha's time
clock(day.lastThird); // '02:01': the start of the last third of the night
day.missing; // []: times the sun does not give that day (see "Polar regions")
```

`computeDayOn` takes a calendar day, so a month or a whole Ramadan timetable is a loop. For "now" there are two
shortcuts that find the day on the place's own calendar:

```ts
import { computeDay, currentAndNext, iqamaWindow } from '@istaqem/prayer';

const now = new Date('2026-12-05T13:00:00+01:00');

computeDay(algiers, settings, now).ymd; // { year: 2026, month: 12, day: 5 }

const live = currentAndNext(algiers, settings, now);
live.current; // 'dhuhr', which started at live.currentStart (12:40)
live.next; // { key: 'asr', time: <15:13> }

// Between the adhan and the iqama, 25 minutes later at this mosque:
iqamaWindow(live, { dhuhr: 25 }, now); // { key: 'dhuhr', adhan: <12:40>, iqama: <13:05> }
```

Times are rounded to the minute, as timetables print them. A time set by a high-latitude rule can keep a
fraction of a second.

## Settings

```ts
interface CalcSettings {
  method: MethodId;
  madhab: 'shafi' | 'hanafi';
  highLatitude: 'auto' | 'middleofthenight' | 'seventhofthenight' | 'twilightangle';
  prayerOffsets?: { fajr?: number; sunrise?: number; dhuhr?: number; asr?: number; maghrib?: number; isha?: number };
}
```

### `method`

`METHODS` lists them, `METHOD_RULES` holds what each one fixes, and `defaultMethodFor('DZ')` picks one for a
country.

| Method                                    | Fajr  | Isha                                 | Minutes added                                          |
| ----------------------------------------- | ----- | ------------------------------------ | ------------------------------------------------------ |
| `algeria` (Ministry of Religious Affairs) | 18°   | 17°                                  | Dhuhr +2, Maghrib +3                                   |
| `morocco` (Ministry of Habous)            | 19°   | 17°                                  | Dhuhr +5, Maghrib +5                                   |
| `tunisia`                                 | 18°   | 18°                                  |                                                        |
| `france`                                  | 12°   | 12°                                  |                                                        |
| `MuslimWorldLeague`                       | 18°   | 17°                                  | Dhuhr +1                                               |
| `UmmAlQura`                               | 18.5° | 90 min after Maghrib, 120 in Ramadan |                                                        |
| `Egyptian`                                | 19.5° | 17.5°                                | Dhuhr +1                                               |
| `Karachi`                                 | 18°   | 18°                                  | Dhuhr +1                                               |
| `Turkey` (Diyanet)                        | 18°   | 17°                                  | Sunrise −7, Dhuhr +5, Asr +4, Maghrib +7               |
| `Dubai`                                   | 18.2° | 18.2°                                | Sunrise −3, Dhuhr +3, Asr +3, Maghrib +3               |
| `Kuwait`                                  | 18°   | 17.5°                                |                                                        |
| `Qatar`                                   | 18°   | 90 min after Maghrib                 |                                                        |
| `Singapore`                               | 20°   | 18°                                  | Dhuhr +1; times rounded up to the minute               |
| `NorthAmerica` (ISNA)                     | 15°   | 15°                                  | Dhuhr +1                                               |
| `MoonsightingCommittee`                   | 18°   | 18°                                  | Dhuhr +5, Maghrib +3; seasonal limits on Fajr and Isha |

Ramadan is the Umm al-Qura calendar's, from [@istaqem/hijri](https://www.npmjs.com/package/@istaqem/hijri):

```ts
const makkah = { latitude: 21.4225, longitude: 39.8262, timeZone: 'Asia/Riyadh' };
const ummAlQura = { method: 'UmmAlQura', madhab: 'shafi', highLatitude: 'auto' } as const;

computeDayOn(makkah, ummAlQura, { year: 2026, month: 3, day: 5 }).times; // Ramadan: Maghrib 18:26, Isha 20:26
computeDayOn(makkah, ummAlQura, { year: 2026, month: 12, day: 5 }).times; // Maghrib 17:38, Isha 19:08
```

### `madhab`

When Asr starts: `'shafi'` when a shadow is as long as its object plus its noon shadow (also the Maliki and
Hanbali view), `'hanafi'` when it is twice as long.

### `highLatitude`

In summer, far from the equator, the sun does not sink to the method's angle, or only for a moment in the middle
of the night. The rule sets how far into the night Fajr and Isha may go: Fajr no earlier than a share of the night
before sunrise, Isha no later than that share after sunset.

| Value               | Share of the night                                                      | London, 21 June 2026 (Muslim World League) |
| ------------------- | ----------------------------------------------------------------------- | ------------------------------------------ |
| `middleofthenight`  | a half                                                                  | Fajr 01:02, Isha 01:02                     |
| `seventhofthenight` | a seventh                                                               | Fajr 03:40, Isha 22:25                     |
| `twilightangle`     | the angle / 60 (18° gives 18/60)                                        | Fajr 02:31, Isha 23:27                     |
| `auto`              | `twilightangle` beyond 48° north or south, `middleofthenight` elsewhere | Fajr 02:31, Isha 23:27                     |

The `MoonsightingCommittee` method has its own seasonal limits and does not read this setting.

### `prayerOffsets`

The user's own minutes for each time, to match the local mosque. They are rounded to whole minutes and kept
within ±30 (`OFFSET_LIMIT`).

```ts
computeDayOn(algiers, { ...settings, prayerOffsets: { maghrib: 2, isha: -5 } }, { year: 2026, month: 12, day: 5 });
// Maghrib 17:36 (was 17:34), Isha 18:53 (was 18:58)
```

## Polar regions

Inside the polar circles there are days without a sunrise or a sunset. Those times are listed in `missing` and
hold an Invalid Date: never format, compare or schedule them. Fajr and Isha are then worked out at the nearest
latitude, on the same longitude, where the sun rises and sets.

```ts
const tromso = { latitude: 69.6492, longitude: 18.9553, timeZone: 'Europe/Oslo' };
const league = { method: 'MuslimWorldLeague', madhab: 'shafi', highLatitude: 'auto' } as const;

const polarNight = computeDayOn(tromso, league, { year: 2026, month: 12, day: 21 });
polarNight.missing; // ['sunrise', 'maghrib']
polarNight.times.fajr; // 06:28 in Tromsø
polarNight.times.isha; // 16:44
polarNight.midnight; // Invalid Date: no sunset to count the night from
```

## A place's own clock

A `Place` can carry its IANA time zone. `computeDay`, `currentAndNext`, `placeToday` and `planPrayerAlerts` use it
to decide which calendar day it is there; without one they use the device's clock.

```ts
import { isJumuah, placeToday, zoneMidnight, zoneOffset, zoneParts } from '@istaqem/prayer';

const evening = new Date('2026-12-05T21:30:00Z'); // 00:30 on the 6th in Makkah
placeToday(makkah, evening); // { year: 2026, month: 12, day: 6 }

zoneParts(new Date('2026-12-05T22:30:00Z'), 'Asia/Riyadh');
// { year: 2026, month: 12, day: 6, hour: 1, minute: 30, weekday: 0 }

zoneOffset(new Date('2026-07-01T12:00:00Z'), 'Europe/Paris'); // 120 (minutes ahead of UTC)
zoneMidnight({ year: 2026, month: 3, day: 29 }, 'Europe/Paris').toISOString(); // '2026-03-28T23:00:00.000Z'
isJumuah(new Date('2026-12-03T21:30:00Z'), 'Asia/Riyadh'); // true: already Friday in Makkah
```

## Qibla

```ts
import { distanceToKaaba, magneticDeclination, qiblaBearing } from '@istaqem/prayer';

qiblaBearing(algiers); // 105.41: degrees clockwise from true north
distanceToKaaba(algiers); // 3926.25 km

// A compass points to magnetic north. true heading = compass reading + declination:
const declination = magneticDeclination(algiers.latitude, algiers.longitude, new Date('2026-12-05T12:00:00Z'));
// 2.16 (degrees, east positive)
qiblaBearing(algiers) - declination; // 103.25: where the Qibla reads on the compass
```

`magneticDeclination` is the World Magnetic Model 2025, valid from 2025 to 2030 (it is held as it was at 2032
after that). It needs no network and no location permission.

`parseCoordinate` reads a coordinate typed by hand, with Arabic or Persian digits, a decimal comma or a
typographic minus (`parseCoordinate('٣٦٫٧٥')` is `36.75`), and `validCoordinates(latitude, longitude)` checks the
range.

## Planning alerts

iOS keeps at most 64 pending local notifications for an app. `alertBudget` says how many whole days of prayer
alerts fit beside the app's other notifications, `planPrayerAlerts` lists the alerts of those days that are still
to come, and `fitPending` trims a list that is too long, the farthest first.

```ts
import { ALERT_PRAYERS, alertBudget, planPrayerAlerts } from '@istaqem/prayer';

alertBudget({ prayers: 5, early: true, reserved: 6, hijri: 2 }); // { days: 5, keepHijri: true }

const plan = planPrayerAlerts({
  place: algiers,
  calc: settings,
  prayers: ALERT_PRAYERS,
  leadMinutes: 10, // a heads-up ten minutes before each prayer
  days: 2,
  now: new Date('2026-12-05T13:00:00+01:00').getTime(),
});
plan.length; // 16: Asr, Maghrib and Isha today, all five tomorrow, each with its heads-up
plan[0].id; // 'prayer:2026-12-5:asr:early'
plan[1].id; // 'prayer:2026-12-5:asr:at'
```

## How it is checked

- **Prayer times:** the package was first built on [adhan-js](https://github.com/batoulapps/adhan-js) 4.4.6. Its
  own calculation is compared with adhan-js on more than 150,000 days (every method, both schools, every
  high-latitude option, with and without offsets, at 46 places from Antarctica to Svalbard and on both sides of
  the date line, from 1938 to 2076) and gives the same instants to the millisecond.
- **The sun's position** against the worked examples of Meeus's book.
- **Magnetic declination** against every row of NOAA's
  [test values for WMM2025](https://www.ncei.noaa.gov/sites/default/files/2025-02/WMM2025testvalues.pdf).

The astronomy is accurate to a few seconds; the times themselves depend on the convention chosen (the method,
the school, the high-latitude rule) far more than on that. Close to the polar circles, on the days around the
first and last sunrise of the season, Asr can come out at an unusable hour (the sun barely clears the horizon at
noon): check `times` against each other before showing them there.

## Credit

- The order of the calculation, the angles and minutes of the eleven methods with capitalised names, the
  Moonsighting Committee's seasonal figures and the nearest-latitude rule come from
  [adhan-js](https://github.com/batoulapps/adhan-js) by Batoul Apps (MIT). The code here is our own.
- The solar formulas are from Jean Meeus, _Astronomical Algorithms_, 2nd edition (Willmann-Bell, 1998).
- The seasonal twilight of the `MoonsightingCommittee` method is the work of Syed Khalid Shaukat
  ([moonsighting.com](https://www.moonsighting.com)).
- The World Magnetic Model 2025 is produced by NOAA's National Centers for Environmental Information and the
  British Geological Survey, and is in the public domain.

## Licence

MIT
