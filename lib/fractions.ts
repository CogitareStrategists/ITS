export function areEquivalent(a: number, b: number, c: number, d: number): boolean {
  if (b === 0 || d === 0) return false;
  return a * d === b * c;
}

export function normalizeAnswer(value: string): string {
  const clean = value.trim().toLowerCase();
  if (["yes", "y", "true", "equivalent", "same"].includes(clean)) return "yes";
  if (["no", "n", "false", "not equivalent", "different"].includes(clean)) return "no";
  if (/^-?\d+$/.test(clean)) return String(Number(clean));
  return clean;
}

export function checkExpectedAnswer(rawAnswer: string, expectedAnswer: string): {
  normalizedAnswer: string;
  isCorrect: boolean;
} {
  const normalizedAnswer = normalizeAnswer(rawAnswer);
  return { normalizedAnswer, isCorrect: normalizedAnswer === normalizeAnswer(expectedAnswer) };
}
