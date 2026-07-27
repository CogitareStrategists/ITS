import path from "node:path";
import dotenv from "dotenv";
import { Pool } from "pg";

dotenv.config({ path: path.join(process.cwd(), ".env.local") });
dotenv.config({ path: path.join(process.cwd(), ".env") });

const skills = [
  ["EF-01", "Recognise equivalence visually", "Judge whether two visual fractions represent the same quantity.", "primarily_conceptual", 1],
  ["EF-02", "Verify equivalence numerically", "Determine whether two symbolic fractions are equivalent.", "conceptual_and_procedural", 2],
  ["EF-03", "Generate an equivalent fraction", "Multiply or divide numerator and denominator by the same non-zero whole number.", "procedural_grounded_in_concept", 3],
  ["EF-04", "Find a missing value", "Complete an equivalent fraction by identifying and applying a scale factor.", "procedural_and_strategic", 4]
] as const;

const problems = [
  ["EF-P01", "EF-01", 1, "visual_judgement", "Do these fraction bars show the same amount?", 1, 2, 2, 4, null, "yes", "One half and two fourths cover the same amount."],
  ["EF-P02", "EF-01", 2, "visual_judgement", "Do these fraction bars show the same amount?", 2, 3, 3, 6, null, "no", "Two thirds is greater than three sixths, which equals one half."],
  ["EF-P03", "EF-02", 3, "numeric_judgement", "Are 3/4 and 6/8 equivalent?", 3, 4, 6, 8, null, "yes", "Both numerator and denominator were multiplied by 2."],
  ["EF-P04", "EF-02", 4, "numeric_judgement", "Are 2/5 and 6/10 equivalent?", 2, 5, 6, 10, null, "no", "2 × 10 is 20, while 5 × 6 is 30, so the fractions are not equivalent."],
  ["EF-P05", "EF-03", 5, "generate_value", "Complete the equivalent fraction: 2/3 = ?/9", 2, 3, null, 9, "right_numerator", "6", "The denominator was multiplied by 3, so multiply the numerator by 3 too: 2 × 3 = 6."],
  ["EF-P06", "EF-03", 6, "generate_value", "Complete the equivalent fraction: 4/5 = 12/?", 4, 5, 12, null, "right_denominator", "15", "The numerator was multiplied by 3, so 5 must also be multiplied by 3."],
  ["EF-P07", "EF-04", 7, "missing_value", "Find the missing number: ?/12 = 3/4", null, 12, 3, 4, "left_numerator", "9", "Four was multiplied by 3 to get 12, so three must be multiplied by 3 to get 9."],
  ["EF-P08", "EF-04", 8, "missing_value", "Find the missing number: 5/8 = 15/?", 5, 8, 15, null, "right_denominator", "24", "Five was multiplied by 3 to get 15, so eight must be multiplied by 3 to get 24."]
] as const;


const knowledgeComponents = [
  ["kc-equivalence-preserves-quantity", "Equivalent fractions preserve quantity", "Different numerator-denominator pairs can name the same amount.", "conceptual"],
  ["kc-both-parts-scale-together", "Numerator and denominator scale together", "Multiplying or dividing both parts by the same non-zero factor preserves equivalence.", "conceptual"],
  ["kc-identify-scale-factor", "Identify the common scale factor", "Determine the multiplicative relationship between corresponding numerators or denominators.", "procedural"],
  ["kc-apply-scale-factor", "Apply the scale factor to the missing part", "Use the identified factor on the corresponding missing numerator or denominator.", "procedural"],
  ["kc-verify-equivalence", "Verify fraction equivalence", "Check equivalence using quantity comparison, scaling, or cross-products.", "strategic"]
] as const;

const instructionalPrinciples = [
  ["ip-contrast-quantities", "Contrast quantities, not piece counts", "Use aligned visual representations to compare the total amount represented.", ["sense_making", "induction"]],
  ["ip-explain-invariance", "Explain the invariant", "Make explicit that scaling both parts by the same factor leaves the represented quantity unchanged.", ["sense_making"]],
  ["ip-prompt-before-telling", "Prompt before telling", "Ask the learner to identify the relationship before providing the completed procedure.", ["induction", "procedural_refinement"]],
  ["ip-worked-example-fading", "Worked example with fading", "Model the procedure, then return responsibility through a guided retry.", ["procedural_refinement", "fluency"]],
  ["ip-vary-representation", "Vary representation", "Present the same knowledge across visual, numeric, and missing-value formats.", ["transfer"]],
  ["ip-immediate-targeted-feedback", "Immediate targeted feedback", "Respond directly to the diagnosed rule and require another attempt.", ["sense_making", "procedural_refinement", "fluency"]]
] as const;

const problemKnowledgeComponents: Record<string, string[]> = {
  "EF-P01": ["kc-equivalence-preserves-quantity", "kc-verify-equivalence"],
  "EF-P02": ["kc-equivalence-preserves-quantity", "kc-verify-equivalence"],
  "EF-P03": ["kc-equivalence-preserves-quantity", "kc-identify-scale-factor", "kc-verify-equivalence"],
  "EF-P04": ["kc-equivalence-preserves-quantity", "kc-identify-scale-factor", "kc-verify-equivalence"],
  "EF-P05": ["kc-both-parts-scale-together", "kc-identify-scale-factor", "kc-apply-scale-factor"],
  "EF-P06": ["kc-both-parts-scale-together", "kc-identify-scale-factor", "kc-apply-scale-factor"],
  "EF-P07": ["kc-both-parts-scale-together", "kc-identify-scale-factor", "kc-apply-scale-factor"],
  "EF-P08": ["kc-both-parts-scale-together", "kc-identify-scale-factor", "kc-apply-scale-factor"]
};

async function main() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is required");
  const pool = new Pool({ connectionString });
  try {
    for (const skill of skills) {
      await pool.query(
        `INSERT INTO skills (id, name, description, knowledge_profile, sequence_no, success_criteria)
         VALUES ($1,$2,$3,$4,$5,$6::jsonb)
         ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name, description=EXCLUDED.description,
           knowledge_profile=EXCLUDED.knowledge_profile, sequence_no=EXCLUDED.sequence_no,
           success_criteria=EXCLUDED.success_criteria`,
        [...skill, JSON.stringify({ conceptual: 0.75, procedural: 0.8 })]
      );
    }

    for (const component of knowledgeComponents) {
      await pool.query(`INSERT INTO knowledge_components (id,name,description,knowledge_type) VALUES ($1,$2,$3,$4)
        ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name,description=EXCLUDED.description,knowledge_type=EXCLUDED.knowledge_type`, component);
    }

    for (const principle of instructionalPrinciples) {
      await pool.query(`INSERT INTO instructional_principles (id,name,description,supported_processes) VALUES ($1,$2,$3,$4)
        ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name,description=EXCLUDED.description,supported_processes=EXCLUDED.supported_processes`, principle);
    }

    for (const problem of problems) {
      await pool.query(
        `INSERT INTO problems
          (id, skill_id, sequence_no, problem_type, prompt, left_numerator, left_denominator,
           right_numerator, right_denominator, missing_position, expected_answer, explanation)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
         ON CONFLICT (id) DO UPDATE SET
           skill_id=EXCLUDED.skill_id, sequence_no=EXCLUDED.sequence_no,
           problem_type=EXCLUDED.problem_type, prompt=EXCLUDED.prompt,
           left_numerator=EXCLUDED.left_numerator, left_denominator=EXCLUDED.left_denominator,
           right_numerator=EXCLUDED.right_numerator, right_denominator=EXCLUDED.right_denominator,
           missing_position=EXCLUDED.missing_position, expected_answer=EXCLUDED.expected_answer,
           explanation=EXCLUDED.explanation`,
        problem
      );
    }

    for (const [problemId, componentIds] of Object.entries(problemKnowledgeComponents)) {
      for (const componentId of componentIds) {
        await pool.query(`INSERT INTO problem_knowledge_components (problem_id,knowledge_component_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`, [problemId, componentId]);
      }
    }

    const productionRules = [
      ["PR-EF-VERIFY-EQUIVALENCE", "Verify equivalent fractions", "Compares represented quantities or uses a valid numerical equivalence test.", "correct", ["EF-01","EF-02"]],
      ["PR-EF-SCALE-BOTH", "Scale numerator and denominator", "Applies the same non-zero scale factor to numerator and denominator.", "correct", ["EF-03","EF-04"]],
      ["BR-EF-COUNT-PIECES", "Count pieces instead of quantity", "Judges visual fractions by partition count rather than shaded quantity.", "buggy", ["EF-01"]],
      ["BR-EF-SURFACE-COMPARE", "Compare visible numbers", "Compares numerators or denominators directly instead of proportional value.", "buggy", ["EF-02"]],
      ["BR-EF-CHANGE-NUMERATOR-ONLY", "Change numerator only", "Changes the numerator while leaving the denominator unchanged.", "buggy", ["EF-03","EF-04"]],
      ["BR-EF-CHANGE-DENOMINATOR-ONLY", "Change denominator only", "Changes the denominator while leaving the numerator unchanged.", "buggy", ["EF-03","EF-04"]],
      ["BR-EF-ADD-SAME-AMOUNT", "Add instead of scale", "Adds a difference instead of multiplying by a common scale factor.", "buggy", ["EF-03","EF-04"]],
      ["BR-EF-COPY-VISIBLE-VALUE", "Copy visible value", "Copies a displayed value into the missing position.", "buggy", ["EF-03","EF-04"]],
      ["BR-EF-UNCLASSIFIED", "Unclassified error", "Incorrect response not matched by an encoded buggy rule.", "buggy", ["EF-01","EF-02","EF-03","EF-04"]]
    ] as const;
    for (const rule of productionRules) {
      await pool.query(`INSERT INTO production_rules (id,name,description,rule_type,skill_ids)
        VALUES ($1,$2,$3,$4,$5) ON CONFLICT (id) DO UPDATE SET name=EXCLUDED.name,description=EXCLUDED.description,rule_type=EXCLUDED.rule_type,skill_ids=EXCLUDED.skill_ids`, rule);
    }

    const learnerResult = await pool.query<{ id: string }>(
      `INSERT INTO learners (learner_code, name)
       VALUES ('PILOT-001', 'Pilot Learner')
       ON CONFLICT (learner_code) DO UPDATE SET name=EXCLUDED.name
       RETURNING id`
    );

    await pool.query(
      `INSERT INTO learner_skill_state (learner_id, skill_id)
       SELECT $1, id FROM skills ON CONFLICT DO NOTHING`,
      [learnerResult.rows[0].id]
    );
    console.log("Seed completed. Added KLI model, 8 problems, and pilot learner.");
  } finally {
    await pool.end();
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
