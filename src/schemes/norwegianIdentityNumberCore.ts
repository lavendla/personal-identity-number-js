import { BirthTime } from "../birthTime.js";
import { isoDate, isoDateOf, isRealDate } from "../dateValidator.js";
import { Gender, ParseFailure, type Scheme } from "../enums.js";
import { NO_SYNTHETIC_MONTH_OFFSET } from "../generated/specData.js";
import { resolveNorwegianCentury } from "../norwegianCenturyResolver.js";
import { norwegianChecksumMatches } from "../norwegianChecksum.js";
import type { SchemeResult } from "../schemeResult.js";

/** Mirrors swedishPersonalNumber.ts's own Groups alias -- see its doc comment for why this is not narrowed further. */
type Groups = NonNullable<RegExpExecArray["groups"]>;

/**
 * Shared by the fødselsnummer and D-number schemes, which differ only in the
 * day's written range, the offset subtracted from it, and which scheme
 * member and century table apply -- everything else, including the
 * checksum, the synthetic gate and the date checks, is identical. Extracted
 * here rather than duplicated per CLAUDE.md's rule against copied code.
 *
 * Takes already-matched `groups` rather than a shape to match itself: each
 * caller owns its own SHAPE regex and runs it against `normalized` before
 * calling in, because only it knows its day's written range (01-31 for a
 * fødselsnummer, 41-71 for a D-number) -- and because a RegExp handed
 * through a parameter defeats the linter's ability to prove `.exec()` can
 * still return null, which a module-scope regex literal does not.
 *
 * Parameter order mirrors NorwegianIdentityNumberCore::parse() in the PHP
 * twin exactly, so the two surfaces stay comparable by eye.
 */
export function parseNorwegianIdentityNumber(
  normalized: string,
  groups: Groups | undefined,
  referenceDate: Date | null,
  allowSyntheticNumbers: boolean,
  scheme: Scheme,
  dayOffset: number
): SchemeResult | ParseFailure {
  if (!groups) {
    return ParseFailure.NotAnIdentityNumber;
  }

  // Before any offset is removed, deliberately. Skatteetaten computes a
  // synthetic number's check digits AFTER adding 80 to the month, and the
  // registry computes a D-number's over the +40 day -- the checksummed value
  // is always the value as written, never the decoded one. See
  // spec/schemes/no/national-identity-number.json's checkDigitWeights note.
  if (!norwegianChecksumMatches(normalized)) {
    return ParseFailure.ChecksumMismatch;
  }

  const writtenMonth = Number(groups.month);

  // Upper bound derived from the offset rather than hardcoded to 92: the
  // +80 marker only ever encodes a real calendar month, and a year has 12
  // of those, so the highest writable synthetic month is the offset plus
  // 12. A written month past that (93-99) is not a +80 encoding of anything
  // and must fall through to the ordinary date check instead of being
  // waved through as Skatteetaten's test-data marker.
  const synthetic =
    writtenMonth > NO_SYNTHETIC_MONTH_OFFSET &&
    writtenMonth <= NO_SYNTHETIC_MONTH_OFFSET + 12;

  if (synthetic && !allowSyntheticNumbers) {
    return ParseFailure.SyntheticNumber;
  }

  const month = synthetic
    ? writtenMonth - NO_SYNTHETIC_MONTH_OFFSET
    : writtenMonth;
  const day = Number(groups.day) - dayOffset;
  const year = resolveNorwegianCentury(
    scheme,
    Number(groups.individual),
    Number(groups.year)
  );

  // No row matched, which means the registry cannot have issued this
  // individnummer/year combination at all -- not that the resulting date is
  // impossible. See NorwegianCenturyResolver's own doc comment.
  if (year === null) {
    return ParseFailure.NotAnIdentityNumber;
  }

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
    canonical: normalized,
    gender:
      Number(groups.individual?.[2]) % 2 === 1 ? Gender.Male : Gender.Female,
    scheme,
    synthetic,
  };
}
