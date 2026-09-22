import { expect, test } from "vitest";
import { ParseFailure } from "../src/enums.js";
import { FAILURES, REQUEST_LEVEL_FAILURES } from "../src/generated/specData.js";

test("ParseFailure matches the spec error codes", () => {
  expect(Object.keys(ParseFailure)).toEqual([...FAILURES]);
});

/**
 * A typo in spec/error-codes.json's requestLevelFailures would otherwise be
 * caught by nothing: century-required and scheme-not-allowed are covered by
 * fixture assertions, but reference-date-required is unreachable from
 * explain()/parse() today, so no fixture could ever notice it silently
 * degrading to a value ParseFailure does not have.
 */
test("every request-level failure is a real ParseFailure value", () => {
  const wireValues = new Set<string>(Object.values(ParseFailure));

  for (const failure of REQUEST_LEVEL_FAILURES) {
    expect(wireValues.has(failure)).toBe(true);
  }
});
