import type { Scheme } from "./enums.js";
import { fnv1a } from "./fnv1a.js";
import { TEST_NUMBER_POOLS } from "./generated/testNumberPoolData.js";

/**
 * Official published test numbers, for seeding and fixtures.
 *
 * A randomly generated valid identity number very likely belongs to a living
 * person, so anything that needs one in a test environment should draw it from
 * here rather than construct it.
 *
 * Read the README beside each range in spec/sources before assuming what a pool
 * guarantees: the Swedish range is reserved and cannot be issued, while
 * Denmark's is assigned last rather than withheld.
 */
export function pool(scheme: Scheme): readonly string[] {
  const numbers = TEST_NUMBER_POOLS[scheme];

  if (numbers === undefined) {
    throw new RangeError(`no test number pool for ${scheme}`);
  }

  return numbers;
}

/**
 * The same key always draws the same number, in both runtimes, so a fixture can
 * be named once and recognised everywhere it appears. Keys are the caller's own
 * -- a fixture ref, a scenario name -- and nothing here derives one, because a
 * derived key would change whenever its input did.
 */
export function draw(scheme: Scheme, key: string): string {
  const numbers = pool(scheme);

  return numbers[fnv1a(key) % numbers.length] as string;
}
