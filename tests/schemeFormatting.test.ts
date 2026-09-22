import { expect, test } from "vitest";
import {
  Scheme,
  schemeDisplayElision,
  schemeDisplaySplit,
  schemeShortFormElidesCentury,
} from "../src/enums.js";

/**
 * How a canonical form is shaped is a property of the scheme, not of the value
 * object holding it. Asserted here across every member so a scheme added later
 * cannot quietly inherit Sweden's twelve-digit assumptions.
 *
 * One table rather than three, plus the coverage test below it, because the
 * docblock above used to claim "every member" while listing four of seven: both
 * Norwegian schemes were added with no row here at all, and Finland would have
 * been the third to slip through. Three separate `test.each` tables made that
 * invisible — nothing compared any of them against the enum.
 */
const FORMATTING: readonly [Scheme, number | null, boolean, number][] = [
  // scheme, displaySplit, shortFormElidesCentury, displayElision
  [Scheme.SePersonalNumber, 8, true, 0],
  [Scheme.SeCoordinationNumber, 8, true, 0],
  [Scheme.SeOrganizationNumber, 6, false, 2],
  [Scheme.DkCprNumber, 6, false, 0],
  [Scheme.NoNationalIdentityNumber, 6, false, 0],
  [Scheme.NoDNumber, 6, false, 0],
  // The only null split. A Finnish code's intermediate character already
  // occupies the position a separator would be inserted at, so the display
  // form is the canonical form -- a split of 6 would render 010280-952L as
  // 010280--952L.
  [Scheme.FiPersonalIdentityCode, null, false, 0],
];

/**
 * What three hand-written tables could not do: prove the list is complete. A new
 * Scheme member with no row here now reddens this test instead of silently going
 * unasserted.
 */
test("every scheme has a row in the formatting table", () => {
  expect(FORMATTING.map(([scheme]) => scheme).sort()).toStrictEqual(
    Object.values(Scheme).sort()
  );
});

test.each(FORMATTING)(
  "%s splits its display form after %s characters",
  (scheme, expected) => {
    expect(schemeDisplaySplit(scheme)).toBe(expected);
  }
);

test.each(FORMATTING)(
  "%s elides a century in its short form: %s",
  (scheme, _split, expected) => {
    expect(schemeShortFormElidesCentury(scheme)).toBe(expected);
  }
);

test.each(FORMATTING)(
  "%s drops leading characters in its display form",
  (scheme, _split, _elides, expected) => {
    expect(schemeDisplayElision(scheme)).toBe(expected);
  }
);
