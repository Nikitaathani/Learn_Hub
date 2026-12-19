/**
 * Standard empty-state container. Mirrors the `.empty-state` markup used in the
 * EJS views. `children` renders the illustration/actions.
 */
export default function EmptyState({ title, children, text }) {
  return (
    <div className="empty-state">
      {children}
      {title && <h3 className="empty-state-title">{title}</h3>}
      {text && <p className="empty-state-text">{text}</p>}
    </div>
  );
}
