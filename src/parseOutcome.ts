import type { Country, ParseFailure } from "./enums.js";
import type { PersonalIdentityNumber } from "./personalIdentityNumber.js";

export class ParseOutcome {
  private constructor(
    private readonly candidateList: readonly PersonalIdentityNumber[],
    private readonly failureReason: ParseFailure | null,
    private readonly recognized: Country | null
  ) {}

  static resolved(candidates: readonly PersonalIdentityNumber[]): ParseOutcome {
    return new ParseOutcome(candidates, null, null);
  }

  static failed(
    failure: ParseFailure,
    recognizedCountry: Country | null = null
  ): ParseOutcome {
    return new ParseOutcome([], failure, recognizedCountry);
  }

  succeeded(): boolean {
    return this.failureReason === null && this.candidateList.length > 0;
  }

  /** Null when ambiguous — resolving that needs information this package does not have. */
  number(): PersonalIdentityNumber | null {
    return this.candidateList.length === 1
      ? (this.candidateList[0] ?? null)
      : null;
  }

  failure(): ParseFailure | null {
    return this.failureReason;
  }

  recognizedCountry(): Country | null {
    return this.recognized;
  }

  candidates(): readonly PersonalIdentityNumber[] {
    return this.candidateList;
  }

  /**
   * The countries the candidates resolved under, in no priority order.
   *
   * Never falls back to recognizedCountry(): a caller handed one country could
   * not then tell whether it parsed the value or merely might have. Merging the
   * two is a decision, so it belongs at the call site where it is visible.
   *
   * Written as a loop rather than a Set to stay shaped like its PHP counterpart,
   * which cannot use one -- the same reason this surface uses methods throughout.
   */
  candidateCountries(): readonly Country[] {
    const countries: Country[] = [];

    for (const candidate of this.candidateList) {
      const country = candidate.country();

      if (!countries.includes(country)) {
        countries.push(country);
      }
    }

    return countries;
  }

  isAmbiguous(): boolean {
    return this.candidateList.length > 1;
  }
}
