import { describe, expect, test } from "vitest";
import { Country, Scheme, schemeCountry } from "../src/enums.js";

describe("schemeCountry", () => {
  test("answers from the scheme file rather than a fallback branch", () => {
    expect(schemeCountry(Scheme.DkCprNumber)).toBe(Country.Denmark);
  });

  test("has an entry for every declared scheme", () => {
    for (const scheme of Object.values(Scheme)) {
      expect(schemeCountry(scheme)).toBeDefined();
    }
  });
});
