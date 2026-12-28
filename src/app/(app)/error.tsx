"use client";

export default function AppError({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="empty">
      <div role="alert">
        <h1 className="display">Could not load this.</h1>
        <p className="note">Aether&apos;s database did not answer. Nothing is lost; try again in a moment.</p>
        <button className="btn" onClick={() => retry()} style={{ marginTop: 24 }} type="button">Try again</button>
      </div>
    </div>
  );
}
