import { expect, test } from "vitest";
import { Gender, ParseFailure, Scheme } from "../../src/enums.js";
import { NO_DAY_OFFSET } from "../../src/generated/specData.js";
import type { SchemeResult } from "../../src/schemeResult.js";
import { parseNorwegianDNumber } from "../../src/schemes/norwegianDnumber.js";

const REFERENCE_DATE = new Date("2026-08-16T00:00:00.000Z");

/**
 * Most D-numbers below come from spec/sources/norway-synthetic/generated.csv,
 * produced by tools/generate-norwegian-synthetic.mjs -- IMPOSSIBLE_DATE_D_NUMBER
 * and FUTURE_D_NUMBER are constructed instead, each with its own docblock
 * saying so. Every value, sourced or constructed, carries both the
 * D-number's +40 day AND Tenor's +80 month convention -- a written month of
 * 81-92, which no bearer can hold -- because the day offset alone does not
 * make a value safe under CLAUDE.md's Exception 1: a D-number with an
 * ordinary written month is a real identity number Folkeregisteret could
 * have issued to a real non-resident. The synthetic month is what makes it
 * structurally incapable of having a bearer. No hand-picked "ordinary"
 * D-number appears anywhere in this file for that reason.
 */

/** Individual 151, dnr-000-499 series. Written day 41 decodes to the 1st, written month 83 to March. */
const SYNTHETIC_D_NUMBER = "41836515143";

/** Individual 300, dnr-000-499 series, resolving to 1999-07-31. */
const SYNTHETIC_FEMALE = "71879930051";

/**
 * Individual 843, dnr-500-999 series, year 23 -> 2023-11-25. An ordinary
 * post-2000 D-number -- year 23 is inside §2-2-1's own 39-year cap too, so
 * this value alone cannot distinguish the D-number table from
 * fødselsnummer's. FUTURE_D_NUMBER (year 99) is what actually exercises the
 * D-number table's lack of a year cap.
 */
const SYNTHETIC_2000S_SERIES = "65912384300";

/**
 * A fødselsnummer (day written 01-31, not 41-71) borrowed from
 * norwegianNationalIdentityNumber.test.ts's SYNTHETIC_MALE. Demonstrates that
 * the D-number shape refuses it outright rather than accepting it and later
 * failing the date check.
 */
const FODSELSNUMMER = "05847510147";

/**
 * Day 71 (-> 31), written month 84 (-> April, 30 days), individual 151,
 * year 65: no April 31st. Constructed rather than sourced -- checksum
 * verified by hand against NorwegianChecksum's own weight vectors -- and
 * safe under Exception 1 for the same reason as every other value in this
 * file: the written month is 81-92, so no bearer can exist regardless of
 * what the day resolves to.
 */
const IMPOSSIBLE_DATE_D_NUMBER = "71846515156";

/**
 * Day 65 (-> 25), written month 89 (-> September), individual 843
 * (dnr-500-999, no year cap), year 99 -> 2099. Demonstrates
 * d-number.json's centuryTable.description point directly: a far-future
 * two-digit year is not excluded by the table itself -- it is caught by the
 * ordinary future-birth-date check instead.
 */
const FUTURE_D_NUMBER = "65899984395";

function parse(
  input: string,
  allowSynthetic: boolean,
  referenceDate: Date | null = REFERENCE_DATE
): SchemeResult | ParseFailure {
  return parseNorwegianDNumber(input, referenceDate, allowSynthetic);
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

test("subtracts forty from the day to reach the birth date", () => {
  const result = accepted(SYNTHETIC_D_NUMBER, true);

  expect(result.birthTime?.day).toBe(
    Number(SYNTHETIC_D_NUMBER.slice(0, 2)) - NO_DAY_OFFSET
  );
});

/**
 * The registry issued these eleven digits and an application indexes on
 * them. Also proves the checksum runs on the digits as written, before
 * either offset is removed: Skatteetaten computes a D-number's check digits
 * over the +40 day, so stripping it before checksumming would run
 * modulus-11 over digits the registry never signed.
 */
test("keeps the offset day in the canonical form", () => {
  expect(accepted(SYNTHETIC_D_NUMBER, true).canonical).toBe(SYNTHETIC_D_NUMBER);
});

test("refuses a day outside the D-number range", () => {
  expect(parse(FODSELSNUMMER, true, null)).toBe(
    ParseFailure.NotAnIdentityNumber
  );
});

test("refuses a synthetic number when the flag is off", () => {
  expect(parse(SYNTHETIC_D_NUMBER, false)).toBe(ParseFailure.SyntheticNumber);
});

test("parses the same number when the flag is on", () => {
  expect(typeof parse(SYNTHETIC_D_NUMBER, true)).not.toBe("string");
});

test("resolves the scheme as the Norwegian D-number", () => {
  expect(accepted(SYNTHETIC_D_NUMBER, true).scheme).toBe(Scheme.NoDNumber);
});

test("marks an accepted synthetic D-number as synthetic", () => {
  expect(accepted(SYNTHETIC_D_NUMBER, true).synthetic).toBe(true);
});

test("resolves the birth date through the D-number century table, with both offsets removed", () => {
  expect(accepted(SYNTHETIC_FEMALE, true).birthTime?.toBirthDate()?.iso()).toBe(
    "1999-07-31"
  );
});

test("resolves individnummer 500-999 to the 2000s series", () => {
  expect(
    accepted(SYNTHETIC_2000S_SERIES, true).birthTime?.toBirthDate()?.iso()
  ).toBe("2023-11-25");
});

test("reads an odd individual digit as male", () => {
  expect(accepted(SYNTHETIC_D_NUMBER, true).gender).toBe(Gender.Male);
});

test("reads an even individual digit as female", () => {
  expect(accepted(SYNTHETIC_FEMALE, true).gender).toBe(Gender.Female);
});

test("rejects a checksum mismatch", () => {
  const mutated = `${SYNTHETIC_D_NUMBER.slice(0, -1)}8`;

  expect(parse(mutated, true)).toBe(ParseFailure.ChecksumMismatch);
});

test("rejects a shape that is not eleven digits", () => {
  expect(parse(SYNTHETIC_D_NUMBER.slice(0, -1), true)).toBe(
    ParseFailure.NotAnIdentityNumber
  );
});

test("rejects a birth date after the reference date, using the far-future year the century table does not cap", () => {
  expect(parse(FUTURE_D_NUMBER, true)).toBe(ParseFailure.FutureBirthDate);
});

test("rejects a date that does not exist", () => {
  expect(parse(IMPOSSIBLE_DATE_D_NUMBER, true)).toBe(
    ParseFailure.ImpossibleDate
  );
});
