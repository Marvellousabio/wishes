import Link from "next/link";

export const metadata = { title: "Privacy policy" };

export default function Privacy() {
  return (
    <div className="page">
      <main className="prose">
        <h1>Privacy policy</h1>
        <p>Last updated: December 2026</p>
        <h2>Your wishes</h2>
        <p>
          We don&apos;t store the wishes you write. The names and message are packed into the link itself, so only
          people who have the link can read the wish.
        </p>
        <h2>Analytics</h2>
        <p>We count visits and button taps with Vercel Analytics, which does not use cookies or identify you.</p>
        <h2>Advertising</h2>
        <p>
          We show ads from Google AdSense to keep this site free. Google and its partners use cookies to show ads
          based on your visits to this and other websites. You can turn off personalised ads at{" "}
          <a href="https://adssettings.google.com">Google Ad Settings</a>, and learn more at{" "}
          <a href="https://policies.google.com/technologies/ads">how Google uses information from sites that use its services</a>.
        </p>
        <Link className="btn primary" href="/">Create a wish</Link>
      </main>
    </div>
  );
}
