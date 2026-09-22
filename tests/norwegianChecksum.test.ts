import { expect, test } from "vitest";
import { norwegianChecksumMatches } from "../src/norwegianChecksum.js";

test("accepts a number whose check digits are correct", () => {
  expect(norwegianChecksumMatches("13108633527")).toBe(true);
});

test("rejects the same digits with the wrong check digits", () => {
  expect(norwegianChecksumMatches("13108633528")).toBe(false);
});

test("rejects a combination whose first check digit computes to ten", () => {
  // 018185006 -> k1 = 10. A check digit is one digit, so the registry skips
  // the combination entirely; no final two digits can make it valid.
  expect(norwegianChecksumMatches("01818500600")).toBe(false);
});

test("rejects a valid combination carrying the wrong check digits", () => {
  // 010101000 -> 50. This is an ordinary mismatch, not a skipped combination.
  expect(norwegianChecksumMatches("01010100024")).toBe(false);
});

test("rejects a combination whose second check digit computes to ten", () => {
  // 000000014 -> k1 = 9, k2 = 10. The first check digit matches, so the
  // second branch is reached and must reject on its own computed-to-ten case.
  expect(norwegianChecksumMatches("00000001490")).toBe(false);
});
