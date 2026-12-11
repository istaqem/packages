/**
 * The oracle for the parity test: the computation as it stood while the package was built on adhan-js 4.4.6
 * (src/prayer.ts at commit 212fbd9), kept word for word so the package's own astronomy can be compared with it.
 * `adhan` is a devDependency for this file alone; nothing in src/ imports it.
 */
import {
  CalculationMethod,
  CalculationParameters,
  Coordinates,
  HighLatitudeRule,
  Madhab,
  PolarCircleResolution,
  PrayerTimes,
  Qibla,
} from 'adhan';
import { toHijri } from '@istaqem/hijri';

import { type CalcSettings, type MethodId, type Place, type PrayerKey, PRAYERS, shiftYmd, type Ymd, ymdDate } from '../../src';

type AdhanMethod = Exclude<keyof typeof CalculationMethod, 'Other' | 'Tehran'>;

const CUSTOM: Record<Exclude<MethodId, AdhanMethod>, { fajr: number; isha: number; adjust?: { dhuhr?: number; maghrib?: number } }> = {
  algeria: { fajr: 18, isha: 17, adjust: { dhuhr: 2, maghrib: 3 } },
  morocco: { fajr: 19, isha: 17, adjust: { dhuhr: 5, maghrib: 5 } },
  tunisia: { fajr: 18, isha: 18 },
  france: { fajr: 12, isha: 12 },
};

const OFFSET_LIMIT = 30;
const HIGH_LATITUDE = 48;

function inRamadan(ymd: Ymd): boolean {
  return toHijri(ymd.year, ymd.month, ymd.day)?.hm === 9;
}

function parameters(settings: CalcSettings, coordinates: Coordinates, ymd: Ymd): CalculationParameters {
  let params: CalculationParameters;
  if (settings.method in CUSTOM) {
    const { fajr, isha, adjust } = CUSTOM[settings.method as keyof typeof CUSTOM];
    params = CalculationMethod.Other();
    params.fajrAngle = fajr;
    params.ishaAngle = isha;
    params.methodAdjustments = { ...params.methodAdjustments, ...adjust };
  } else {
    params = CalculationMethod[settings.method as AdhanMethod]();
  }
  if (settings.method === 'UmmAlQura' && inRamadan(ymd)) params.ishaInterval = 120;
  params.madhab = settings.madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  const far = Math.abs(coordinates.latitude) > HIGH_LATITUDE;
  const fallback = far ? HighLatitudeRule.TwilightAngle : HighLatitudeRule.MiddleOfTheNight;
  params.highLatitudeRule = settings.highLatitude === 'auto' ? fallback : settings.highLatitude;
  for (const key of PRAYERS) {
    const minutes = settings.prayerOffsets?.[key];
    if (minutes) params.adjustments[key] = Math.max(-OFFSET_LIMIT, Math.min(OFFSET_LIMIT, Math.round(minutes)));
  }
  return params;
}

function twilights(coordinates: Coordinates, date: Date, params: CalculationParameters) {
  const pt = new PrayerTimes(coordinates, date, params);
  return { pt, fajr: pt.fajr, isha: pt.isha };
}

function roundedMinute(ms: number): Date {
  const seconds = new Date(ms).getUTCSeconds();
  return new Date(ms + (seconds >= 30 ? 60 - seconds : -seconds) * 1000);
}

const valid = (d: Date) => !isNaN(d.getTime());

/** What `computeDayOn` returned on adhan-js, without the `date` and `ymd` it only passes through. */
export interface ReferenceDay {
  times: Record<PrayerKey, Date>;
  midnight: Date;
  lastThird: Date;
  missing: PrayerKey[];
}

/** `computeDayOn` as it was on adhan-js. */
export function referenceDayOn(place: Place, settings: CalcSettings, ymd: Ymd): ReferenceDay {
  const coordinates = new Coordinates(place.latitude, place.longitude);
  const params = parameters(settings, coordinates, ymd);
  const date = ymdDate(ymd);
  const { pt, fajr, isha } = twilights(coordinates, date, params);
  const times: Record<PrayerKey, Date> = {
    fajr,
    sunrise: pt.sunrise,
    dhuhr: pt.dhuhr,
    asr: pt.asr,
    maghrib: pt.maghrib,
    isha,
  };
  if (!valid(times.fajr) || !valid(times.isha)) {
    params.polarCircleResolution = PolarCircleResolution.AqrabBalad;
    const near = twilights(coordinates, date, params);
    if (!valid(times.fajr) && valid(near.fajr)) times.fajr = near.fajr;
    if (!valid(times.isha) && valid(near.isha)) times.isha = near.isha;
  }
  const nextFajr = twilights(coordinates, ymdDate(shiftYmd(ymd, 1)), params).fajr;
  const night = (nextFajr.getTime() - pt.maghrib.getTime()) / 1000;
  const midnight = roundedMinute(pt.maghrib.getTime() + (night / 2) * 1000);
  const lastThird = roundedMinute(pt.maghrib.getTime() + night * (2 / 3) * 1000);
  return { times, midnight, lastThird, missing: PRAYERS.filter((key) => !valid(times[key])) };
}

/** `qiblaBearing` as it was on adhan-js. */
export function referenceQibla(place: Place): number {
  return Qibla(new Coordinates(place.latitude, place.longitude));
}

/** The six times adhan-js gives with its "nearest latitude" polar rule (AqrabBalad) switched on from the start. */
export function referenceNearestLatitude(place: Place, settings: CalcSettings, ymd: Ymd): Record<PrayerKey, Date> {
  const coordinates = new Coordinates(place.latitude, place.longitude);
  const params = parameters(settings, coordinates, ymd);
  params.polarCircleResolution = PolarCircleResolution.AqrabBalad;
  const pt = new PrayerTimes(coordinates, ymdDate(ymd), params);
  return { fajr: pt.fajr, sunrise: pt.sunrise, dhuhr: pt.dhuhr, asr: pt.asr, maghrib: pt.maghrib, isha: pt.isha };
}

/** What adhan-js fixes for one of its own methods, in the shape of this package's `MethodRules`. */
export function referenceMethod(method: AdhanMethod) {
  const params = CalculationMethod[method]();
  const adjust = Object.fromEntries(Object.entries(params.methodAdjustments).filter(([, minutes]) => minutes !== 0));
  return {
    fajrAngle: params.fajrAngle,
    ishaAngle: params.ishaAngle,
    ishaInterval: params.ishaInterval,
    adjust,
    roundUp: params.rounding === 'up',
    seasonal: params.method === 'MoonsightingCommittee',
  };
}
