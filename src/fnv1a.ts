/**
 * FNV-1a, 32 bit. Chosen over a cryptographic digest because both runtimes have
 * to reach the same answer from nothing but the algorithm -- no library, no
 * platform hash, nothing that can differ by version.
 */

const OFFSET_BASIS = 0x81_1c_9d_c5;
const PRIME = 0x01_00_01_93;

/**
 * Math.imul and the unsigned shift are what hold this to 32 bits. A plain `*`
 * would run into JavaScript's 53-bit float mantissa and diverge from PHP, whose
 * integers are 64 bit and lose nothing.
 */
export function fnv1a(value: string): number {
  let hash = OFFSET_BASIS;

  for (const byte of new TextEncoder().encode(value)) {
    hash = Math.imul(hash ^ byte, PRIME) >>> 0;
  }

  return hash;
}
