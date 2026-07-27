import Link from "next/link";
export default function NotFound() {
  return <main className="center-page"><h1>Session not found</h1><p>This tutoring session does not exist or is no longer available.</p><Link className="primary-button link-button" href="/">Choose a learner</Link></main>;
}
