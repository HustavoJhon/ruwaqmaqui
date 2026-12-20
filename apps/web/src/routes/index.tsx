import { createFileRoute, Link } from "@tanstack/react-router";
import { useSessionUser } from "../lib/session";

export const Route = createFileRoute("/")({
  component: Home,
});

function Home() {
  const user = useSessionUser();
  return (
    <main>
      <section className="hero">
        <p className="eyebrow">Handmade in the Andes</p>
        <h1>The people and stories behind every craft.</h1>
        <p className="lede">
          Ruwaqmaqui is a home for artisans: a place to tell who you are, where your work comes from
          and how it is made, in your own words.
        </p>
        <div className="actions">
          <Link to="/artisans" className="button">
            Meet the artisans
          </Link>
          {user ? (
            <Link to="/profile" className="button button-secondary">
              Your artisan profile
            </Link>
          ) : (
            <Link to="/register" className="button button-secondary">
              Create your artisan profile
            </Link>
          )}
        </div>
      </section>
      <section className="features" aria-label="How it works">
        <div>
          <h2>Your story first</h2>
          <p>Write your biography and the history of your craft in the language you work in.</p>
        </div>
        <div>
          <h2>Rooted in place</h2>
          <p>Show your region, town and community, and the techniques and materials you use.</p>
        </div>
        <div>
          <h2>Published when verified</h2>
          <p>
            Draft and preview your profile privately. It goes public once your account is verified.
          </p>
        </div>
      </section>
    </main>
  );
}
