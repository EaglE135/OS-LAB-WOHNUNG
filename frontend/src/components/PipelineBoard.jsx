import { APP_CONFIG } from "../config/appConfig.js";

const PIPELINE_COLUMNS = APP_CONFIG.pipelineColumns;

export function PipelineBoard({ listings = [] }) {
  return (
    <section className="pipeline-board" aria-label="Pipeline">
      {PIPELINE_COLUMNS.map((column) => {
        const items = listings.filter(
          (l) => (l.action_status || "NEW") === column
        );
        return (
          <div key={column} className="pipeline-column">
            <div className="pipeline-header">
              <h4>{column}</h4>
              <span className="count">{items.length}</span>
            </div>
            <div className="pipeline-items">
              {items.map((listing) => (
                <div key={listing.id} className="pipeline-item">
                  <strong>{listing.title}</strong>
                  <small>€ {listing.warm_rent ?? "—"} · {listing.score || 0} pts</small>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}
