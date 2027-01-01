import Link from "next/link";
import { Mark } from "@/components/mark";
import "./site.css";

export default function SiteLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <a className="skip" href="#main">Skip to the page</a>
      <nav aria-label="Main" className="top">
        <Link className="mark" href="/"><Mark /> Aether</Link>
        <span className="top-links">
          <Link href="/modes">Five lines</Link>
          <Link href="/developers">Developers</Link>
          <Link href="/night">Night shift</Link>
          <Link href="/astra">Astra</Link>
        </span>
        <Link className="btn btn-sm" href="/chat">Open Aether</Link>
      </nav>
      <main id="main">{children}</main>
      <footer className="foot">
        <div className="foot-in">
          <nav aria-label="Footer">
            <Link href="/">The exchange</Link>
            <Link href="/modes">Five lines</Link>
            <Link href="/developers">Developers</Link>
            <Link href="/night">Night shift</Link>
            <Link href="/astra">Astra</Link>
            <Link href="/astra/say">Draw your voice</Link>
            <a download href="/aether.apk">Android app</a>
          </nav>
          <p>Aether and Astra are made by <a href="https://my-portfolio-ten-tau-95.vercel.app">Yash Raj Sharma</a>. Accounts are by invitation.</p>
        </div>
      </footer>
    </>
  );
}
