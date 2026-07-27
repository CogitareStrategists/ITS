import { normalizeAnswer } from "@/lib/fraction-engine/checker";

export type DiagnosticProblem = {
  problem_type: "visual_judgement" | "numeric_judgement" | "generate_value" | "missing_value";
  expected_answer: string;
  left_numerator: number | null;
  left_denominator: number | null;
  right_numerator: number | null;
  right_denominator: number | null;
  missing_position: string | null;
};

export type Diagnosis = {
  productionRuleId: string;
  code: string;
  label: string;
  confidence: number;
  evidence: string;
  alternatives: Array<{ code: string; label: string; confidence: number }>;
};

function visibleValues(problem: DiagnosticProblem): number[] {
  return [problem.left_numerator, problem.left_denominator, problem.right_numerator, problem.right_denominator]
    .filter((value): value is number => value !== null);
}

function addSameNumberCandidate(problem: DiagnosticProblem): number | null {
  const { left_numerator: a, left_denominator: b, right_numerator: c, right_denominator: d, missing_position } = problem;
  if (missing_position === "right_numerator" && a !== null && b !== null && d !== null) return a + (d - b);
  if (missing_position === "right_denominator" && a !== null && b !== null && c !== null) return b + (c - a);
  if (missing_position === "left_numerator" && b !== null && c !== null && d !== null) return c - (d - b);
  if (missing_position === "left_denominator" && a !== null && c !== null && d !== null) return d - (c - a);
  return null;
}

function unchangedCounterpartCandidate(problem: DiagnosticProblem): number | null {
  const { left_numerator: a, left_denominator: b, right_numerator: c, right_denominator: d, missing_position } = problem;
  if (missing_position === "right_numerator") return a;
  if (missing_position === "right_denominator") return b;
  if (missing_position === "left_numerator") return c;
  if (missing_position === "left_denominator") return d;
  return null;
}

export function diagnoseAnswer(problem: DiagnosticProblem, rawAnswer: string, isCorrect: boolean): Diagnosis {
  const answer = normalizeAnswer(rawAnswer);
  if (isCorrect) {
    const rule = problem.problem_type.includes("judgement") ? "PR-EF-VERIFY-EQUIVALENCE" : "PR-EF-SCALE-BOTH";
    return {
      productionRuleId: rule,
      code: "correct_rule_applied",
      label: problem.problem_type.includes("judgement") ? "Correctly verified equivalence" : "Applied the same scale factor",
      confidence: 0.98,
      evidence: "The submitted response matches the deterministic expected answer.",
      alternatives: []
    };
  }

  if (problem.problem_type === "visual_judgement") {
    return {
      productionRuleId: "BR-EF-COUNT-PIECES",
      code: "piece_count_over_quantity",
      label: "May be comparing the number of pieces instead of the amount shaded",
      confidence: 0.72,
      evidence: "The visual equivalence judgement was reversed. This is consistent with focusing on partition count rather than represented quantity.",
      alternatives: [{ code: "visual_inattention", label: "May have misread one of the bars", confidence: 0.28 }]
    };
  }

  if (problem.problem_type === "numeric_judgement") {
    return {
      productionRuleId: "BR-EF-SURFACE-COMPARE",
      code: "surface_number_comparison",
      label: "May be comparing visible numbers without testing proportional equivalence",
      confidence: 0.68,
      evidence: "The yes/no judgement was reversed and no intermediate work is available. The response is compatible with comparing numerators or denominators directly.",
      alternatives: [{ code: "calculation_error", label: "Possible cross-multiplication or arithmetic error", confidence: 0.32 }]
    };
  }

  const numericAnswer = /^-?\d+$/.test(answer) ? Number(answer) : null;
  const expected = Number(problem.expected_answer);
  const addCandidate = addSameNumberCandidate(problem);
  const unchangedCandidate = unchangedCounterpartCandidate(problem);

  if (numericAnswer !== null && unchangedCandidate !== null && numericAnswer === unchangedCandidate) {
    const numeratorMissing = problem.missing_position?.includes("numerator");
    return {
      productionRuleId: numeratorMissing ? "BR-EF-CHANGE-DENOMINATOR-ONLY" : "BR-EF-CHANGE-NUMERATOR-ONLY",
      code: numeratorMissing ? "denominator_only_changed" : "numerator_only_changed",
      label: numeratorMissing ? "Changed the denominator but kept the numerator unchanged" : "Changed the numerator but kept the denominator unchanged",
      confidence: 0.94,
      evidence: `The answer ${numericAnswer} copies the corresponding unchanged value instead of applying the scale factor to both parts.`,
      alternatives: []
    };
  }

  if (numericAnswer !== null && addCandidate !== null && numericAnswer === addCandidate && addCandidate !== expected) {
    return {
      productionRuleId: "BR-EF-ADD-SAME-AMOUNT",
      code: "added_instead_of_scaled",
      label: "Added the same amount instead of multiplying by the same factor",
      confidence: 0.92,
      evidence: `The answer ${numericAnswer} is produced by transferring the additive difference between the visible values.`,
      alternatives: []
    };
  }

  if (numericAnswer !== null && visibleValues(problem).includes(numericAnswer)) {
    return {
      productionRuleId: "BR-EF-COPY-VISIBLE-VALUE",
      code: "copied_visible_value",
      label: "Copied a visible number without applying the scale factor",
      confidence: 0.86,
      evidence: `The answer ${numericAnswer} exactly matches another number displayed in the equation.`,
      alternatives: []
    };
  }

  return {
    productionRuleId: "BR-EF-UNCLASSIFIED",
    code: "unclassified_incorrect",
    label: "Incorrect response; reasoning is not yet identifiable",
    confidence: 0.35,
    evidence: `The answer does not match a currently encoded buggy-rule pattern. The expected value is ${expected}.`,
    alternatives: [
      { code: "arithmetic_error", label: "Possible arithmetic slip", confidence: 0.35 },
      { code: "scale_factor_error", label: "Possible incorrect scale factor", confidence: 0.30 }
    ]
  };
}
