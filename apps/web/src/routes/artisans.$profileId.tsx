import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ProfileArticle } from "../components/ProfileArticle";
import { artisanProfiles } from "../lib/artisan-profiles";

export const Route = createFileRoute("/artisans/$profileId")({
  loader: async ({ params }) => {
    const profile = await artisanProfiles.getPublic(params.profileId);
    if (!profile) throw notFound();
    return profile;
  },
  pendingComponent: () => (
    <main>
      <p>Loading profile…</p>
    </main>
  ),
  errorComponent: () => (
    <main>
      <p role="alert">This profile could not be loaded. Please try again.</p>
    </main>
  ),
  notFoundComponent: () => (
    <main>
      <h1>Profile not found</h1>
      <p>
        It may not be published yet. <Link to="/artisans">See all artisans</Link>
      </p>
    </main>
  ),
  component: ArtisanPage,
});

function ArtisanPage() {
  const profile = Route.useLoaderData();
  return (
    <main>
      <p>
        <Link to="/artisans">← All artisans</Link>
      </p>
      <ProfileArticle profile={profile} />
    </main>
  );
}
