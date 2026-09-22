import { expect, test } from "vitest";
import { fnv1a } from "../src/fnv1a.js";

// FNV's own published vectors. Both runtimes assert the same three, which is
// what makes a draw reproducible across them: the pool data is byte-identical
// by codegen, so agreeing on the index is agreeing on the value.

test("it matches the published vector for the empty string", () => {
  expect(fnv1a("")).toBe(0x81_1c_9d_c5);
});

test("it matches the published vector for a", () => {
  expect(fnv1a("a")).toBe(0xe4_0c_29_2c);
});

test("it matches the published vector for foobar", () => {
  expect(fnv1a("foobar")).toBe(0xbf_9c_f9_68);
});
