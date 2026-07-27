import LearnerStart from "@/components/LearnerStart";

export default function Home() {
  return (
    <main className="landing-shell">
      <section className="hero-copy">
        <span className="eyebrow">ICSE Grade 6 · Fractions</span>
        <h1>Understand equivalent fractions, one careful step at a time.</h1>
        <p className="hero-text">This first product slice will learn from each response, choose a teaching action, and help the learner try again.</p>
        <div className="promise-grid">
          <div><strong>4</strong><span>micro-skills</span></div>
          <div><strong>15</strong><span>curated problems</span></div>
          <div><strong>Traceable</strong><span>tutor decisions</span></div>
        </div>
      </section>
      <LearnerStart />
    </main>
  );
}
