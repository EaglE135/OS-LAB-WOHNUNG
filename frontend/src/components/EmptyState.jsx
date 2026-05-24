export function EmptyState({
  title = "Sin resultados",
  description = "No hay ofertas que mostrar.",
  action = null,
}) {
  return (
    <section className="empty-state">
      <div className="empty-card">
        <h3>{title}</h3>
        <p>{description}</p>
        {action}
      </div>
    </section>
  );
}
