import { NO_CHECK_DIGIT_WEIGHTS } from "./generated/specData.js";

const weighted = (
  digits: readonly number[],
  weights: readonly number[]
): number =>
  weights.reduce(
    (sum, weight, index) => sum + weight * (digits[index] ?? 0),
    0
  );

/**
 * Both digits are modulus-11 over weighted sums. A remainder of 0 yields a
 * check digit of 0 rather than 11, and a computed 10 means the registry never
 * issued the number, because a check digit is one digit.
 *
 * Runs on the digits as written. The D-number's +40 day and the synthetic +80
 * month are part of the checksummed value and are removed only afterwards,
 * when a birth date is derived -- see spec/schemes/no/d-number.json.
 */
export function norwegianChecksumMatches(elevenDigits: string): boolean {
  const digits = [...elevenDigits].map(Number);
  const body = digits.slice(0, 9);

  const first = (11 - (weighted(body, NO_CHECK_DIGIT_WEIGHTS.first) % 11)) % 11;

  if (first === 10 || first !== digits[9]) {
    return false;
  }

  const second =
    (11 - (weighted([...body, first], NO_CHECK_DIGIT_WEIGHTS.second) % 11)) %
    11;

  return second !== 10 && second === digits[10];
}
