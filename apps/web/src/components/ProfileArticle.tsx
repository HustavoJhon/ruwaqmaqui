// Presentación editorial de un perfil de artesano: la usan la página pública y la vista previa del dueño.
// Los textos del artesano llevan su idioma (lang) para lectores de pantalla y traducción (ADR-0004).
import type { ProfileDisplay } from "../lib/artisan-profiles";
import { LOCALE_NAMES, paragraphs } from "../lib/profile-form";

const COUNTRY_NAMES: Record<string, string> = { PE: "Peru" };

export function originLine(p: Pick<ProfileDisplay, "locality" | "region">): string {
  return [
    p.locality,
    p.region?.name,
    p.region && (COUNTRY_NAMES[p.region.countryCode] ?? p.region.countryCode),
  ]
    .filter(Boolean)
    .join(", ");
}

export function ProfileArticle({ profile }: { profile: ProfileDisplay }) {
  const story = paragraphs(profile.story);
  const origin = originLine(profile);
  const language = LOCALE_NAMES[profile.locale as keyof typeof LOCALE_NAMES];
  return (
    <article className="profile">
      <header className="profile-header">
        <p className="eyebrow">
          {[profile.craft?.name ?? "Artisan", origin].filter(Boolean).join(" · ")}
        </p>
        <h1 lang={profile.locale}>{profile.displayName}</h1>
        {profile.workshopName && (
          <p className="profile-workshop" lang={profile.locale}>
            {profile.workshopName}
          </p>
        )}
        {profile.bio ? (
          <p className="lede" lang={profile.locale}>
            {profile.bio}
          </p>
        ) : (
          <p className="empty">No biography yet.</p>
        )}
      </header>

      <section className="profile-body" aria-labelledby="story-heading">
        <h2 id="story-heading">Story</h2>
        {story.length > 0 ? (
          <div lang={profile.locale}>
            {story.map((paragraph, i) => (
              <p key={i}>{paragraph}</p>
            ))}
          </div>
        ) : (
          <p className="empty">This artisan hasn't shared their story yet.</p>
        )}
      </section>

      <aside className="profile-facts" aria-label="About the work">
        {profile.craft && (
          <section>
            <h2>Craft</h2>
            <p lang={profile.craft.locale}>{profile.craft.name}</p>
          </section>
        )}
        {profile.techniques.length > 0 && (
          <section>
            <h2>Techniques</h2>
            <ul className="tags">
              {profile.techniques.map((t) => (
                <li key={t.id} lang={t.locale}>
                  {t.name}
                </li>
              ))}
            </ul>
          </section>
        )}
        {profile.materials.length > 0 && (
          <section>
            <h2>Materials</h2>
            <ul className="tags">
              {profile.materials.map((m) => (
                <li key={m.id} lang={m.locale}>
                  {m.name}
                </li>
              ))}
            </ul>
          </section>
        )}
        {(origin || profile.community) && (
          <section>
            <h2>Origin</h2>
            {origin && <p>{origin}</p>}
            {profile.community && <p lang={profile.locale}>{profile.community}</p>}
          </section>
        )}
        {language && (
          <section>
            <h2>Written in</h2>
            <p>{language}</p>
          </section>
        )}
      </aside>
    </article>
  );
}
