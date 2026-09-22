import { expect, test } from "vitest";
import { Country } from "../src/enums.js";
import type { ParseOptions } from "../src/parseOptions.js";
import { PersonalIdentityNumber } from "../src/personalIdentityNumber.js";

/**
 * Sweden and Denmark collide, and this is the shape of it.
 *
 * 2601012384 is the ten-digit short form of Skatteverket's published test
 * number 202601012384. Read as Swedish it is 260101-2384, born 2026-01-01 and
 * Luhn-valid. Read as Danish it is 260101-2384, born 1901-01-26, because DDMMYY
 * puts the day first and serial 2384 resolves to the 1900s. Both readings are
 * completely valid. They are 125 years apart.
 *
 * Denmark has no checksum to break the tie, so no amount of cleverness inside
 * this package can choose between them — which is why parse() requires a
 * country and detect() reports every interpretation instead of a best match.
 */
const AMBIGUOUS = "2601012384";

/**
 * DVV's own published example with its control character deliberately
 * swapped, so it fails Finland's modulus-31 check and has no bearer — see
 * spec/fixtures/foreign/PROVENANCE.md.
 */
const UNPARSEABLE_EVERYWHERE = "131052-308U";

/**
 * DVV's published test identity 010280-952L, valid under Finland's own scheme:
 * individual number 952, inside the 900-999 block DVV states it does not issue
 * from, so it identifies nobody — CLAUDE.md's Exception 3.
 *
 * It replaces the checksum-invalid code above in the recognition test below,
 * because "recognized, but no candidate" is no longer a state any country can
 * be in: every country is on the real-parse tier now, so a country that
 * recognizes a value has also produced a number for it. What remains, and is
 * what the test now asserts, is the recognition a *named* country's refusal
 * carries — Sweden asked, Sweden refuses, Finland would have accepted.
 */
const FINNISH = "010280-952L";

const OPTIONS: ParseOptions = {
  referenceDate: new Date("2026-08-16T00:00:00.000Z"),
};

function detect() {
  return PersonalIdentityNumber.detect(AMBIGUOUS, OPTIONS);
}

function outcome() {
  return PersonalIdentityNumber.explain(AMBIGUOUS, null, OPTIONS);
}

test("detect returns one candidate per registry that accepts", () => {
  expect(detect()).toHaveLength(2);
});

test("detect names both registries", () => {
  const countries = detect()
    .map((candidate) => candidate.country())
    .sort();

  expect(countries).toStrictEqual([Country.Denmark, Country.Sweden]);
});

test("the two readings disagree about the birth date", () => {
  const birthDates = detect()
    .map((candidate) => candidate.birthDate()?.toISOString().slice(0, 10))
    .sort();

  expect(birthDates).toStrictEqual(["1901-01-26", "2026-01-01"]);
});

/**
 * The regression guard for the decision recorded in docs/decision-log.md:
 * detect() returns every interpretation and never a best match. number()
 * returning null on ambiguity is what stops a caller silently committing a
 * person to the wrong country.
 */
test("an ambiguous outcome yields no single number", () => {
  expect(outcome().number()).toBeNull();
});

test("an ambiguous outcome says so outright", () => {
  expect(outcome().isAmbiguous()).toBe(true);
});

/**
 * Decided here rather than left to fall out of the implementation, because it is
 * public behaviour: detect() reports every interpretation that produced a
 * number, and never a recognition. A value no registry accepts therefore gives
 * an empty list rather than a list naming the country whose shape it matched —
 * anything else would mean inventing a PersonalIdentityNumber for a value no
 * registry would issue.
 */
test("detect reports no candidate for a value no registry accepts", () => {
  expect(
    PersonalIdentityNumber.detect(UNPARSEABLE_EVERYWHERE, OPTIONS)
  ).toStrictEqual([]);
});

/**
 * The recognition explain() can give and detect() cannot. Asked as Swedish, so
 * a country *is* named: Sweden refuses, and the hint says the value would have
 * been accepted in Finland. With no country named, Finland is consulted for
 * real and this same value parses, so there is no failure left to attach a hint
 * to — which is why this test names a country and the one above does not.
 */
test("explain reports a recognition detect cannot", () => {
  expect(
    PersonalIdentityNumber.explain(
      FINNISH,
      Country.Sweden,
      OPTIONS
    ).recognizedCountry()
  ).toBe(Country.Finland);
});
