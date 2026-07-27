export type MasteryState = {
  conceptual: number;
  procedural: number;
  confidence: number;
  streak: number;
  misconceptions: Record<string, { probability: number; count: number; lastSeen: string }>;
};

export type MasteryUpdate = MasteryState & {
  reason: string;
};

const clamp = (value: number) => Math.max(0.05, Math.min(0.98, Number(value.toFixed(3))));

export function updateMastery(
  state: MasteryState,
  input: { isCorrect: boolean; problemType: string; diagnosisCode: string; diagnosisConfidence: number }
): MasteryUpdate {
  const conceptualProblem = input.problemType.includes("judgement") || input.diagnosisCode === "piece_count_over_quantity";
  let conceptual = state.conceptual;
  let procedural = state.procedural;
  let confidence = state.confidence;
  let streak = state.streak;
  const misconceptions = { ...state.misconceptions };

  if (input.isCorrect) {
    conceptual += conceptualProblem ? 0.07 : 0.035;
    procedural += conceptualProblem ? 0.025 : 0.08;
    confidence += 0.04;
    streak += 1;
    for (const [code, item] of Object.entries(misconceptions)) {
      misconceptions[code] = { ...item, probability: clamp(item.probability * 0.85) };
    }
  } else {
    conceptual -= conceptualProblem ? 0.045 : 0.02;
    procedural -= conceptualProblem ? 0.02 : 0.055;
    confidence += 0.025;
    streak = 0;
    if (input.diagnosisCode !== "unclassified_incorrect") {
      const existing = misconceptions[input.diagnosisCode];
      const prior = existing?.probability ?? 0.15;
      misconceptions[input.diagnosisCode] = {
        probability: clamp(prior + 0.45 * input.diagnosisConfidence * (1 - prior)),
        count: (existing?.count ?? 0) + 1,
        lastSeen: new Date().toISOString()
      };
    }
  }

  return {
    conceptual: clamp(conceptual),
    procedural: clamp(procedural),
    confidence: clamp(confidence),
    streak,
    misconceptions,
    reason: input.isCorrect
      ? `Correct ${conceptualProblem ? "conceptual" : "procedural"} evidence increased mastery.`
      : `Incorrect evidence (${input.diagnosisCode}, confidence ${input.diagnosisConfidence.toFixed(2)}) adjusted mastery and misconception beliefs.`
  };
}
