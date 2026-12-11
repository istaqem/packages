# @istaqem/prayer

The prayer-time code behind [Istaqem](https://istaqem.com): plain TypeScript, no React and no native code, so it
runs the same in a React Native app, a website, a browser extension or on a server.

It stands alone: no dependencies, not even on the other `@istaqem` packages.

- **Prayer times** for any place and any day, past or future, from the package's own solar calculation (Jean
  Meeus, _Astronomical Algorithms_).
- **Timetables:** a run of days or a whole month in one call.
- **15 calculation methods**, among them four regional authorities with the minutes each adds to Dhuhr and
  Maghrib in its own timetable: Algeria, Morocco, Tunisia and France.
- **High latitudes and polar regions:** three rules to hold Fajr and Isha where twilight lasts all night, an
  `auto` choice by latitude, and Fajr and Isha from the nearest latitude where the sun still rises and sets.
- **Umm al-Qura in Ramadan:** Isha 120 minutes after Maghrib instead of 90.
- **The place's own clock:** which day it is and what time it reads come from the place's IANA time zone, not the
  device's.
- **The night and the fast:** the middle and the last third of the night, imsak and iftar.
- **Now:** the prayer in progress and the next one across midnight, the time left, the iqama window.
- **Qibla and compass:** bearing from true north, distance to the Kaaba, magnetic declination (World Magnetic
  Model 2025), how far to turn, a steady needle, and a heading from a phone's raw sensors.
- **The sun:** sunrise, solar noon, sunset, day length, and the sun's altitude and azimuth at any instant.
- **Methods and settings:** every method described and named in five languages; settings checked before use.
- **Alert planning:** which prayer alerts fit in iOS's 64 pending notifications.

Every function has its guidelines in its doc comment (what it returns, when to use it, the usual mistake, a
worked example), and the [guides](https://istaqem.com/developers/prayer/) say which one to reach for.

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

`computeDayOn` takes a calendar day; `computeMonth` and `computeDays` give a whole table (see "Timetables"). For
"now" there are two shortcuts that find the day on the place's own calendar:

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

## Timetables

```ts
import { computeDays, computeMonth } from '@istaqem/prayer';

const december = computeMonth(algiers, settings, 2026, 12); // months count from 1
december.length; // 31
clock(december[0].times.fajr); // '06:10'
clock(december[30].times.fajr); // '06:27'

// Any run of days, for example a week across the new year:
const week = computeDays(algiers, settings, { year: 2026, month: 12, day: 29 }, 7);
week[6].ymd; // { year: 2027, month: 1, day: 4 }
```

Each row is what `computeDayOn` gives for that day, `missing` included.

## The night and the fast

Every day carries the `midnight` and the `lastThird` of the night that follows it. `nightParts` does the same for
a sunset and a Fajr from any source, and `fastingTimes` gives the times a day of fasting turns on.

```ts
import { fastingTimes, imsakTime, nightParts } from '@istaqem/prayer';

const fast = fastingTimes(computeDayOn(algiers, settings, { year: 2026, month: 2, day: 19 }));
clock(fast.imsak); // '05:55': ten minutes before Fajr, a precaution some timetables print
clock(fast.fajr); // '06:05': the fast starts
clock(fast.iftar); // '18:35': Maghrib
fast.duration / 60_000; // 750 minutes

clock(imsakTime(fast.fajr, 15)); // '05:50'

const night = nightParts(new Date('2026-12-05T16:34:00Z'), new Date('2026-12-06T05:14:00Z'));
night.midnight.toISOString(); // '2026-12-05T22:54:00.000Z'
night.lastThird.toISOString(); // '2026-12-06T01:01:00.000Z'
```

Which days are Ramadan is for a Hijri calendar and the local sighting to say
([@istaqem/hijri](https://www.npmjs.com/package/@istaqem/hijri)); this package gives the times of the days you
name.

## Now

```ts
import { currentWindow, isInPrayerWindow, minutesUntil, nextPrayer, progressBetween } from '@istaqem/prayer';

const at = new Date('2026-12-05T13:00:00+01:00');

const window = currentWindow(algiers, settings, at);
window.key; // 'dhuhr', from window.start (12:40) to window.end (15:13, Asr)
window.remaining / 60_000; // 133 minutes left

nextPrayer(algiers, settings, new Date('2026-12-05T07:00:00+01:00')); // { key: 'dhuhr', … }: sunrise is not a prayer
nextPrayer(algiers, settings, new Date('2026-12-05T22:00:00+01:00')); // { key: 'fajr', time: <06:14 on the 6th> }

minutesUntil(day.times.asr, at); // 133
progressBetween(day.times.dhuhr, day.times.asr, at); // 0.13…: for a progress ring
isInPrayerWindow('dhuhr', day, at); // true
```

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

Ramadan is the Umm al-Qura calendar's (1356 AH to 1500 AH, 1937 to 2077), which the package carries itself:

```ts
const makkah = { latitude: 21.4225, longitude: 39.8262, timeZone: 'Asia/Riyadh' };
const ummAlQura = { method: 'UmmAlQura', madhab: 'shafi', highLatitude: 'auto' } as const;

computeDayOn(makkah, ummAlQura, { year: 2026, month: 3, day: 5 }).times; // Ramadan: Maghrib 18:26, Isha 20:26
computeDayOn(makkah, ummAlQura, { year: 2026, month: 12, day: 5 }).times; // Maghrib 17:38, Isha 19:08
```

`describeMethod` and `listMethods` give the same figures ready to show, with each method's name in English,
French, Spanish, Russian or Arabic and the countries that follow it:

```ts
import { describeMethod, listMethods, methodName } from '@istaqem/prayer';

const info = describeMethod('UmmAlQura');
// { id: 'UmmAlQura', name: 'Umm al-Qura, Makkah', regions: ['SA'], fajrAngle: 18.5, ishaAngle: null,
//   ishaInterval: 90, ramadanIshaInterval: 120, … }

listMethods('fr')[0].name; // 'Algérie (Ministère des Affaires religieuses)'
methodName('Turkey', 'ar'); // 'رئاسة الشؤون الدينية، تركيا'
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

### Checking settings

Settings read from storage or from a URL can be checked before the first calculation, which throws a
`RangeError` on a method or a rule it does not know:

```ts
import { isValidSettings, settingsProblems } from '@istaqem/prayer';

isValidSettings({ method: 'Karachi', madhab: 'hanafi', highLatitude: 'auto' }); // true
settingsProblems({ method: 'Tehran', madhab: 'shafi', highLatitude: 'auto' });
// [{ field: 'method', message: 'Unknown calculation method: Tehran' }]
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

### A compass

Reading the sensors is your app's job; the arithmetic is here.

```ts
import { cardinalLabel, isFacing, turnTo, smoothHeading, trueHeading } from '@istaqem/prayer';

const bearing = qiblaBearing(algiers); // 105.41
const heading = trueHeading(88, declination); // 90.16: the magnetometer's 88°, turned to true north

turnTo(bearing, heading); // 15.25: turn right (negative: left)
isFacing(bearing, heading); // false; true within 4°
cardinalLabel(bearing); // 'E' ('ق' with 'ar')

// A needle that does not jitter, and that passes through north between 358° and 4°:
const first = smoothHeading(null, 358);
smoothHeading(first, 4).heading; // 0.1
```

`headingFromSensors` and `headingFromRotation` turn an Android phone's accelerometer and magnetometer, or its
fused rotation sensor, into a heading; `isTilted` and `isFieldDisturbed` say when that heading cannot be trusted.

## The sun

```ts
import { sunPositionAt, sunTimesOn } from '@istaqem/prayer';

const sun = sunTimesOn(algiers, { year: 2026, month: 12, day: 5 });
sun.sunrise.toISOString(); // '2026-12-05T06:45:10.000Z'
sun.noon.toISOString(); // '2026-12-05T11:38:21.000Z'
sun.sunset.toISOString(); // '2026-12-05T16:31:21.000Z'
sun.dayLength / 3_600_000; // 9.77 hours

const sky = sunPositionAt(algiers, sun.noon);
sky.altitude; // 30.85° above the horizon
sky.azimuth; // 180.0°: due south
```

These are the bare astronomical times. Sunrise, Dhuhr and Maghrib in `computeDayOn` are these plus the minutes
the method and the user add, rounded to the minute.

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

## What is inside

| Subject         | Functions                                                                                                                                                                                                                             |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Prayer times    | `computeDayOn`, `computeDay`, `computeDays`, `computeMonth`, `daysInMonth`                                                                                                                                                            |
| Now             | `currentAndNext`, `nextPrayer`, `currentWindow`, `prayerWindow`, `isInPrayerWindow`, `prayerOnSheet`, `iqamaWindow`, `minutesUntil`, `progressBetween`, `isValidTime`                                                                 |
| Night and fast  | `nightParts`, `imsakTime`, `fastingTimes`                                                                                                                                                                                             |
| Settings        | `defaultMethodFor`, `describeMethod`, `listMethods`, `methodName`, `isMethodId`, `isMadhabId`, `isHighLatId`, `isValidSettings`, `settingsProblems`, `clampOffset`, `nightRuleFor`                                                    |
| Places and time | `placeZone`, `placeToday`, `isJumuah`, `zoneParts`, `zoneDay`, `zoneOffset`, `zoneMidnight`, `shiftYmd`, `sameYmd`, `ymdDate`, `addDays`, `isValidZone`, `deviceTimeZone`, `differsFromDevice`, `parseCoordinate`, `validCoordinates` |
| Qibla           | `qiblaBearing`, `distanceToKaaba`, `distanceKm`, `magneticDeclination`                                                                                                                                                                |
| Compass         | `trueHeading`, `magneticBearing`, `turnTo`, `isFacing`, `angleDiff`, `normalizeDegrees`, `cardinalPoint`, `cardinalLabel`, `smoothHeading`, `headingFromSensors`, `headingFromRotation`, `isTilted`, `isFieldDisturbed`               |
| Sun             | `sunTimesOn`, `sunPositionAt`, `dayPart`, `skyProgress`                                                                                                                                                                               |
| Alerts          | `alertBudget`, `planPrayerAlerts`, `fitPending`                                                                                                                                                                                       |

## How it is checked

- **Prayer times:** the package was first built on [adhan-js](https://github.com/batoulapps/adhan-js) 4.4.6. Its
  own calculation is compared with adhan-js on more than 150,000 days (every method, both schools, every
  high-latitude option, with and without offsets, at 46 places from Antarctica to Svalbard and on both sides of
  the date line, from 1938 to 2076) and gives the same instants to the millisecond.
- **The sun's position** against the worked examples of Meeus's book; its altitude and azimuth against the
  definition of sunrise and sunset at every place of the grid, and against NOAA's solar formulas.
- **Ramadan** (for the Umm al-Qura method's Isha) against every Ramadan of the Umm al-Qura table, 1356 AH to
  1500 AH.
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
- The Umm al-Qura month starts behind the Ramadan rule come from
  [hijri-converter](https://github.com/dalwadani/hijri-converter) by Dhaifallah Alwadani (MIT).
- The World Magnetic Model 2025 is produced by NOAA's National Centers for Environmental Information and the
  British Geological Survey, and is in the public domain.

## Licence

MIT
