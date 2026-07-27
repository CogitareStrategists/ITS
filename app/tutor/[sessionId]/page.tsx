import Link from "next/link";
import { notFound } from "next/navigation";
import TutorWorkspace from "@/components/TutorWorkspace";
import { getSession } from "@/lib/db/queries";

export const dynamic = "force-dynamic";

export default async function TutorPage({ params }: { params: Promise<{ sessionId: string }> }) {
  const { sessionId } = await params;
  const session = await getSession(sessionId);
  if (!session) notFound();

  const progress = session.total_count > 0 ? Math.round((session.completed_count / session.total_count) * 100) : 0;

  return (
    <main className="tutor-shell">
      <header className="tutor-header">
        <div><span className="eyebrow">Equivalent fractions</span><h1>Welcome, {session.learner_name}</h1></div>
        <div className="session-badge">{session.status === "completed" ? "Session complete" : "Session active"}</div>
      </header>

      <section className="progress-card">
        <div><span>Current skill</span><strong>{session.current_skill_id ?? "Completed"}</strong></div>
        <div><span>Problems completed</span><strong>{session.completed_count} of {session.total_count}</strong></div>
        <div><span>Session progress</span><strong>{progress}%</strong></div>
      </section>
      <div className="progress-track"><span style={{ width: `${progress}%` }} /></div>

      <TutorWorkspace session={session} />

      <footer className="workspace-footer">
        <span>Learner ID: {session.learner_code}</span>
        <span>Session: {session.id.slice(0, 8)}</span>
        <Link href="/">Return to learner selection</Link>
      </footer>
    </main>
  );
}
