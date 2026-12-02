import { describe, expect, test } from "vitest";
import { Scheme, schemeCountry } from "../src/enums.js";
import { PersonalIdentityNumber } from "../src/personalIdentityNumber.js";
import { draw, pool } from "../src/testNumbers.js";

const POOLED_SCHEMES = [
  Scheme.SePersonalNumber,
  Scheme.SeCoordinationNumber,
  Scheme.DkCprNumber,
  Scheme.FiPersonalIdentityCode,
];

// After the newest cohort's last birth date. Skatteverket's 2026 series runs to
// 2026-12-31, and a birth date in the future is implausible rather than invalid
// -- so an earlier reference date would fail two hundred perfectly good numbers
// and say nothing about the pool.
const REFERENCE_DATE = new Date(Date.UTC(2027, 0, 1));

describe.each(POOLED_SCHEMES)("%s", (scheme) => {
  test("it pools numbers for the scheme", () => {
    expect(pool(scheme).length).toBeGreaterThan(0);
  });

  // The pool's whole promise is that a drawn value is a usable identity number,
  // so the library validates its own data rather than trusting the source files
  // to have stayed well-formed through codegen.
  test("it pools only valid numbers", () => {
    const invalid = pool(scheme).filter(
      (number) =>
        !PersonalIdentityNumber.validates(number, schemeCountry(scheme), {
          referenceDate: REFERENCE_DATE,
        })
    );

    expect(invalid).toEqual([]);
  });
});

// MedCom publishes 36 test CPR numbers and all of them fit inside the pool size.
// 0.3.0 shipped one: the pool filter read each CPR number as a Swedish YYYYMMDD
// date, so a DDMMYY value such as 0104909989 looked like month 90.
test("it pools every published Danish number", () => {
  expect(pool(Scheme.DkCprNumber)).toHaveLength(36);
});

// DVV publishes 22 distinct test codes for its e-identification test
// environment, all of which fit inside the pool size.
test("it pools every published Finnish code", () => {
  expect(pool(Scheme.FiPersonalIdentityCode)).toHaveLength(22);
});

// DVV states it issues individual numbers between 002 and 899 only, so the
// 900-999 block is what makes a Finnish code safe to seed: one outside it could
// be a living person's.
test("it pools Finnish codes only from the unissued block", () => {
  const issuable = pool(Scheme.FiPersonalIdentityCode).filter(
    (code) => Number(code.slice(7, 10)) < 900
  );

  expect(issuable).toEqual([]);
});

test("it draws the same number for the same key", () => {
  expect(draw(Scheme.SePersonalNumber, "customer:no-email-charles")).toBe(
    draw(Scheme.SePersonalNumber, "customer:no-email-charles")
  );
});

test("it draws different numbers for different keys", () => {
  expect(draw(Scheme.SePersonalNumber, "customer:no-email-charles")).not.toBe(
    draw(Scheme.SePersonalNumber, "deceased:margareta-svensson")
  );
});

test("it draws from the pool", () => {
  expect(pool(Scheme.DkCprNumber)).toContain(
    draw(Scheme.DkCprNumber, "customer:erik-svensson")
  );
});

// Loud rather than empty: a scheme gains a pool by someone adding an official
// published source for it, and silently returning nothing would let a consumer
// seed a country it has no safe numbers for.
test("it refuses a scheme with no pool", () => {
  expect(() => pool(Scheme.NoNationalIdentityNumber)).toThrow(RangeError);
});
