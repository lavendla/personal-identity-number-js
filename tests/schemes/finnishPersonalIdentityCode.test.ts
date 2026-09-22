import { expect, test } from "vitest";
import { Gender, ParseFailure, Scheme } from "../../src/enums.js";
import type { SchemeResult } from "../../src/schemeResult.js";
import { parseFinnishPersonalIdentityCode } from "../../src/schemes/finnishPersonalIdentityCode.js";

const REFERENCE_DATE = new Date("2026-08-16T00:00:00.000Z");

/**
 * Every code below that must be **valid** is a DVV-published test identity from
 * spec/sources/dvv/test-identities.csv, safe under CLAUDE.md's Exception 3: its
 * individual number is in 900-999, the block DVV states it does not issue from,
 * so the digits are in no population register and identify nobody. Codes that
 * must be **invalid** are those same identities with one character changed, so
 * they fail the modulus-31 control character or carry a date that cannot exist
 * — and no bearer can hold either.
 *
 * No code here is both constructed and valid. Exception 3 does not stretch to
 * cover one: hospitals do assign 900-999 codes to real patients, so "no bearer
 * can exist" is false for a code DVV did not publish.
 */

/** Individual 952, last digit even, so female. Marker '-' reads as 1900s. */
const PUBLISHED_FEMALE = "010280-952L";

/** Individual 999, last digit odd, so male. */
const PUBLISHED_MALE = "010469-999W";

/** Marker X, one of the letters decree 690/2022 added for 1900s births in 2023. */
const PUBLISHED_X_MARKER = "020594X903P";

/** Marker B, added by the same decree for 2000s births. */
const PUBLISHED_B_MARKER = "010516B903X";

function parse(
  input: string,
  referenceDate: Date | null = REFERENCE_DATE
): SchemeResult | ParseFailure {
  return parseFinnishPersonalIdentityCode(input, referenceDate);
}

function accepted(
  input: string,
  referenceDate: Date | null = REFERENCE_DATE
): SchemeResult {
  const result = parse(input, referenceDate);

  if (typeof result === "string") {
    throw new Error(`expected a SchemeResult, got ${result}`);
  }

  return result;
}

test("parses a published DVV test identity", () => {
  expect(accepted(PUBLISHED_FEMALE).birthTime?.toBirthDate()?.iso()).toBe(
    "1980-02-01"
  );
});

test("reads the century from a marker added in 2023", () => {
  expect(accepted(PUBLISHED_X_MARKER).birthTime?.toBirthDate()?.iso()).toBe(
    "1994-05-02"
  );
});

test("reads a two-thousands marker as a two-thousands birth", () => {
  expect(accepted(PUBLISHED_B_MARKER).birthTime?.toBirthDate()?.iso()).toBe(
    "2016-05-01"
  );
});

test("keeps the marker in the canonical form", () => {
  // Decree 690/2022 means a Finnish code is not unique without it, so it can
  // never be discarded the way a Swedish separator can.
  expect(accepted(PUBLISHED_FEMALE).canonical).toBe(PUBLISHED_FEMALE);
});

test("reports the scheme it accepted the value under", () => {
  expect(accepted(PUBLISHED_FEMALE).scheme).toBe(Scheme.FiPersonalIdentityCode);
});

test("reads an even last individual digit as female", () => {
  expect(accepted(PUBLISHED_FEMALE).gender).toBe(Gender.Female);
});

test("reads an odd last individual digit as male", () => {
  expect(accepted(PUBLISHED_MALE).gender).toBe(Gender.Male);
});

test("accepts an individual number in the temporary block", () => {
  // DVV's 002-899 is an observation about issuance, not a stated validity rule,
  // and this package enforces only stated rules -- see the Danish precedent,
  // where modulus-11 is not a validity rule either.
  expect(typeof parse(PUBLISHED_MALE)).not.toBe("string");
});

test("never reports a Finnish code as synthetic", () => {
  // Finland publishes no test-data convention of Skatteetaten's kind, so there
  // is nothing for allowSyntheticNumbers to gate here. Set explicitly rather
  // than defaulted, so a scheme that forgets the field fails to compile.
  expect(accepted(PUBLISHED_FEMALE).synthetic).toBe(false);
});

test("rejects a code whose control character does not match", () => {
  // PUBLISHED_FEMALE with M where the alphabet indexes L.
  expect(parse("010280-952M")).toBe(ParseFailure.ChecksumMismatch);
});

test("rejects a character the decree never assigned to a century", () => {
  // 'H' is in spec/characters.json's allow table -- Finland's own control
  // alphabet contains it -- so it reaches this scheme rather than being
  // refused as an invalid character. It is not a century marker, and the
  // control character is still L, because the marker is not part of the
  // checksummed digits: so this reaches the century lookup and fails there.
  expect(parse("010280H952L")).toBe(ParseFailure.NotAnIdentityNumber);
});

test("rejects a value that is not eleven characters", () => {
  expect(parse("010280-952")).toBe(ParseFailure.NotAnIdentityNumber);
});

test("rejects a date that cannot exist", () => {
  // 30 February 1980. Control character A, so it clears the checksum and fails
  // on the date -- which is the only order in which this branch is reachable.
  expect(parse("300280-952A")).toBe(ParseFailure.ImpossibleDate);
});

test("rejects the twenty-ninth of February in a non-leap century year", () => {
  // 1900 was not a leap year. The same six digits with a 2000s marker would be
  // a real date, which is why the century is resolved before the date is
  // checked rather than after.
  expect(parse("290200-9521")).toBe(ParseFailure.ImpossibleDate);
});

test("rejects a birth date after the reference date", () => {
  expect(parse(PUBLISHED_FEMALE, new Date("1979-01-01T00:00:00.000Z"))).toBe(
    ParseFailure.FutureBirthDate
  );
});

test("accepts a birth date on the reference date itself", () => {
  // The boundary the check above is one day past. Chosen by moving the
  // reference date to the birth date rather than by hunting for a code.
  expect(
    accepted(PUBLISHED_FEMALE, new Date("1980-02-01T00:00:00.000Z"))
      .birthTime?.toBirthDate()
      ?.iso()
  ).toBe("1980-02-01");
});

test("does not check the future when no reference date is given", () => {
  expect(accepted(PUBLISHED_B_MARKER, null).birthTime?.year).toBe(2016);
});
