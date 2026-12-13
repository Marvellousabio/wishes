import Link from "next/link";

export default function NotFound() {
  return (
    <div className="xmas">
      <main>
        <h1 style={{ marginTop: 60 }}>This wish got lost in the snow ❄️</h1>
        <p className="sub">The link may be incomplete. Ask the sender to share it again.</p>
        <Link className="btn primary" href="/">Create your own wish</Link>
      </main>
    </div>
  );
}
