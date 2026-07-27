"use client";

import { FormEvent, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import FractionBar from "@/components/FractionBar";
import type { PendingIntervention, TutorSession } from "@/lib/db/queries";

type InterventionView = PendingIntervention & { nextAction?:"guided_retry" };
type Feedback = {
  isCorrect:boolean; phase:"initial"|"retry"; explanation:string; completed:boolean; advanced:boolean; intervention:InterventionView|null;
  diagnosis:{ code:string; label:string; confidence:number; evidence:string; productionRuleId:string; alternatives:Array<{code:string;label:string;confidence:number}> };
  mastery:{ conceptualBefore:number; conceptualAfter:number; proceduralBefore:number; proceduralAfter:number; confidenceAfter:number; misconceptions:Record<string,{probability:number;count:number;lastSeen:string}>; reason:string };
};

export default function TutorWorkspace({ session }: { session:TutorSession }) {
  const router=useRouter();
  const [answer,setAnswer]=useState("");
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [feedback,setFeedback]=useState<Feedback|null>(null);
  const [intervention,setIntervention]=useState<InterventionView|null>(session.pending_intervention);
  const [showTrace,setShowTrace]=useState(true);
  const [startedAt,setStartedAt]=useState(()=>Date.now());
  const problem=session.problem;
  const phase:"initial"|"retry"=intervention?"retry":"initial";
  const isJudgement=useMemo(()=>problem?.problem_type==="visual_judgement"||problem?.problem_type==="numeric_judgement",[problem]);

  async function submit(event:FormEvent) {
    event.preventDefault(); if(!answer.trim()) return;
    setBusy(true); setError("");
    const response=await fetch(`/api/sessions/${session.id}/answer`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({answer,responseTimeMs:Date.now()-startedAt,phase})});
    const data=await response.json();
    if(!response.ok){setError(data.error??"Unable to check the answer.");setBusy(false);return;}
    setFeedback(data);
    if(data.intervention) setIntervention(data.intervention);
    setBusy(false);
  }

  function continueLearning(){setAnswer("");setFeedback(null);setIntervention(null);setStartedAt(Date.now());router.refresh();}
  function beginRetry(){setAnswer("");setFeedback(null);setStartedAt(Date.now());}

  if(!problem||session.status==="completed") return <section className="completion-card"><div className="completion-icon">✓</div><span className="eyebrow">Session complete</span><h2>You completed the adaptive equivalent-fractions set.</h2><p>Your attempts, diagnoses, interventions, retry outcomes, and mastery changes have been stored.</p><a className="primary-button link-button" href="/">Start another session</a></section>;

  const waitingToRetry=Boolean(intervention)&&feedback?.phase==="initial";
  const retryFinished=feedback?.phase==="retry";
  const normalFinished=feedback?.phase==="initial"&&feedback.isCorrect;

  return <>
    <section className="workspace-grid">
      <article className="problem-panel">
        <div className="problem-topline"><div className="panel-label">Problem {problem.sequence_no} of {session.total_count}</div><div className="skill-chip">{phase==="retry"?"Guided retry":problem.skill_id}</div></div>
        <h2>{problem.prompt}</h2>
        {problem.problem_type==="visual_judgement"&&problem.left_numerator!==null&&problem.left_denominator!==null&&problem.right_numerator!==null&&problem.right_denominator!==null&&<div className="fraction-bars-wrap"><FractionBar numerator={problem.left_numerator} denominator={problem.left_denominator} label="First bar"/><FractionBar numerator={problem.right_numerator} denominator={problem.right_denominator} label="Second bar"/></div>}
        {problem.problem_type!=="visual_judgement"&&<div className="equation-card" aria-label="Fraction equation"><FractionTerm numerator={problem.left_numerator} denominator={problem.left_denominator} missingPosition={problem.missing_position} side="left"/><span className="equals-sign">=</span><FractionTerm numerator={problem.right_numerator} denominator={problem.right_denominator} missingPosition={problem.missing_position} side="right"/></div>}

        {intervention&&!retryFinished&&<InterventionCard intervention={intervention}/>} 

        {!feedback||(!waitingToRetry&&!retryFinished&&!normalFinished)?<AnswerForm answer={answer} setAnswer={setAnswer} isJudgement={isJudgement} busy={busy} error={error} retry={phase==="retry"} submit={submit}/>
        :waitingToRetry?<div className="feedback-card incorrect"><strong>Let’s work through this.</strong><p>{feedback?.diagnosis.label}</p><button className="primary-button" onClick={beginRetry}>Try again with support</button></div>
        :<div className={feedback?.isCorrect?"feedback-card correct":"feedback-card incorrect"}><strong>{feedback?.isCorrect?(feedback.phase==="retry"?"The intervention worked!":"Correct!"):"The retry is still not correct."}</strong><p>{feedback?.isCorrect?feedback.explanation:`${feedback?.explanation} Review the worked method before continuing.`}</p><button className="primary-button" onClick={continueLearning}>{feedback?.completed?"See session result":"Next problem"}</button></div>}
      </article>

      <aside className="tutor-panel"><div className="panel-label">Tutor</div><div className="tutor-avatar">T</div><h2>{intervention&&!retryFinished?intervention.title:feedback?(feedback.isCorrect?"Good reasoning.":"Let’s learn from that."):"Take a careful look."}</h2><p>{intervention&&!retryFinished?intervention.teachingText:feedback?feedback.explanation:isJudgement?"Compare the amount covered, not only the number of pieces.":"Look for the number that multiplies both the numerator and denominator."}</p><div className="mastery-mini"><div><span>Conceptual</span><strong>{Math.round((feedback?.mastery.conceptualAfter??session.conceptual_mastery)*100)}%</strong></div><div><span>Procedural</span><strong>{Math.round((feedback?.mastery.proceduralAfter??session.procedural_mastery)*100)}%</strong></div></div><div className="build-status"><span className="status-dot"/>Adaptive diagnosis, teaching, and retry active</div></aside>
    </section>

    {feedback&&<section className="trace-section"><button className="trace-toggle" onClick={()=>setShowTrace(v=>!v)}>{showTrace?"Hide":"Show"} developer decision trace</button>{showTrace&&<div className="trace-grid"><Trace label="Attempt phase" value={feedback.phase}/><Trace label="Production rule" value={feedback.diagnosis.productionRuleId}/><Trace label="Diagnosis" value={feedback.diagnosis.label}/><Trace label="Confidence" value={`${Math.round(feedback.diagnosis.confidence*100)}%`}/><Trace label="Evidence" value={feedback.diagnosis.evidence}/><Trace label="Selected intervention" value={feedback.intervention?.title??intervention?.title??"None — answer advanced directly"}/><Trace label="Decision reason" value={feedback.intervention?.decisionReason??intervention?.decisionReason??"No intervention required"}/><Trace label="KLI knowledge component" value={(feedback.intervention??intervention)?.kli.primaryKnowledgeComponent.name??"No intervention required"}/><Trace label="KLI learning process" value={(feedback.intervention??intervention)?.kli.learningProcess.replaceAll("_"," ")??"No intervention required"}/><Trace label="KLI instructional principles" value={(feedback.intervention??intervention)?.kli.instructionalPrinciples.map((item:{name:string})=>item.name).join("; ")??"No intervention required"}/><Trace label="KLI rationale" value={(feedback.intervention??intervention)?.kli.rationale??"No intervention required"}/><Trace label="Next action" value={feedback.intervention?"Guided retry":feedback.phase==="retry"?`Advance; intervention ${feedback.isCorrect?"successful":"unsuccessful"}`:"Advance to next problem"}/><Trace label="Conceptual mastery" value={`${pct(feedback.mastery.conceptualBefore)} → ${pct(feedback.mastery.conceptualAfter)}`}/><Trace label="Procedural mastery" value={`${pct(feedback.mastery.proceduralBefore)} → ${pct(feedback.mastery.proceduralAfter)}`}/><Trace label="Update reason" value={feedback.mastery.reason}/><Trace label="Misconceptions" value={formatMisconceptions(feedback.mastery.misconceptions)}/></div>}</section>}
  </>;
}

function AnswerForm({answer,setAnswer,isJudgement,busy,error,retry,submit}:{answer:string;setAnswer:(value:string)=>void;isJudgement:boolean;busy:boolean;error:string;retry:boolean;submit:(event:FormEvent)=>void}){
  return <form className="answer-form" onSubmit={submit}><label className="field-label" htmlFor="answer">{retry?"Your retry answer":"Your answer"}</label>{isJudgement?<div className="choice-row"><button type="button" className={answer==="yes"?"choice selected":"choice"} onClick={()=>setAnswer("yes")}>Yes, equivalent</button><button type="button" className={answer==="no"?"choice selected":"choice"} onClick={()=>setAnswer("no")}>No, different</button></div>:<input id="answer" inputMode="numeric" value={answer} onChange={e=>setAnswer(e.target.value)} placeholder="Enter the missing whole number" autoComplete="off"/>}<button className="primary-button" disabled={busy||!answer.trim()}>{busy?"Checking…":retry?"Check retry":"Check answer"}</button>{error&&<p className="error-message" role="alert">{error}</p>}</form>;
}
function InterventionCard({intervention}:{intervention:InterventionView}){return <div className="intervention-card"><div className="intervention-meta"><span>{intervention.purpose}</span><span>{intervention.supportLevel} support</span><span>{intervention.representation.replace("_"," ")}</span><span>{intervention.kli.learningProcess.replaceAll("_"," ")}</span></div><h3>{intervention.title}</h3><p>{intervention.teachingText}</p><div className="intervention-prompt">{intervention.prompt}</div></div>}
function pct(value:number){return `${Math.round(value*100)}%`;}
function formatMisconceptions(items:Record<string,{probability:number;count:number}>){const entries=Object.entries(items).sort((a,b)=>b[1].probability-a[1].probability);return entries.length?entries.map(([code,item])=>`${code}: ${Math.round(item.probability*100)}% (${item.count} evidence point${item.count===1?"":"s"})`).join("; "):"No active misconception hypothesis";}
function Trace({label,value}:{label:string;value:string}){return <div className="trace-item"><span>{label}</span><strong>{value}</strong></div>;}
function FractionTerm({numerator,denominator,missingPosition,side}:{numerator:number|null;denominator:number|null;missingPosition:string|null;side:"left"|"right"}){const nm=missingPosition===`${side}_numerator`||numerator===null;const dm=missingPosition===`${side}_denominator`||denominator===null;return <span className="stacked-fraction"><span>{nm?"?":numerator}</span><span>{dm?"?":denominator}</span></span>;}
