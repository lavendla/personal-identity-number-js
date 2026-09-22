import { expect, test } from "vitest";
import { finnishControlCharacterMatches } from "../src/finnishChecksum.js";

test("reproduces DVV's own published example", () => {
  expect(finnishControlCharacterMatches("131052-308T")).toBe(true);
});

test("rejects the same code with a different control character", () => {
  // These are also the digits of a fixture in spec/fixtures/foreign/no-fi.json,
  // so this test proves the helper agrees with the corpus rather than only with
  // itself: 131052308 mod 31 = 25, which is 'T', so a trailing U cannot be
  // right.
  expect(finnishControlCharacterMatches("131052-308U")).toBe(false);
});

test("indexes the alphabet rather than the digits, at a remainder past nine", () => {
  // 010280952 mod 31 = 19, and index 19 of the alphabet is 'L' -- a letter. A
  // helper that returned the remainder's own digits would fail here and pass on
  // a digit control character. A published DVV identity.
  expect(finnishControlCharacterMatches("010280-952L")).toBe(true);
});

test("ignores the intermediate character when computing the remainder", () => {
  // 020594903 mod 31 = 22 -> 'P'. The marker sits between the two digit runs
  // and is deliberately not part of the checksummed value: the same nine
  // digits with a different marker keep the same control character.
  expect(finnishControlCharacterMatches("020594X903P")).toBe(true);
  expect(finnishControlCharacterMatches("020594A903P")).toBe(true);
});
