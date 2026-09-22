export interface ParseOptions {
  readonly allowCoordinationNumber?: boolean;
  readonly allowOrganizationNumber?: boolean;
  readonly allowSyntheticNumbers?: boolean;
  readonly allowUnknownBirthNumber?: boolean;
  readonly referenceDate: Date | null;
}

export interface ResolvedParseOptions {
  readonly allowCoordinationNumber: boolean;
  readonly allowOrganizationNumber: boolean;
  readonly allowSyntheticNumbers: boolean;
  readonly allowUnknownBirthNumber: boolean;
  readonly referenceDate: Date | null;
}

/**
 * Defaults are permissive and the caller narrows -- except allowSyntheticNumbers,
 * which defaults restrictive; see the comment on that field below for why.
 * Mirrors ParseOptions in PHP.
 */
export function resolveParseOptions(
  options: ParseOptions
): ResolvedParseOptions {
  return {
    allowCoordinationNumber: options.allowCoordinationNumber ?? true,
    allowOrganizationNumber: options.allowOrganizationNumber ?? true,
    allowUnknownBirthNumber: options.allowUnknownBirthNumber ?? true,
    // The one restrictive default in this type. Every other flag defaults
    // permissive and lets the caller narrow; this one cannot, because the whole
    // point is that a synthetic test number must not validate in production. Do not
    // "fix" this for consistency -- see spec/schemes/no/national-identity-number.json.
    allowSyntheticNumbers: options.allowSyntheticNumbers ?? false,
    referenceDate: options.referenceDate,
  };
}

/**
 * For input already carrying an explicit century, where no reference date is
 * meaningful. Parsing century-incomplete input with these options fails with
 * ParseFailure.CenturyRequired rather than guessing.
 */
export function forCenturyCompleteInput(
  flags: Omit<ParseOptions, "referenceDate"> = {}
): ParseOptions {
  return { ...flags, referenceDate: null };
}
