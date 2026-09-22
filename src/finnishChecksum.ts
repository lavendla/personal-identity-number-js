import { FI_CONTROL_ALPHABET } from "./generated/specData.js";

/**
 * The control character is the thirty-one-character alphabet indexed by the
 * nine digits surrounding the intermediate character, taken as one number,
 * modulo 31.
 *
 * The intermediate character is skipped rather than included, and that is the
 * whole reason the two digit runs are concatenated: `ddmmyy` and the individual
 * number are checksummed as a single nine-digit number, so the same nine digits
 * carry the same control character under every marker the decree assigns. A
 * marker that changed the control character would make the 2023 reform a
 * breaking change to every code already issued.
 *
 * Unlike Norway's modulus-11, there is no unissuable remainder: all thirty-one
 * values index a real character, so every nine-digit run has exactly one valid
 * control character.
 *
 * Takes the whole eleven-character code rather than its parts, so the caller
 * cannot slice it one way here and another way in the twin runtime.
 */
export function finnishControlCharacterMatches(code: string): boolean {
  const digits = code.slice(0, 6) + code.slice(7, 10);

  return FI_CONTROL_ALPHABET[Number(digits) % 31] === code.slice(10, 11);
}
