import { BirthTime } from "../birthTime.js";
import { isoDate, isoDateOf, isRealDate } from "../dateValidator.js";
import { Gender, ParseFailure, Scheme } from "../enums.js";
import { resolveFinnishCentury } from "../finnishCenturyResolver.js";
import { finnishControlCharacterMatches } from "../finnishChecksum.js";
import type { SchemeResult } from "../schemeResult.js";

/**
 * Positions only. Which characters position 7 and position 11 may hold is
 * scheme data, not shape: the marker is validated by the century map, which is
 * generated from decree 690/2022, and the control character by the modulus-31
 * alphabet. Spelling either set out here as well would be a third copy of data
 * that already exists once in spec/ — and the copies would drift, leaving a
 * marker the decree assigns that this regex rejects, or the reverse.
 *
 * `[^0-9]` is safe as the outer bound because the normalizer has already
 * refused everything outside spec/characters.json's allow table, so the only
 * non-digits that can reach here are `-`, `+` and the uppercase letters
 * Finland's own alphabet contributed.
 */
const SHAPE =
  /^(?<day>[0-9]{2})(?<month>[0-9]{2})(?<year>[0-9]{2})(?<marker>[^0-9])(?<individual>[0-9]{3})(?<control>[0-9A-Z])$/;

/**
 * DVV's personal identity code. No allowSyntheticNumbers parameter: Finland
 * publishes no test-data convention of Skatteetaten's kind, so there is nothing
 * to gate — the dispatcher passes this scheme only what it uses.
 *
 * The individual number is not range-checked. DVV's "in practice, all
 * individual numbers issued are between 002 and 899" is an observation about
 * issuance, not a stated validity rule, and this package enforces only stated
 * rules — the same reason modulus-11 is not a Danish validity rule. Which is
 * also what makes the corpus possible: every fixture asserting a valid Finnish
 * code draws from the 900-999 block precisely because DVV does not issue there.
 */
export function parseFinnishPersonalIdentityCode(
  normalized: string,
  referenceDate: Date | null
): SchemeResult | ParseFailure {
  const groups = SHAPE.exec(normalized)?.groups;

  if (!groups) {
    return ParseFailure.NotAnIdentityNumber;
  }

  if (!finnishControlCharacterMatches(normalized)) {
    return ParseFailure.ChecksumMismatch;
  }

  const year = resolveFinnishCentury(groups.marker ?? "", Number(groups.year));

  // A character the decree assigned to no century, so the value is not a
  // Finnish code at all -- not a code whose date is wrong.
  if (year === null) {
    return ParseFailure.NotAnIdentityNumber;
  }

  const month = Number(groups.month);
  const day = Number(groups.day);

  // After the century is resolved, never before: whether 29 February exists
  // depends on which century the marker named. 1900 was not a leap year and
  // 2000 was.
  if (!isRealDate(year, month, day)) {
    return ParseFailure.ImpossibleDate;
  }

  if (
    referenceDate !== null &&
    isoDate(year, month, day) > isoDateOf(referenceDate)
  ) {
    return ParseFailure.FutureBirthDate;
  }

  return {
    birthTime: new BirthTime(year, month, day),
    // The eleven characters as written, marker included. Decree 690/2022 made
    // the marker load-bearing: a code is not unique without it, so dropping it
    // from the value applications index on would merge two people.
    canonical: normalized,
    gender:
      Number(groups.individual?.[2]) % 2 === 1 ? Gender.Male : Gender.Female,
    scheme: Scheme.FiPersonalIdentityCode,
    synthetic: false,
  };
}
