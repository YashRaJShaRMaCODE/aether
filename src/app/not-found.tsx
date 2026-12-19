import Link from "next/link";

export default function NotFound() {
  return (
    <main className="auth">
      <div className="auth-box">
        <p className="eyebrow">404</p>
        <h1 className="display">Nothing here.</h1>
        <p className="note">That page or chat doesn&apos;t exist, or it isn&apos;t yours.</p>
        <Link className="btn" href="/chat" style={{ marginTop: 24 }}>Back to Aether</Link>
      </div>
    </main>
  );
}
