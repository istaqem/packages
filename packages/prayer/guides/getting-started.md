# Getting started

This guide works out today's prayer times for one place, finds the next prayer, and points a compass at the
Qibla. The package is plain TypeScript: it runs in React Native, in a browser, in a browser extension and on a
server, and it needs nothing else installed.

## Install

```sh
npm install @istaqem/prayer
```

There are no dependencies and nothing native to link.

## A place and its settings

A place is its coordinates. Give it its IANA time zone too, so that "today" and every clock reading are the
place's own, wherever the phone is.

```ts
import { defaultMethodFor } from '@istaqem/prayer';

const algiers = { latitude: 36.7538, longitude: 3.0588, country: 'DZ', timeZone: 'Africa/Algiers' };

// The method the country's authority follows, the school for Asr, and the high-latitude rule.
const settings = { ...defaultMethodFor(algiers.country), highLatitude: 'auto' as const };
// { method: 'algeria', madhab: 'shafi', highLatitude: 'auto' }
```

`defaultMethodFor` knows 21 countries and falls back to the Muslim World League. Let the user change the method:
`listMethods()` gives the fifteen of them with their names and angles for a picker.

## Today's times

```ts
import { computeDay, PRAYERS } from '@istaqem/prayer';

const day = computeDay(algiers, settings, new Date());

// Times are Dates (instants). Read them on the place's clock:
const clock = (time: Date) => time.toLocaleTimeString('en-GB', { timeZone: algiers.timeZone, hour: '2-digit', minute: '2-digit' });

for (const key of PRAYERS) console.log(key, clock(day.times[key]));
// fajr 06:13
// sunrise 07:45
// dhuhr 12:40
// asr 15:13
// maghrib 17:34
// isha 18:58        (on 5 December 2026)
```

`computeDay` takes an instant and finds the calendar day at the place. When you already have the day, use
`computeDayOn(place, settings, { year: 2026, month: 12, day: 5 })`: it is pure, so the same arguments always give
the same times.

## The next prayer

```ts
import { currentAndNext, minutesUntil } from '@istaqem/prayer';

const now = new Date();
const live = currentAndNext(algiers, settings, now);

live.current; // 'dhuhr': the time in progress, which started at live.currentStart
live.next.key; // 'asr'
minutesUntil(live.next.time, now); // 133
```

`currentAndNext` looks at yesterday, today and tomorrow, so it is right after Isha and right in a northern summer
when Isha falls after midnight. Call it again when `live.next.time` has passed.

## The Qibla

```ts
import { isFacing, magneticDeclination, qiblaBearing, turnTo, trueHeading } from '@istaqem/prayer';

const bearing = qiblaBearing(algiers); // 105.41° clockwise from true north
const declination = magneticDeclination(algiers.latitude, algiers.longitude); // about 2.2° in 2026

// `magnetic` is what the phone's magnetometer reports (expo-sensors, Core Location's magHeading…):
function onCompass(magnetic: number) {
  const heading = trueHeading(magnetic, declination);
  const turn = turnTo(bearing, heading); // +15: turn right 15°; negative: turn left
  const facing = isFacing(bearing, heading); // true within 4°
}
```

The bearing is measured from true north and a compass points to magnetic north: `trueHeading` bridges the two.

## A place inside the polar circles

Some days the sun does not rise or does not set. Those times are Invalid Dates and are named in `day.missing`.
Check before you format or schedule one:

```ts
import { isValidTime } from '@istaqem/prayer';

const text = isValidTime(day.times.maghrib) ? clock(day.times.maghrib) : '—';
```

## What to read next

- The [function guide](choosing-a-function.md): which function to use for what, and the mistakes to avoid.
- [In the Istaqem app](in-the-app.md): how the app that this package comes from uses it.
- The reference: every function has a doc comment with its parameters, what it returns, when to use it and a
  worked example.
