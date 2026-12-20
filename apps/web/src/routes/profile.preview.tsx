import { createFileRoute, Link, redirect } from "@tanstack/react-router";
import { ProfileArticle } from "../components/ProfileArticle";
import { StatusBadge } from "../components/StatusPanel";
import { artisanProfiles } from "../lib/artisan-profiles";
import { authClient } from "../lib/auth";

export const Route = createFileRoute("/profile/preview")({
  loader: async () => {
    const user = await authClient.getSession();
    if (!user) throw redirect({ to: "/login", search: { redirect: "/profile/preview" } });
    const profile = await artisanProfiles.getOwn();
    if (!profile) throw redirect({ to: "/profile" });
    return profile;
  },
  pendingComponent: () => (
    <main>
      <p>Loading preview…</p>
    </main>
  ),
  errorComponent: () => (
    <main>
      <p role="alert">The preview could not be loaded. Please try again.</p>
    </main>
  ),
  component: Preview,
});

function Preview() {
  const profile = Route.useLoaderData();
  return (
    <main>
      <div className="preview-banner" role="note">
        <div>
          <strong>Preview</strong> <StatusBadge status={profile.status} />
          <p className="muted">
            {profile.status === "published"
              ? "This is your public profile as visitors see it."
              : "This is how your profile will look once it is published. Only you can see it."}
          </p>
        </div>
        <div className="actions">
          <Link to="/profile" className="button button-secondary">
            Back to editing
          </Link>
          {profile.status === "published" && (
            <Link to="/artisans/$profileId" params={{ profileId: profile.id }} className="button">
              View public page
            </Link>
          )}
        </div>
      </div>
      <ProfileArticle profile={profile.display} />
    </main>
  );
}
