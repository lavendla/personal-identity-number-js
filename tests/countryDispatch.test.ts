import { expect, test } from "vitest";
import { Country, ParseFailure, Scheme } from "../src/enums.js";
import type { ParseOutcome } from "../src/parseOutcome.js";
import { PersonalIdentityNumber } from "../src/personalIdentityNumber.js";

const REFERENCE_DATE = new Date("2026-08-16T00:00:00.000Z");

/** MedCom reserved serial, resolving to 1948-12-25. */
const DANISH = "251248-9996";

const SWEDISH = "190312049802";

/**
 * Individual 151, dnr-000-499 series, resolving to 1965-03-01. Same value
 * norwegianDnumber.test.ts calls SYNTHETIC_D_NUMBER -- see that file for
 * provenance.
 */
const NORWEGIAN_D_NUMBER = "41836515143";

/**
 * Day 41 (-> 1), month 83 (-> March), year 30, individual 500
 * (dnr-500-999, no year cap) -> a D-number birth date of 2030-03-01, which
 * is future relative to REFERENCE_DATE. Constructed rather than sourced --
 * checksum verified by hand against NorwegianChecksum's own weight vectors
 * -- and safe under CLAUDE.md's Exception 1 for the same reason as every
 * other synthetic value in this project: the written month is 81-92, so no
 * bearer can exist.
 *
 * Chosen specifically because its day (41) ALSO satisfies the
 * fødselsnummer's SHAPE before that shape was restricted to 01-31 -- with
 * the two schemes' shapes overlapping, this same input made the
 * fødselsnummer scheme fail with ImpossibleDate (day 41 is never a real
 * calendar day) while the D-number scheme correctly reported
 * FutureBirthDate, and mostSpecificFailure's insertion-order tie-break
 * between two rank-3 failures surfaced the wrong one. See
 * norwegianNationalIdentityNumber.ts's SHAPE comment.
 */
const AMBIGUOUS_DAY_FUTURE_D_NUMBER = "41833050077";

function explain(
  input: string,
  issuedBy: Country | null,
  allowSyntheticNumbers = false
): ParseOutcome {
  return PersonalIdentityNumber.explain(input, issuedBy, {
    referenceDate: REFERENCE_DATE,
    allowSyntheticNumbers,
  });
}

test("parses a danish number when denmark is named", () => {
  expect(explain(DANISH, Country.Denmark).succeeded()).toBe(true);
});

test("resolves a danish number to the cpr scheme", () => {
  expect(explain(DANISH, Country.Denmark).number()?.scheme()).toBe(
    Scheme.DkCprNumber
  );
});

test("keeps the danish canonical form at ten characters", () => {
  expect(explain(DANISH, Country.Denmark).number()?.canonical()).toBe(
    "2512489996"
  );
});

test("still parses a swedish number when sweden is named", () => {
  expect(explain(SWEDISH, Country.Sweden).number()?.canonical()).toBe(SWEDISH);
});

/**
 * There is no country with no scheme any more: every Country member is in
 * SUPPORTED_COUNTRIES, so countriesToTry() can no longer return an empty list
 * and CountryNotSupported is unreachable through explain(). The guard that
 * produces it stays, because README.md §12 step 1 gives the next country a
 * Country member and a recognize-only shape before it gets a scheme — that is
 * the state the guard exists for, and it is a state this package is simply not
 * in today.
 *
 * What the same input pins instead is the behaviour that replaced it, and it is
 * more useful than the refusal was: asking the wrong country now gets that
 * country's own refusal — Finland runs modulus-31 over these eleven characters
 * and rejects them — plus a hint at the country that would have accepted it.
 */
test("asking the wrong country gets that country's own refusal and a hint at the right one", () => {
  const outcome = explain(DANISH, Country.Finland);

  expect(outcome.failure()).toBe(ParseFailure.ChecksumMismatch);
  expect(outcome.recognizedCountry()).toBe(Country.Denmark);
});

/**
 * With one country named only that country's scheme runs, so its reason is the
 * answer. Reporting a generic rejection here would lose the single most useful
 * thing Swedish validation knows, and there are fixtures pinning it.
 */
test("reports the scheme's own failure when one country is named", () => {
  expect(explain("190312049803", Country.Sweden).failure()).toBe(
    ParseFailure.ChecksumMismatch
  );
});

/**
 * With no country named, several schemes ran and all refused. No single
 * scheme's complaint answers "what is this?", so the summary is the honest
 * reply rather than whichever scheme happened to be consulted first.
 */
test("reports a generic failure when no country is named", () => {
  expect(explain("190312049803", null).failure()).toBe(
    ParseFailure.NotAnIdentityNumber
  );
});

test("resolves a Norwegian D-number through explain() with no country named", () => {
  const outcome = explain(NORWEGIAN_D_NUMBER, null, true);

  expect(outcome.succeeded()).toBe(true);
  expect(outcome.candidates().length).toBe(1);
  expect(outcome.number()?.scheme()).toBe(Scheme.NoDNumber);
});

test("recognizes a Norwegian D-number handed to Sweden as Norwegian", () => {
  const outcome = explain(NORWEGIAN_D_NUMBER, Country.Sweden, true);

  expect(outcome.failure()).toBe(ParseFailure.UnsupportedScheme);
  expect(outcome.recognizedCountry()).toBe(Country.Norway);
});

/**
 * Regression: before the fødselsnummer's SHAPE was restricted to day 01-31,
 * this D-number-shaped value matched both Norwegian schemes, and the two
 * rank-3 failures (the fødselsnummer's ImpossibleDate, the D-number's own
 * FutureBirthDate) tied under mostSpecificFailure's insertion-order
 * tie-break -- the fødselsnummer ran first in schemeResultsFor(), so its
 * wrong-for-this-value answer won regardless of which was actually correct.
 * A scheme-level test cannot catch this: each scheme in isolation was
 * already correct. Only the dispatcher, which runs both, can.
 */
test("a D-number's own future-birth-date is not shadowed by the fødselsnummer's now-disjoint day range", () => {
  expect(
    explain(AMBIGUOUS_DAY_FUTURE_D_NUMBER, Country.Norway, true).failure()
  ).toBe(ParseFailure.FutureBirthDate);
});
