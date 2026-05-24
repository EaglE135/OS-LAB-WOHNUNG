import { APP_CONFIG } from "../config/appConfig.js";

const STATUS_OPTIONS = APP_CONFIG.statusOptions;

export function ListingCard({ listing, onUpdateStatus, onUpdateNotes, onHideListing }) {
  return (
    <article className="listing-card">
      <div className="listing-top">
        <div style={{ minWidth: 0 }}>
          <span className="portal">{listing.portal}</span>
          <h3>{listing.title}</h3>
        </div>
        <div className="score-badge" title={`Score: ${listing.score || 0}`}>
          {listing.score || 0}
        </div>
      </div>

      <div className="listing-body">
        <p>{listing.address || "Dirección no especificada"}</p>

        <div className="listing-metrics">
          {listing.rooms != null && <span>{listing.rooms} Zi</span>}
          {listing.size_m2 != null && <span>{listing.size_m2} m²</span>}
          {listing.distance_km != null && <span>{listing.distance_km} km</span>}
        </div>

        <div className="listing-price">
          €&nbsp;{listing.warm_rent ?? "—"}
        </div>

        <div className="listing-meta">
          {listing.listing_age_days != null && (
            <span className="tag">{listing.listing_age_days}d</span>
          )}
          {listing.repost_count > 0 && (
            <span className="tag warn">repost {listing.repost_count}×</span>
          )}
          <span className="tag">{listing.action_status || "NEW"}</span>
        </div>

        <div className="listing-controls">
          <select
            className="status-select"
            value={listing.action_status || "NEW"}
            onChange={(e) => onUpdateStatus(listing.id, e.target.value)}
            aria-label="Cambiar estado"
          >
            {STATUS_OPTIONS.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
          <button
            className="secondary-button"
            onClick={() => onHideListing(listing.id)}
            title="Borrar de la lista"
          >
            ✕
          </button>
        </div>

        <textarea
          className="listing-notes"
          placeholder="Notas…"
          value={listing.notes || ""}
          onChange={(e) => onUpdateNotes(listing.id, e.target.value)}
        />

        <div className="listing-actions">
          {listing.url && (
            <a
              href={listing.url}
              target="_blank"
              rel="noreferrer"
              className="primary-button"
              style={{ width: "100%" }}
            >
              Abrir oferta ↗
            </a>
          )}
        </div>
      </div>
    </article>
  );
}
