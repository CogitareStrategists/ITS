export type KnowledgeType = "conceptual" | "procedural" | "strategic";
export type LearningProcess = "sense_making" | "induction" | "procedural_refinement" | "fluency" | "transfer";

export type KnowledgeComponent = {
  id: string;
  name: string;
  description: string;
  knowledgeType: KnowledgeType;
};

export type InstructionalPrinciple = {
  id: string;
  name: string;
  description: string;
  supportedProcesses: LearningProcess[];
};

export const knowledgeComponents: KnowledgeComponent[] = [
  { id: "kc-equivalence-preserves-quantity", name: "Equivalent fractions preserve quantity", description: "Different numerator-denominator pairs can name the same amount.", knowledgeType: "conceptual" },
  { id: "kc-both-parts-scale-together", name: "Numerator and denominator scale together", description: "Multiplying or dividing both parts by the same non-zero factor preserves equivalence.", knowledgeType: "conceptual" },
  { id: "kc-identify-scale-factor", name: "Identify the common scale factor", description: "Determine the multiplicative relationship between corresponding numerators or denominators.", knowledgeType: "procedural" },
  { id: "kc-apply-scale-factor", name: "Apply the scale factor to the missing part", description: "Use the identified factor on the corresponding missing numerator or denominator.", knowledgeType: "procedural" },
  { id: "kc-verify-equivalence", name: "Verify fraction equivalence", description: "Check equivalence using quantity comparison, scaling, or cross-products.", knowledgeType: "strategic" }
];

export const instructionalPrinciples: InstructionalPrinciple[] = [
  { id: "ip-contrast-quantities", name: "Contrast quantities, not piece counts", description: "Use aligned visual representations to compare the total amount represented.", supportedProcesses: ["sense_making", "induction"] },
  { id: "ip-explain-invariance", name: "Explain the invariant", description: "Make explicit that scaling both parts by the same factor leaves the represented quantity unchanged.", supportedProcesses: ["sense_making"] },
  { id: "ip-prompt-before-telling", name: "Prompt before telling", description: "Ask the learner to identify the relationship before providing the completed procedure.", supportedProcesses: ["induction", "procedural_refinement"] },
  { id: "ip-worked-example-fading", name: "Worked example with fading", description: "Model the procedure, then return responsibility to the learner through a guided retry.", supportedProcesses: ["procedural_refinement", "fluency"] },
  { id: "ip-vary-representation", name: "Vary representation", description: "Present the same knowledge across visual, numeric, and missing-value formats.", supportedProcesses: ["transfer"] },
  { id: "ip-immediate-targeted-feedback", name: "Immediate targeted feedback", description: "Respond directly to the diagnosed rule or misconception and require another attempt.", supportedProcesses: ["sense_making", "procedural_refinement", "fluency"] }
];

export type KliProfile = {
  knowledgeComponentIds: string[];
  primaryKnowledgeComponentId: string;
  learningProcess: LearningProcess;
  instructionalPrincipleIds: string[];
  rationale: string;
};

export function getKnowledgeComponent(id: string) {
  return knowledgeComponents.find((item) => item.id === id) ?? knowledgeComponents[0];
}

export function getInstructionalPrinciple(id: string) {
  return instructionalPrinciples.find((item) => item.id === id);
}
