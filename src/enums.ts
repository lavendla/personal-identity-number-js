import type { SchemeMetadataEntry } from "./generated/specData.js";
import { SCHEME_METADATA } from "./generated/specData.js";

/**
 * The national registry that issued a number — never where a person lives.
 *
 * These disagree for foreign nationals: a Norwegian resident in Sweden has a
 * Swedish address and a Norwegian identity number. Using a residence country
 * here produces wrong data silently.
 */
export const Country = {
  Sweden: "SE",
  Denmark: "DK",
  Norway: "NO",
  Finland: "FI",
} as const;
export type Country = (typeof Country)[keyof typeof Country];

export const Scheme = {
  SePersonalNumber: "se-personal-number",
  SeCoordinationNumber: "se-coordination-number",
  SeOrganizationNumber: "se-organization-number",
  DkCprNumber: "dk-cpr-number",
  NoNationalIdentityNumber: "no-national-identity-number",
  NoDNumber: "no-d-number",
  FiPersonalIdentityCode: "fi-personal-identity-code",
} as const;
export type Scheme = (typeof Scheme)[keyof typeof Scheme];

export const ParseFailure = {
  NotAnIdentityNumber: "not-an-identity-number",
  UnsupportedScheme: "unsupported-scheme",
  CountryNotSupported: "country-not-supported",
  ChecksumMismatch: "checksum-mismatch",
  ImpossibleDate: "impossible-date",
  FutureBirthDate: "future-birth-date",
  InvalidCharacter: "invalid-character",
  SchemeNotAllowed: "scheme-not-allowed",
  CenturyRequired: "century-required",
  ReferenceDateRequired: "reference-date-required",
  /**
   * Structurally valid, but the resolved birth year is before the scheme's
   * declared floor. Deliberately distinct from ImpossibleDate: "that date does
   * not exist" and "that date exists but nobody alive was born then" are
   * different information, and a consumer bucketing contaminated data needs to
   * tell them apart.
   */
  ImplausibleBirthDate: "implausible-birth-date",
  /**
   * The number carries Skatteetaten/Digdir's `+80` synthetic-month convention
   * used for test data, and `allowSyntheticNumbers` was not set to permit it.
   * A statement about the value, not the request: recognizedCountry is not
   * suppressed for this failure, since the caller may also have named the
   * wrong country.
   */
  SyntheticNumber: "synthetic-number",
} as const;
export type ParseFailure = (typeof ParseFailure)[keyof typeof ParseFailure];

/**
 * What the registries encode, which is binary. Not a statement about anything
 * else — consumers needing a richer model should carry their own alongside it.
 */
export const Gender = { Male: "male", Female: "female" } as const;
export type Gender = (typeof Gender)[keyof typeof Gender];

export const Format = {
  Canonical: "canonical",
  Display: "display",
  Short: "short",
  Masked: "masked",
} as const;
export type Format = (typeof Format)[keyof typeof Format];

/**
 * Checked rather than cast, mirroring PHP's `Country::from()`, which throws on a
 * code the enum does not have. A cast would make the two runtimes disagree about
 * a spec file that named a country the Country enum does not carry: PHP would
 * refuse and TypeScript would hand the caller a string that only claims to be a
 * Country.
 *
 * Shared by every reader of generated spec data that is keyed by country code —
 * SCHEME_METADATA here and COUNTRY_SHAPES in countryRecognizer.ts — rather than
 * each keeping its own copy, which is exactly the duplication spec/ exists to
 * prevent one level up.
 */
export function countryOf(countryCode: string): Country {
  const known = Object.values(Country).find((value) => value === countryCode);

  if (known === undefined) {
    throw new RangeError(
      `spec/ declares a country the Country enum does not have: ${countryCode}`
    );
  }

  return known;
}

/**
 * Every metadata accessor below reads from here rather than branching on the
 * scheme itself, so a scheme added to spec/schemes/ without a SCHEME_METADATA
 * entry fails loudly here instead of silently falling through an else-branch
 * or a switch missing a case.
 */
function schemeMetadataFor(scheme: Scheme): SchemeMetadataEntry {
  const metadata = SCHEME_METADATA[scheme];

  if (metadata === undefined) {
    throw new RangeError(`no scheme metadata for ${scheme}`);
  }

  return metadata;
}

export function schemeCountry(scheme: Scheme): Country {
  return countryOf(schemeMetadataFor(scheme).country);
}

export function schemeIsPerson(scheme: Scheme): boolean {
  return schemeMetadataFor(scheme).isPerson;
}

/**
 * How many leading characters Format.Display drops from the canonical form.
 *
 * Only organization numbers drop any. Their `16` is a legal-person marker rather
 * than data about the entity, and the form Swedish organization numbers are
 * actually written in — `202100-5448` — does not show it. Nothing is lost:
 * canonical() still carries it, and that is the value applications index on.
 */
export function schemeDisplayElision(scheme: Scheme): number {
  return schemeMetadataFor(scheme).displayElision;
}

/**
 * Whether Format.Short elides a century, which is the only reason it ever needs
 * a reference date: the `+`/`-` separator reports whether the bearer has turned
 * 100 at that date.
 *
 * True only for Sweden's personal and coordination numbers. Denmark's ten-digit
 * form carries no century, and an organization number has no bearer and no age —
 * so for both, Short is Display and no reference date is required. An earlier
 * version asked schemeCarriesCentury(), which answered true for organization
 * numbers because their `16` occupies the same two positions, and made
 * Format.Short throw ReferenceDateRequired for a value that has no age.
 *
 * Norway and Finland are false for the same reason as Denmark, by a different
 * route: Norway's century lives in the individnummer rather than a separate
 * marker, and Finland's century marker is load-bearing under decree 690/2022, so
 * neither is ever elided from any written form.
 */
export function schemeShortFormElidesCentury(scheme: Scheme): boolean {
  return schemeMetadataFor(scheme).shortFormElidesCentury;
}

/**
 * Where Format.Display inserts its separator into the canonical form, or null
 * when the canonical form already carries one.
 *
 * Null only for Finland, and it is a real answer rather than a missing one: a
 * Finnish code's intermediate character sits at exactly the position a
 * separator would be inserted at, and decree 690/2022 makes it part of the
 * identity, so there is nothing to insert. See
 * spec/schemes/fi/personal-identity-code.json's displaySplitNote.
 */
export function schemeDisplaySplit(scheme: Scheme): number | null {
  return schemeMetadataFor(scheme).displaySplit;
}
