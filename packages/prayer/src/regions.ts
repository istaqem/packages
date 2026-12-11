/**
 * Which calculation method each country follows. Kept apart from methods.ts so that both the default for a
 * country (`defaultMethodFor`) and the description of a method (`describeMethod`) read the same list.
 */
import type { MethodId } from './methods';

/** The method each country's own authority or mosques follow, by ISO 3166 code. */
export const METHOD_BY_REGION: ReadonlyMap<string, MethodId> = new Map<string, MethodId>([
  ['DZ', 'algeria'],
  ['MA', 'morocco'],
  ['TN', 'tunisia'],
  ['FR', 'france'],
  ['BE', 'france'],
  ['SA', 'UmmAlQura'],
  ['EG', 'Egyptian'],
  ['PK', 'Karachi'],
  ['IN', 'Karachi'],
  ['BD', 'Karachi'],
  ['AF', 'Karachi'],
  ['TR', 'Turkey'],
  ['AE', 'Dubai'],
  ['KW', 'Kuwait'],
  ['QA', 'Qatar'],
  ['SG', 'Singapore'],
  ['MY', 'Singapore'],
  ['ID', 'Singapore'],
  ['US', 'NorthAmerica'],
  ['CA', 'NorthAmerica'],
  ['GB', 'MoonsightingCommittee'],
]);

/** Where the Hanafi Asr is the usual one. Turkey is not in the list: the Diyanet timetable uses the standard Asr. */
export const HANAFI_REGIONS: readonly string[] = ['PK', 'IN', 'BD', 'AF'];
