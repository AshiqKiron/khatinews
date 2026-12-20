const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"] as const;

/** Western digits → Bengali (০–৯). */
export function formatIntegerBn(value: number): string {
  return String(Math.round(value)).replace(/\d/g, (digit) => BN_DIGITS[Number(digit)] ?? digit);
}