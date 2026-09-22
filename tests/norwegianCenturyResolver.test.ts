import { expect, test } from "vitest";
import { resolveNorwegianCentury } from "../src/norwegianCenturyResolver.js";

test("resolves the 1900 series for a fodselsnummer", () => {
  expect(resolveNorwegianCentury("no-national-identity-number", 499, 85)).toBe(
    1985
  );
});

test("resolves the 1800 series for a fodselsnummer", () => {
  expect(resolveNorwegianCentury("no-national-identity-number", 600, 70)).toBe(
    1870
  );
});

test("resolves the 2000 series for a fodselsnummer", () => {
  expect(resolveNorwegianCentury("no-national-identity-number", 600, 20)).toBe(
    2020
  );
});

test("returns null for a fodselsnummer combination the registry cannot issue", () => {
  expect(
    resolveNorwegianCentury("no-national-identity-number", 600, 45)
  ).toBeNull();
});

test("resolves the same individnummer and year to a different century for a D-number than for a fodselsnummer", () => {
  expect(resolveNorwegianCentury("no-national-identity-number", 600, 70)).toBe(
    1870
  );
  expect(resolveNorwegianCentury("no-d-number", 600, 70)).toBe(2070);
});

test("resolves the before-2000 series for a D-number", () => {
  expect(resolveNorwegianCentury("no-d-number", 400, 70)).toBe(1970);
});

test("throws for an unknown scheme id rather than silently returning null", () => {
  expect(() => resolveNorwegianCentury("no-such-scheme", 600, 70)).toThrow();
});
