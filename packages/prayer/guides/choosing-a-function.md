# Function guide

The package has more than sixty functions. This page says which one to reach for, group by group, and what goes
wrong when the wrong one is used.

## I want to…

| I want to…                                                | Use this                                               |
| --------------------------------------------------------- | ------------------------------------------------------ |
| show today's prayer times                                 | `computeDay(place, settings, new Date())`              |
| get the times of a day I name                             | `computeDayOn(place, settings, ymd)`                   |
| build a monthly timetable                                 | `computeMonth(place, settings, year, month)`           |
| build a week, a Ramadan calendar, a year's chart          | `computeDays(place, settings, firstDay, count)`        |
| know which prayer is in progress and which comes next     | `currentAndNext(place, settings, now)`                 |
| get the next of the five prayers only (no sunrise)        | `nextPrayer(place, settings, now)`                     |
| get the next Fajr, or the next Maghrib                    | `nextPrayer(place, settings, now, ['fajr'])`           |
| show "Dhuhr, 2 h 13 min left"                             | `currentWindow(place, settings, now)`                  |
| show "Asr in 14 min"                                      | `minutesUntil(time, now)`                              |
| fill a progress ring between two times                    | `progressBetween(start, end, now)`                     |
| know when a prayer's time ends                            | `prayerWindow(prayer, day)`                            |
| ask "is it Dhuhr's time at this instant?"                 | `isInPrayerWindow(prayer, day, at)`                    |
| show "prayer now, iqama at 13:05"                         | `iqamaWindow(live, minutes, now)`                      |
| show the middle and the last third of the night           | `day.midnight`, `day.lastThird` (or `nightParts`)      |
| show imsak and iftar                                      | `fastingTimes(day, imsakMinutes)`                      |
| pick a method for the user's country                      | `defaultMethodFor(country)`                            |
| fill a method picker                                      | `listMethods(lang)`                                    |
| explain a method ("Fajr 18°, Isha 17°")                   | `describeMethod(method, lang)`                         |
| check settings read from storage or a URL                 | `isValidSettings(value)`, `settingsProblems(value)`    |
| find today's date at the place                            | `placeToday(place, now)`                               |
| step from one calendar day to the next                    | `shiftYmd(ymd, 1)`                                     |
| label Friday's Dhuhr as Jumu'ah                           | `isJumuah(day.times.dhuhr, placeZone(place))`          |
| read a latitude typed by hand, Arabic digits included     | `parseCoordinate(text)`, then `validCoordinates`       |
| get the direction of the Qibla                            | `qiblaBearing(place)`                                  |
| get the distance to the Kaaba                             | `distanceToKaaba(place)`                               |
| turn a magnetometer reading into a true heading           | `trueHeading(magnetic, magneticDeclination(lat, lon))` |
| say "turn right 15°"                                      | `turnTo(bearing, heading)`                             |
| know when the user faces the Qibla                        | `isFacing(bearing, heading)`                           |
| write "105° E"                                            | `cardinalLabel(bearing, lang)`                         |
| stop the needle from jittering                            | `smoothHeading(previous, heading)`                     |
| get a heading from Android's raw sensors                  | `headingFromRotation`, `headingFromSensors`            |
| warn "hold the phone flat" or "move away from metal"      | `isTilted(level, was)`, `isFieldDisturbed(µT, was)`    |
| get sunrise, solar noon and sunset without prayer minutes | `sunTimesOn(place, ymd)`                               |
| know where the sun is in the sky                          | `sunPositionAt(place, at)`                             |
| choose a sky to draw (dawn, day, dusk, night)             | `dayPart(now, day.times)`                              |
| schedule prayer notifications inside iOS's limit          | `alertBudget`, `planPrayerAlerts`, `fitPending`        |

## Prayer times

`computeDayOn` is the function everything else stands on. It takes a calendar day (`{ year, month, day }`), not
a `Date`, and it is pure: no clock, no time zone of the device.

- **When you have "now":** `computeDay(place, settings, now)` finds the day at the place for you.
- **When you want many days:** `computeMonth` or `computeDays`. A year is quick to work out, but do it once and
  keep the result; do not recompute a table on every render.
- **Common mistake: the wrong day.** `new Date().getDate()` is the phone's day. For a place in another time zone
  it is the wrong day for part of every day. Use `placeToday(place)` or `computeDay`.
- **Common mistake: the wrong clock.** The times are instants. `time.getHours()` reads them on the phone's clock.
  Format with the place's zone: `time.toLocaleTimeString(locale, { timeZone: placeZone(place) })`.
- **Common mistake: months from 0.** Everything here counts months from 1. `computeMonth(place, settings, 2026, 12)`
  is December.
- **Polar days:** a time the sun does not give is an Invalid Date and is named in `day.missing`. Check with
  `isValidTime` before formatting, comparing or scheduling.

## Now

Four functions answer "what time is it, in prayer terms", and they differ on purpose.

- `currentAndNext` counts **six** times, sunrise included: after sunrise and before Dhuhr, `current` is
  `'sunrise'`. This is what a card that lists all six wants.
- `nextPrayer` counts the **five prayers** by default, and any subset you pass.
- `currentWindow` adds the end of the current time and how long is left.
- `prayerOnSheet` is for a detail view of one prayer on one day: it knows that the Isha on screen at 01:00 is last
  night's.

Things to know:

- **Do not search `day.times` for the next prayer yourself.** After Isha there is nothing left in today's times,
  and in a northern summer Isha can fall after midnight, on the next calendar day. The functions above look at
  yesterday, today and tomorrow.
- **Isha's end.** `prayerWindow('isha', day).end` is the middle of the night, the end of Isha's preferred time.
  Isha may still be prayed until Fajr, so do not show it as missed after that.
- **`minutesUntil` rounds up**, so it never reads 0 while there is time left. For a clock with seconds, subtract
  the timestamps.
- **Iqama minutes are the mosque's.** `iqamaWindow` takes them from you; the package has no defaults for them.

## The night and the fast

- `day.midnight` and `day.lastThird` come with every day from `computeDayOn`. `nightParts(sunset, fajr)` is the
  same arithmetic for two times from any other source.
- The night is counted from Maghrib to the **next** Fajr. "Midnight" is its middle, not 00:00.
- `fastingTimes(day)` gives imsak, Fajr and the iftar. Imsak is a precaution some timetables print a few minutes
  before Fajr; the fast starts at Fajr. Let the user pick the minutes, and say that it is a precaution.
- **Which days are Ramadan is not this package's question.** Take the first day and the length from a Hijri
  calendar (`@istaqem/hijri`) with the local sighting adjustment, then `computeDays(place, settings, first, length)`.

## Settings and methods

- `defaultMethodFor(country)` is for the first run. Once the user has chosen, keep their choice.
- `listMethods(lang)` fills a picker; `describeMethod` explains one. `METHOD_RULES` is the raw table the
  calculation reads.
- `isValidSettings` before the first calculation when settings come from outside your code. `computeDayOn` throws
  a `RangeError` for an unknown method; the `is…` functions never throw.
- Method names are case-sensitive: `'algeria'` (a regional authority this package adds) and `'UmmAlQura'` (a name
  kept from adhan-js).
- `highLatitude: 'auto'` is the right default. `nightRuleFor('auto', latitude)` says which rule that means at a
  latitude. The `MoonsightingCommittee` method has its own seasonal limits and does not read the setting.
- `prayerOffsets` are the user's own minutes. They are rounded and kept within ±30; `clampOffset` gives the figure
  really applied.

## Places, days and time zones

- A `Ymd` is a calendar day with no clock: step with `shiftYmd`, compare with `sameYmd`. Adding 24 hours to a
  `Date` breaks on the days the clocks change.
- `ymdDate(ymd)` makes a `Date` at the phone's local noon, for date pickers and for formatting a weekday. It names
  a day; it is not an instant at the place.
- `zoneMidnight(ymd, zone)` is the instant a day starts at the place. `day.midnight` is something else: the middle
  of the night.
- `placeZone(place)` returns the zone only when the device knows it, so it is always safe to pass to `Intl`.

## Qibla and compass

- `qiblaBearing` is from **true** north. A magnetometer reads from **magnetic** north. `trueHeading(magnetic,
declination)` converts; forgetting it puts the needle off by the declination (2° in Algiers, 12° in Moscow, 15°
  in Seattle).
- On iOS, Core Location's `trueHeading` is already true: use it as it is, and convert only its `magHeading`.
  Adding the declination twice is the usual mistake.
- **Never subtract two headings.** 2° − 358° is not −356°, the two are 4° apart. Use `angleDiff`, `turnTo` and
  `isFacing`.
- **Never average headings as numbers.** The mean of 359 and 1 is 180. `smoothHeading` averages the direction.
- `isFacing` uses a 4° tolerance by default. Say "facing the Qibla" only when the compass can be trusted: not
  tilted (`isTilted`), not next to a magnet (`isFieldDisturbed`), and calibrated.
- `headingFromRotation` and `headingFromSensors` follow Android's axis conventions as expo-sensors reports them.
  On iOS, use Core Location's heading.
- `magneticDeclination(latitude, longitude)`: latitude first. Compute it once per place.

## The sun

- `sunTimesOn` gives the bare astronomical sunrise, noon and sunset, to the second. The Sunrise, Dhuhr and Maghrib
  of `computeDayOn` add the minutes of the method and of the user and are rounded to the minute. Show the latter
  as prayer times. Do not use `noon` as Dhuhr or `sunset` as the iftar.
- `sunPositionAt` gives the geometric altitude: about −0.83° at sunrise and sunset, not 0.
- `dayPart` and `skyProgress` are for drawing a sky. Their limits are presentation choices, not rulings.

## Alerts

iOS keeps at most 64 pending local notifications for an app and silently drops the rest.

1. `alertBudget` says how many whole days of alerts fit beside your other notifications.
2. `planPrayerAlerts` lists the alerts of those days still to come, each with a stable `id`.
3. `fitPending` trims the list if the other notifications turned out to be more than planned.

Plan again whenever the app opens, the place or the settings change, and from a background task: the plan only
reaches a few days ahead. Use the `id` as the notification's identifier so that planning again replaces alerts and
never doubles them.
