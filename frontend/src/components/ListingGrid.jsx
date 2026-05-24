import { ListingCard } from "./ListingCard.jsx";
import { EmptyState } from "./EmptyState.jsx";

export function ListingGrid({ listings = [], onUpdateStatus, onUpdateNotes, onHideListing }) {
  if (!listings.length) {
    return (
      <EmptyState
        title="No hay ofertas activas"
        description="Todas las ofertas están rechazadas o no hay datos cargados."
      />
    );
  }

  return (
    <section className="listing-grid">
      {listings.map((listing) => (
        <ListingCard
          key={listing.id}
          listing={listing}
          onUpdateStatus={onUpdateStatus}
          onUpdateNotes={onUpdateNotes}
          onHideListing={onHideListing}
        />
      ))}
    </section>
  );
}
