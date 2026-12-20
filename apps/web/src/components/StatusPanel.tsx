// Estado de publicación del perfil y las acciones disponibles en cada estado.
import { Link } from "@tanstack/react-router";
import type { OwnerProfileView } from "../lib/artisan-profiles";
import { missingMessages, STATUS_COPY } from "../lib/profile-form";

export interface StatusPanelProps {
  profile: OwnerProfileView;
  dirty: boolean;
  busy: boolean;
  message?: { kind: "ok" | "error"; text: string };
  onPublish(): void;
  onUnpublish(): void;
}

export function StatusBadge({ status }: { status: OwnerProfileView["status"] }) {
  return <span className={`status status-${status}`}>{STATUS_COPY[status].label}</span>;
}

export function StatusPanel({
  profile,
  dirty,
  busy,
  message,
  onPublish,
  onUnpublish,
}: StatusPanelProps) {
  const copy = STATUS_COPY[profile.status];
  const missing = missingMessages(profile.missingForPublication);
  const canSubmit = missing.length === 0 && !dirty && !busy;
  const awaitingVerification =
    profile.status === "pending_verification" && !profile.accountVerified;

  return (
    <section className="panel" aria-labelledby="status-heading">
      <h2 id="status-heading">Publication</h2>
      <StatusBadge status={profile.status} />
      <p className="muted">{copy.description}</p>

      {profile.status !== "published" && missing.length > 0 && (
        <div>
          <p>To publish, add:</p>
          <ul>
            {missing.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      )}

      {profile.status === "draft" && missing.length === 0 && !profile.accountVerified && (
        <p className="muted">
          Your email isn't verified yet, so your profile will wait in "Pending verification" until
          it is. Email verification is coming soon.
        </p>
      )}

      {dirty && profile.status !== "published" && (
        <p className="muted">Save your changes before publishing.</p>
      )}

      {message && (
        <p
          role={message.kind === "error" ? "alert" : "status"}
          className={message.kind === "error" ? "form-error" : "form-success"}
        >
          {message.text}
        </p>
      )}

      <div className="actions">
        {profile.status === "draft" && (
          <button type="button" className="button" onClick={onPublish} disabled={!canSubmit}>
            {profile.accountVerified ? "Publish profile" : "Submit for publication"}
          </button>
        )}
        {profile.status === "pending_verification" && !awaitingVerification && (
          <button type="button" className="button" onClick={onPublish} disabled={!canSubmit}>
            Publish now
          </button>
        )}
        {profile.status !== "draft" && (
          <button
            type="button"
            className="button button-secondary"
            onClick={onUnpublish}
            disabled={busy}
          >
            {profile.status === "published" ? "Unpublish" : "Withdraw and edit as draft"}
          </button>
        )}
      </div>

      <p>
        <Link to="/profile/preview">Preview your profile →</Link>
      </p>
      {profile.status === "published" && (
        <p>
          <Link to="/artisans/$profileId" params={{ profileId: profile.id }}>
            View your public page →
          </Link>
        </p>
      )}
    </section>
  );
}
