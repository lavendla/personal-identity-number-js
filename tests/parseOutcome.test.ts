import { expect, test } from "vitest";
import { Country, ParseFailure } from "../src/enums.js";
import type { ParseOptions } from "../src/parseOptions.js";
import { ParseOutcome } from "../src/parseOutcome.js";
import { PersonalIdentityNumber } from "../src/personalIdentityNumber.js";

/**
 * candidateCountries() reports the countries the candidates resolved under and
 * nothing else. It is deliberately not a country for the outcome: a failed
 * outcome has none, and recognizedCountry() stays its own accessor because a
 * recognition is a hint about a value nobody parsed, not a result.
 */

/** Skatteverket's published test number, Luhn-valid and born 2026-01-01. */
const SWEDISH_PERSON = "202601012384";

/**
 * Skatteverket's own organization number, third digit 2 -- CLAUDE.md's
 * Exception 2. Paired with the personal number above it is the only way to reach
 * the deduplication branch: no single input yields two candidates from one
 * country today, because Sweden's personal and coordination schemes split on the
 * day range and Norway's two split on the +40 day offset.
 */
const SWEDISH_ORGANIZATION = "202100-5448";

/** Ten digits valid under both Sweden's and Denmark's schemes, 125 years apart. */
const AMBIGUOUS = "2601012384";

const OPTIONS: ParseOptions = {
  referenceDate: new Date("2026-08-16T00:00:00.000Z"),
};

function parse(raw: string): PersonalIdentityNumber {
  return PersonalIdentityNumber.parse(raw, Country.Sweden, OPTIONS);
}

/**
 * Carries a recognizedCountry precisely so this cannot pass by accident: an
 * implementation falling back to the recognition would report Denmark here.
 */
test("a failed outcome has no candidate countries", () => {
  const outcome = ParseOutcome.failed(
    ParseFailure.NotAnIdentityNumber,
    Country.Denmark
  );

  expect(outcome.candidateCountries()).toEqual([]);
});

test("a single candidate reports its own country", () => {
  const outcome = PersonalIdentityNumber.explain(
    SWEDISH_PERSON,
    Country.Sweden,
    OPTIONS
  );

  expect(outcome.candidateCountries()).toEqual([Country.Sweden]);
});

/** In candidate order, which is the registry order, and is not a ranking. */
test("an ambiguous outcome reports every country in play", () => {
  const outcome = PersonalIdentityNumber.explain(AMBIGUOUS, null, OPTIONS);

  expect(outcome.candidateCountries()).toEqual([
    Country.Sweden,
    Country.Denmark,
  ]);
});

test("two schemes from one country collapse to one entry", () => {
  const outcome = ParseOutcome.resolved([
    parse(SWEDISH_PERSON),
    parse(SWEDISH_ORGANIZATION),
  ]);

  expect(outcome.candidateCountries()).toEqual([Country.Sweden]);
});
