import { createFileRoute, redirect } from "@tanstack/react-router";
import { useState } from "react";
import { ProfileForm } from "../components/ProfileForm";
import { StatusPanel } from "../components/StatusPanel";
import {
  artisanProfiles,
  type OwnerProfileView,
  type ProfileResult,
} from "../lib/artisan-profiles";
import { authClient } from "../lib/auth";
import { craftTaxonomy } from "../lib/craft-taxonomy";
import { missingMessages } from "../lib/profile-form";

export const Route = createFileRoute("/profile/")({
  // Comprobación propia, no la sesión en caché de la raíz: la sesión pudo caducar o cerrarse en otra pestaña.
  loader: async () => {
    const user = await authClient.getSession();
    if (!user) throw redirect({ to: "/login", search: { redirect: "/profile" } });
    const [profile, crafts, materials, regions] = await Promise.all([
      artisanProfiles.getOwn(),
      craftTaxonomy.listCrafts(),
      craftTaxonomy.listMaterials(),
      craftTaxonomy.listRegions(),
    ]);
    const craftId = profile?.content.craftId;
    const techniques = craftId
      ? ((await craftTaxonomy.getCraftWithTechniques(craftId))?.techniques ?? [])
      : [];
    return { user, profile, crafts, materials, regions, techniques };
  },
  pendingComponent: () => (
    <main>
      <p>Loading your profile…</p>
    </main>
  ),
  errorComponent: () => (
    <main>
      <p role="alert">Your profile could not be loaded. Please try again.</p>
    </main>
  ),
  component: ProfileEditor,
});

const PUBLISH_FAILURES = {
  signed_out: "Your session has ended. Sign in again.",
  not_found: "Your profile could not be found. Reload the page.",
  not_published: "Your profile is not published.",
  exists: "Something went wrong. Reload the page.",
  invalid: "Something went wrong. Reload the page.",
  unavailable: "That didn't work. Check your connection and try again.",
} as const;

function ProfileEditor() {
  const data = Route.useLoaderData();
  const [profile, setProfile] = useState<OwnerProfileView | null>(data.profile);
  const [dirty, setDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ kind: "ok" | "error"; text: string }>();

  async function run(
    action: () => Promise<ProfileResult>,
    success: (p: OwnerProfileView) => string,
  ) {
    setBusy(true);
    setMessage(undefined);
    const result = await action();
    setBusy(false);
    if (result.ok) {
      setProfile(result.profile);
      setMessage({ kind: "ok", text: success(result.profile) });
      return;
    }
    const failure = result.failure;
    setMessage({
      kind: "error",
      text:
        failure.kind === "incomplete"
          ? `Add before publishing: ${missingMessages(failure.missing).join(", ").toLowerCase()}.`
          : PUBLISH_FAILURES[failure.kind],
    });
  }

  const publish = () =>
    run(artisanProfiles.requestPublication, (p) =>
      p.status === "published"
        ? "Your profile is now public."
        : "Submitted. It will be published once your email is verified.",
    );
  const unpublish = () => run(artisanProfiles.unpublish, () => "Your profile is a draft again.");

  const form = (
    <ProfileForm
      key={profile?.id ?? "new"}
      initial={profile?.content ?? null}
      crafts={data.crafts}
      materials={data.materials}
      regions={data.regions}
      techniques={data.techniques}
      submitLabel={profile ? "Save changes" : "Create draft"}
      pendingLabel={profile ? "Saving…" : "Creating…"}
      onSave={(content) =>
        profile ? artisanProfiles.update(content) : artisanProfiles.create(content)
      }
      onSaved={(saved) => {
        // El aviso de publicación anterior deja de ser cierto tras editar: se sustituye o se retira.
        setMessage(
          profile ? undefined : { kind: "ok", text: "Draft created. Only you can see it." },
        );
        setProfile(saved);
      }}
      onDirtyChange={setDirty}
    />
  );

  if (!profile)
    return (
      <main>
        <p className="eyebrow">Artisan profile</p>
        <h1>Start your artisan profile</h1>
        <p className="lede">
          Begin with your name. Save a draft at any time and come back to add your story, your craft
          and where you work.
        </p>
        <hr className="rule" />
        <div className="editor">
          {form}
          <aside className="sidebar">
            <section className="panel">
              <h2>How publishing works</h2>
              <ol className="muted">
                <li>Create a draft. Only you can see it.</li>
                <li>Add a short biography, your craft and your region.</li>
                <li>Preview it, then submit it for publication.</li>
                <li>It goes public once your email address is verified.</li>
              </ol>
            </section>
          </aside>
        </div>
      </main>
    );

  return (
    <main>
      <p className="eyebrow">Artisan profile</p>
      <h1>Your artisan profile</h1>
      <p className="muted">Signed in as {data.user.email}.</p>
      <hr className="rule" />
      <div className="editor">
        {form}
        <aside className="sidebar">
          <StatusPanel
            profile={profile}
            dirty={dirty}
            busy={busy}
            message={message}
            onPublish={publish}
            onUnpublish={unpublish}
          />
        </aside>
      </div>
    </main>
  );
}
