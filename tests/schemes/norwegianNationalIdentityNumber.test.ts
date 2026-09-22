import { expect, test } from "vitest";
import { Gender, ParseFailure, Scheme } from "../../src/enums.js";
import type { SchemeResult } from "../../src/schemeResult.js";
import { parseNorwegianNationalIdentityNumber } from "../../src/schemes/norwegianNationalIdentityNumber.js";

const REFERENCE_DATE = new Date("2026-08-16T00:00:00.000Z");

/**
 * Every value below comes from spec/sources/norway-synthetic/generated.csv,
 * produced by tools/generate-norwegian-synthetic.mjs. Every row in that file
 * carries the Tenor +80 month convention -- a written month of 81-92, which no
 * bearer can hold -- so it is safe under CLAUDE.md's Exception 1: constructing
 * a personal identity number is normally forbidden because a valid one very
 * likely belongs to a living person, but these are structurally incapable of
 * being issued to anyone. No hand-picked "ordinary" Norwegian number appears
 * anywhere in this file for that reason.
 */

/** Individual 101, fnr-499-000 series. Written month 84 decodes to April. */
const SYNTHETIC_MALE = "05847510147";

/** Individual 250, fnr-499-000 series. Written month 91 decodes to November. */
const SYNTHETIC_FEMALE = "18918825033";

/** Individual 777, fnr-999-500 series, resolving to 2024-02-29. */
const SYNTHETIC_FUTURE_LEAP_DAY = "29822477753";

/**
 * Day 31, written month 84 (decodes to April, which has 30 days), individual
 * 101, year 75. Constructed rather than sourced: checksum verified by hand
 * against NorwegianChecksum's own weight vectors, and safe under Exception 1
 * for the same reason as every other value in this file -- the written month
 * is 81-92, so no bearer can exist regardless of what the day resolves to.
 */
const IMPOSSIBLE_DATE_SYNTHETIC = "31847510113";

function parse(
  input: string,
  allowSynthetic: boolean,
  referenceDate: Date | null = REFERENCE_DATE
): SchemeResult | ParseFailure {
  return parseNorwegianNationalIdentityNumber(
    input,
    referenceDate,
    allowSynthetic
  );
}

function accepted(
  input: string,
  allowSynthetic: boolean,
  referenceDate: Date | null = REFERENCE_DATE
): SchemeResult {
  const result = parse(input, allowSynthetic, referenceDate);

  if (typeof result === "string") {
    throw new Error(`expected a SchemeResult, got ${result}`);
  }

  return result;
}

test("refuses a synthetic number when the flag is off", () => {
  expect(parse(SYNTHETIC_MALE, false)).toBe(ParseFailure.SyntheticNumber);
});

test("parses the same number when the flag is on", () => {
  expect(typeof parse(SYNTHETIC_MALE, true)).not.toBe("string");
});

/**
 * The guard the design calls the most likely implementation error: Skatteetaten
 * computes a synthetic number's check digits AFTER adding 80 to the month, so
 * stripping the offset before checksumming runs modulus-11 over digits the
 * registry never signed and every synthetic number would fail. Do not delete.
 */
test("checksums the digits as written, before any offset is removed", () => {
  expect(accepted(SYNTHETIC_MALE, true).canonical).toBe(SYNTHETIC_MALE);
});

test("resolves the scheme as the Norwegian national identity number", () => {
  expect(accepted(SYNTHETIC_MALE, true).scheme).toBe(
    Scheme.NoNationalIdentityNumber
  );
});

test("marks an accepted synthetic number as synthetic", () => {
  expect(accepted(SYNTHETIC_MALE, true).synthetic).toBe(true);
});

test("resolves the birth date through the century table, with the offset removed", () => {
  expect(accepted(SYNTHETIC_FEMALE, true).birthTime?.toBirthDate()?.iso()).toBe(
    "1988-11-18"
  );
});

test("reads an odd individual digit as male", () => {
  expect(accepted(SYNTHETIC_MALE, true).gender).toBe(Gender.Male);
});

test("reads an even individual digit as female", () => {
  expect(accepted(SYNTHETIC_FEMALE, true).gender).toBe(Gender.Female);
});

test("rejects a checksum mismatch", () => {
  const mutated = `${SYNTHETIC_MALE.slice(0, -1)}8`;

  expect(parse(mutated, true)).toBe(ParseFailure.ChecksumMismatch);
});

test("rejects a shape that is not eleven digits", () => {
  expect(parse(SYNTHETIC_MALE.slice(0, -1), true)).toBe(
    ParseFailure.NotAnIdentityNumber
  );
});

test("rejects a birth date after the reference date", () => {
  expect(
    parse(SYNTHETIC_FUTURE_LEAP_DAY, true, new Date("2020-01-01T00:00:00.000Z"))
  ).toBe(ParseFailure.FutureBirthDate);
});

test("rejects a date that does not exist", () => {
  expect(parse(IMPOSSIBLE_DATE_SYNTHETIC, true)).toBe(
    ParseFailure.ImpossibleDate
  );
});
