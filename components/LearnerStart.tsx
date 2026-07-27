"use client";

import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

type Learner = { id: string; learner_code: string; name: string; age_band: string };

export default function LearnerStart() {
  const router = useRouter();
  const [learners, setLearners] = useState<Learner[]>([]);
  const [selectedId, setSelectedId] = useState("");
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function loadLearners() {
    setLoading(true);
    const response = await fetch("/api/learners", { cache: "no-store" });
    const data = await response.json();
    if (!response.ok) setError(data.error ?? "Unable to load learners.");
    else {
      setLearners(data.learners);
      setSelectedId((current) => current || data.learners[0]?.id || "");
    }
    setLoading(false);
  }

  useEffect(() => { void loadLearners(); }, []);

  async function addLearner(event: FormEvent) {
    event.preventDefault();
    setBusy(true); setError("");
    const response = await fetch("/api/learners", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name })
    });
    const data = await response.json();
    if (!response.ok) setError(data.error ?? "Unable to create learner.");
    else {
      setName("");
      await loadLearners();
      setSelectedId(data.learner.id);
    }
    setBusy(false);
  }

  async function startSession() {
    if (!selectedId) return setError("Choose or create a learner first.");
    setBusy(true); setError("");
    const response = await fetch("/api/sessions", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ learnerId: selectedId })
    });
    const data = await response.json();
    if (!response.ok) { setError(data.error ?? "Unable to start session."); setBusy(false); return; }
    router.push(`/tutor/${data.sessionId}`);
  }

  return (
    <section className="start-card" aria-labelledby="learner-heading">
      <div className="card-heading">
        <span className="eyebrow">Pilot workspace</span>
        <h2 id="learner-heading">Who is learning today?</h2>
        <p>Choose a learner. We will store a new equivalent-fractions session in PostgreSQL.</p>
      </div>

      <label className="field-label" htmlFor="learner">Learner</label>
      <select id="learner" value={selectedId} onChange={(e) => setSelectedId(e.target.value)} disabled={loading || busy}>
        {learners.length === 0 && <option value="">No learners yet</option>}
        {learners.map((learner) => <option key={learner.id} value={learner.id}>{learner.name} · {learner.learner_code}</option>)}
      </select>

      <button className="primary-button" onClick={startSession} disabled={loading || busy || !selectedId}>
        {busy ? "Starting…" : "Start learning session"}
      </button>

      <div className="divider"><span>or add a learner</span></div>

      <form onSubmit={addLearner} className="create-form">
        <label className="field-label" htmlFor="name">Learner name</label>
        <div className="inline-form">
          <input id="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Ananya" maxLength={60} />
          <button className="secondary-button" disabled={busy || name.trim().length < 2}>Add</button>
        </div>
      </form>
      {error && <p className="error-message" role="alert">{error}</p>}
    </section>
  );
}
