import type { LearningProcess } from "@/lib/kli/model";

export type Intervention = {
  id: string;
  title: string;
  purpose: "conceptual" | "procedural";
  supportLevel: "light" | "guided" | "worked";
  representation: "verbal" | "fraction_bar" | "worked_example";
  diagnosisCodes: string[];
  knowledgeComponentIds: string[];
  learningProcesses: LearningProcess[];
  instructionalPrincipleIds: string[];
  teachingText: string;
  prompt: string;
};

const interventions: Intervention[] = [
  {
    id: "visual_same_amount", title: "Compare the covered amount", purpose: "conceptual", supportLevel: "guided", representation: "fraction_bar",
    diagnosisCodes: ["piece_count_over_quantity", "numerator_comparison_only", "denominator_comparison_only"],
    knowledgeComponentIds: ["kc-equivalence-preserves-quantity", "kc-verify-equivalence"], learningProcesses: ["sense_making", "induction"],
    instructionalPrincipleIds: ["ip-contrast-quantities", "ip-explain-invariance", "ip-immediate-targeted-feedback"],
    teachingText: "Equivalent fractions can divide a whole into different numbers of pieces while covering the same total amount.",
    prompt: "Look at the total shaded length, not only the number of shaded pieces. Try the question again."
  },
  {
    id: "both_parts_scale", title: "Scale both parts together", purpose: "conceptual", supportLevel: "guided", representation: "worked_example",
    diagnosisCodes: ["numerator_unchanged", "denominator_unchanged", "change_one_part_only"],
    knowledgeComponentIds: ["kc-both-parts-scale-together", "kc-identify-scale-factor"], learningProcesses: ["sense_making", "procedural_refinement"],
    instructionalPrincipleIds: ["ip-explain-invariance", "ip-prompt-before-telling", "ip-immediate-targeted-feedback"],
    teachingText: "To keep a fraction equivalent, multiply or divide the numerator and denominator by the same non-zero number.",
    prompt: "First find the scale factor on the part that changed. Apply that same factor to the missing part."
  },
  {
    id: "multiply_not_add", title: "Use a multiplicative relationship", purpose: "procedural", supportLevel: "worked", representation: "worked_example",
    diagnosisCodes: ["add_same_amount", "add_instead_of_multiply"],
    knowledgeComponentIds: ["kc-identify-scale-factor", "kc-apply-scale-factor"], learningProcesses: ["procedural_refinement"],
    instructionalPrincipleIds: ["ip-worked-example-fading", "ip-prompt-before-telling", "ip-immediate-targeted-feedback"],
    teachingText: "Equivalent fractions are made by multiplying or dividing both parts by the same factor, not by adding the same amount.",
    prompt: "Write the multiplication that changes the known number, then use it on the other part."
  },
  {
    id: "find_scale_factor", title: "Find the scale factor", purpose: "procedural", supportLevel: "light", representation: "verbal",
    diagnosisCodes: ["wrong_scale_factor", "inverse_scale_factor", "unclassified_incorrect"],
    knowledgeComponentIds: ["kc-identify-scale-factor", "kc-apply-scale-factor"], learningProcesses: ["induction", "procedural_refinement"],
    instructionalPrincipleIds: ["ip-prompt-before-telling", "ip-immediate-targeted-feedback"],
    teachingText: "Compare the two known matching parts and ask: what number multiplies the first to make the second?",
    prompt: "Use that factor on the missing numerator or denominator, then retry."
  },
  {
    id: "cross_product_check", title: "Check using cross-products", purpose: "procedural", supportLevel: "guided", representation: "worked_example",
    diagnosisCodes: ["incorrect_equivalence_judgement"],
    knowledgeComponentIds: ["kc-verify-equivalence"], learningProcesses: ["procedural_refinement", "transfer"],
    instructionalPrincipleIds: ["ip-worked-example-fading", "ip-vary-representation", "ip-immediate-targeted-feedback"],
    teachingText: "Two fractions a/b and c/d are equivalent when a × d equals b × c.",
    prompt: "Calculate both cross-products and compare them before answering again."
  },
  {
    id: "worked_correction", title: "Study a worked correction", purpose: "procedural", supportLevel: "worked", representation: "worked_example",
    diagnosisCodes: ["fallback"],
    knowledgeComponentIds: ["kc-identify-scale-factor", "kc-apply-scale-factor"], learningProcesses: ["procedural_refinement", "fluency"],
    instructionalPrincipleIds: ["ip-worked-example-fading", "ip-immediate-targeted-feedback"],
    teachingText: "Find how one known part changed, and apply exactly the same multiplication or division to the other part.",
    prompt: "Now use the same two-step method and try once more."
  }
];

export function getIntervention(id: string) { return interventions.find((item) => item.id === id) ?? interventions[interventions.length - 1]; }
export function listInterventions() { return interventions; }
