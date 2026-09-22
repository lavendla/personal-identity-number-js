import { NO_CENTURY_ROWS } from "./generated/specData.js";

/**
 * Fodselsnummer and D-number keep separate century tables (Folkeregisterhandboken
 * SS 2-2-1 and SS 2-2-2), because the same individnummer resolves to a different
 * century depending on which series it was drawn from -- individnummer 600 with
 * a two-digit year of 70 is 1870 as a fodselsnummer and 2070 as a D-number.
 * `schemeId` therefore selects the table, not just the input shape.
 *
 * Null means no row matched, which means the registry cannot have issued that
 * individnummer/year combination -- not that the resulting date is impossible.
 * Neither table is total.
 *
 * Throws for a scheme id with no century table at all, mirroring
 * schemeMetadataFor()'s loud failure for missing metadata: a silent null here
 * would hide a wiring bug rather than report a hole in the table.
 */
export function resolveNorwegianCentury(
  schemeId: string,
  individualNumber: number,
  twoDigitYear: number
): number | null {
  const rows = NO_CENTURY_ROWS[schemeId];

  if (rows === undefined) {
    throw new RangeError(`no century table for ${schemeId}`);
  }

  const row = rows.find(
    (candidate) =>
      individualNumber >= candidate.individualMinimum &&
      individualNumber <= candidate.individualMaximum &&
      twoDigitYear >= candidate.yearMinimum &&
      twoDigitYear <= candidate.yearMaximum
  );

  return row === undefined ? null : row.centuryBase + twoDigitYear;
}
