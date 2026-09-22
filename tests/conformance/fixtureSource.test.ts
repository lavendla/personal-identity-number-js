import { expect, test } from "vitest";
import { type FixtureCase, loadFixtures } from "./fixtures.js";

/**
 * `source` is documented in CLAUDE.md as a fixed vocabulary and was enforced
 * nowhere — a free string in both harnesses. That matters more than it looks:
 * `public-organization` is the marker saying a fixture relies on the
 * organization-number carve-out, so a typo would silently remove the only
 * machine-readable trace of an exception being used.
 */
const KNOWN_SOURCES = [
  "skatteverket",
  "medcom",
  "dvv",
  "public-organization",
  "unissuable",
  "constructed",
];

const cases = loadFixtures();

test("every fixture declares a known source", () => {
  const unknown = cases
    .filter((item) => !KNOWN_SOURCES.includes(item.source))
    .map((item) => `${item.id}: ${item.source}`);

  expect(unknown).toStrictEqual([]);
});

/**
 * The carve-out is narrow and only Swedish organization numbers may claim it. A
 * Danish or personal-number fixture marked this way would be relying on
 * reasoning that does not cover it.
 */
test("only organization number fixtures claim the carve-out", () => {
  const misplaced = cases
    .filter(
      (item) =>
        item.source === "public-organization" &&
        !item.id.includes("organization-number")
    )
    .map((item) => item.id);

  expect(misplaced).toStrictEqual([]);
});

/**
 * The rule this enforces is CLAUDE.md's: a constructed number that happens to be
 * valid is exactly the disclosure risk the corpus rules exist to prevent. It was
 * prose only, and every constructed fixture happening to assert `failed` is not
 * the same thing as the next one having to.
 *
 * A constructed number that must be valid claims Exception 1 and is marked
 * `unissuable` instead, which is what makes the claim visible.
 */
test("no constructed fixture parses", () => {
  const parsing = cases
    .filter(
      (item) => item.source === "constructed" && item.outcome !== "failed"
    )
    .map((item) => item.id);

  expect(parsing).toStrictEqual([]);
});

function unexplainedFixturesFrom(source: string): string[] {
  return cases
    .filter(
      (item) => item.source === source && item.provenanceNote === undefined
    )
    .map((item) => item.id);
}

/** Exception 1 turns on why the digits cannot have been issued, so the fixture has to say. */
test("every unissuable fixture explains itself", () => {
  expect(unexplainedFixturesFrom("unissuable")).toStrictEqual([]);
});

/**
 * Exception 3 turns on the individual number being inside the 900-999 block DVV
 * states it does not issue from, and on DVV having published the code itself.
 * Neither is visible in the digits, so the fixture has to say — exactly as
 * `unissuable` has to name the digits the registry cannot issue and
 * `public-organization` has to state its third digit.
 */
test("every dvv fixture explains itself", () => {
  expect(unexplainedFixturesFrom("dvv")).toStrictEqual([]);
});

/**
 * Exception 3 covers Finnish personal identity codes and nothing else, so a
 * fixture from another country marked this way would be leaning on reasoning
 * that does not reach it.
 *
 * Tested against what the fixture *asserts* rather than what its id starts
 * with. The first version of this check required the id to begin `fi-`, which
 * was a proxy and immediately a wrong one: the ambiguity corpus names its files
 * by country pair, so `ambiguous-fi-se-…` is as Finnish as anything in
 * `spec/fixtures/fi/` and failed a check that was only ever trying to catch a
 * Danish or Swedish fixture claiming the carve-out.
 */
const NAMES_FINLAND = (item: FixtureCase): boolean =>
  item.issuedBy === "FI" ||
  item.scheme === "fi-personal-identity-code" ||
  item.recognizedCountry === "FI" ||
  (item.detected ?? []).includes("fi-personal-identity-code");

test("only fixtures about a Finnish code claim the dvv carve-out", () => {
  const misplaced = cases
    .filter((item) => item.source === "dvv" && !NAMES_FINLAND(item))
    .map((item) => item.id);

  expect(misplaced).toStrictEqual([]);
});
