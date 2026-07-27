import { getIntervention, listInterventions } from "@/lib/interventions/catalog";
import type { KliProfile } from "@/lib/kli/model";

export type PedagogicalInput = {
  diagnosisCode: string;
  diagnosisConfidence: number;
  conceptualMastery: number;
  proceduralMastery: number;
  misconceptionCount: number;
  previousInterventionIds: string[];
  kli: KliProfile;
};

export type PedagogicalDecision = {
  interventionId: string;
  reason: string;
  nextAction: "guided_retry";
  kli: KliProfile;
};

export function chooseIntervention(input: PedagogicalInput): PedagogicalDecision {
  const candidates = listInterventions().filter((item) =>
    item.knowledgeComponentIds.includes(input.kli.primaryKnowledgeComponentId) &&
    item.learningProcesses.includes(input.kli.learningProcess)
  );

  let selected = candidates.find((item) => item.diagnosisCodes.includes(input.diagnosisCode)) ?? candidates[0];
  if (!selected || input.diagnosisConfidence < 0.55) selected = getIntervention("find_scale_factor");
  if (input.misconceptionCount >= 2 || input.previousInterventionIds.includes(selected.id)) selected = getIntervention("worked_correction");

  const reason = input.misconceptionCount >= 2
    ? `KLI selected ${input.kli.learningProcess.replaceAll("_", " ")} for ${input.kli.primaryKnowledgeComponentId}. Repeated evidence escalated support to a worked correction.`
    : input.diagnosisConfidence < 0.55
      ? `KLI selected ${input.kli.learningProcess.replaceAll("_", " ")}; diagnosis confidence is low, so the tutor uses a broadly diagnostic scale-factor prompt.`
      : `${selected.title} matches knowledge component ${input.kli.primaryKnowledgeComponentId}, learning process ${input.kli.learningProcess.replaceAll("_", " ")}, and the diagnosed rule ${input.diagnosisCode}.`;

  return { interventionId: selected.id, reason, nextAction: "guided_retry", kli: input.kli };
}
