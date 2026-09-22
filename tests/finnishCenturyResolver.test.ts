import { expect, test } from "vitest";
import { resolveFinnishCentury } from "../src/finnishCenturyResolver.js";

test("reads the hyphen as a nineteen-hundreds birth", () => {
  expect(resolveFinnishCentury("-", 80)).toBe(1980);
});

test("reads the plus sign as an eighteen-hundreds birth", () => {
  expect(resolveFinnishCentury("+", 80)).toBe(1880);
});

test.each(["A", "B", "C", "D", "E", "F"])(
  "reads %s as a two-thousands birth",
  (marker) => {
    expect(resolveFinnishCentury(marker, 16)).toBe(2016);
  }
);

/**
 * Y, X, W, V and U were added for 1900s births by decree 690/2022, and only
 * three of them appear in DVV's published identities. The other two are
 * exercised here rather than by a fixture, because no fixture may assert a
 * successful parse for a marker nobody published — see spec/fixtures/fi/PROVENANCE.md.
 */
test.each(["Y", "X", "W", "V", "U"])(
  "reads %s as a nineteen-hundreds birth",
  (marker) => {
    expect(resolveFinnishCentury(marker, 94)).toBe(1994);
  }
);

test("returns null for a character the decree never assigned", () => {
  // G is not in the marker set at all. Null rather than a throw: an unassigned
  // marker means the value is not a Finnish code, which is an ordinary refusal.
  expect(resolveFinnishCentury("G", 94)).toBe(null);
});
