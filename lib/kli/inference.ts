import type { Problem } from "@/lib/db/queries";
import type { KliProfile, LearningProcess } from "@/lib/kli/model";

export type KliInferenceInput = {
  problem: Problem;
  diagnosisCode: string;
  diagnosisConfidence: number;
  conceptualMastery: number;
  proceduralMastery: number;
  misconceptionCount: number;
  previousInterventionIds: string[];
  isCorrect: boolean;
};

function componentsForProblem(problem: Problem): string[] {
  if (problem.problem_type === "visual_judgement") return ["kc-equivalence-preserves-quantity", "kc-verify-equivalence"];
  if (problem.problem_type === "numeric_judgement") return ["kc-equivalence-preserves-quantity", "kc-identify-scale-factor", "kc-verify-equivalence"];
  return ["kc-both-parts-scale-together", "kc-identify-scale-factor", "kc-apply-scale-factor"];
}

function primaryComponent(diagnosisCode: string, fallback: string[]): string {
  if (["piece_count_over_quantity", "numerator_comparison_only", "denominator_comparison_only", "incorrect_equivalence_judgement"].includes(diagnosisCode)) return "kc-equivalence-preserves-quantity";
  if (["numerator_unchanged", "denominator_unchanged", "change_one_part_only"].includes(diagnosisCode)) return "kc-both-parts-scale-together";
  if (["wrong_scale_factor", "inverse_scale_factor", "add_same_amount", "add_instead_of_multiply"].includes(diagnosisCode)) return "kc-identify-scale-factor";
  return fallback[0] ?? "kc-equivalence-preserves-quantity";
}

function chooseLearningProcess(input: KliInferenceInput, primary: string): LearningProcess {
  if (input.misconceptionCount >= 2 || input.previousInterventionIds.length >= 2) return "procedural_refinement";
  if (primary === "kc-equivalence-preserves-quantity" || primary === "kc-both-parts-scale-together") return "sense_making";
  if (input.diagnosisConfidence < 0.55) return "induction";
  if (input.proceduralMastery < 0.55) return "procedural_refinement";
  if (input.conceptualMastery >= 0.7 && input.proceduralMastery >= 0.7) return "transfer";
  return "procedural_refinement";
}

function principlesFor(process: LearningProcess, primary: string): string[] {
  if (process === "sense_making") return primary === "kc-equivalence-preserves-quantity"
    ? ["ip-contrast-quantities", "ip-explain-invariance", "ip-immediate-targeted-feedback"]
    : ["ip-explain-invariance", "ip-prompt-before-telling", "ip-immediate-targeted-feedback"];
  if (process === "induction") return ["ip-prompt-before-telling", "ip-vary-representation", "ip-immediate-targeted-feedback"];
  if (process === "transfer") return ["ip-vary-representation", "ip-prompt-before-telling"];
  if (process === "fluency") return ["ip-worked-example-fading", "ip-immediate-targeted-feedback"];
  return ["ip-worked-example-fading", "ip-prompt-before-telling", "ip-immediate-targeted-feedback"];
}

export function inferKliProfile(input: KliInferenceInput): KliProfile {
  const knowledgeComponentIds = componentsForProblem(input.problem);
  const primaryKnowledgeComponentId = primaryComponent(input.diagnosisCode, knowledgeComponentIds);
  if (!knowledgeComponentIds.includes(primaryKnowledgeComponentId)) knowledgeComponentIds.unshift(primaryKnowledgeComponentId);
  const learningProcess = chooseLearningProcess(input, primaryKnowledgeComponentId);
  const instructionalPrincipleIds = principlesFor(learningProcess, primaryKnowledgeComponentId);
  const rationale = `The diagnosis ${input.diagnosisCode}, evidence from this problem, and the learner mastery profile indicate ${learningProcess.replaceAll("_", " ")} for ${primaryKnowledgeComponentId}.`;
  return { knowledgeComponentIds, primaryKnowledgeComponentId, learningProcess, instructionalPrincipleIds, rationale };
}
