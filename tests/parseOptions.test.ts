import { expect, test } from "vitest";
import { resolveParseOptions } from "../src/parseOptions.js";

test("defaults to refusing synthetic numbers, unlike every other flag", () => {
  expect(
    resolveParseOptions({ referenceDate: null }).allowSyntheticNumbers
  ).toBe(false);
});

test("allows every other flag to default permissive", () => {
  const resolved = resolveParseOptions({ referenceDate: null });

  expect(resolved.allowCoordinationNumber).toBe(true);
  expect(resolved.allowOrganizationNumber).toBe(true);
  expect(resolved.allowUnknownBirthNumber).toBe(true);
});

test("lets the caller opt into synthetic numbers explicitly", () => {
  expect(
    resolveParseOptions({
      referenceDate: null,
      allowSyntheticNumbers: true,
    }).allowSyntheticNumbers
  ).toBe(true);
});
