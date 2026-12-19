/**
 * Simple centered loading indicator with an accessible live region.
 */
export default function LoadingState({ label = 'Loading...' }) {
  return (
    <main style={{ padding: 'var(--space-64) 0' }}>
      <div className="container">
        <div
          className="card-lift bg-white p-8 rounded-card border border-wood/30 text-center max-w-md mx-auto"
          role="status"
          aria-live="polite"
        >
          <p className="text-sm text-bark m-0" style={{ fontWeight: 600 }}>{label}</p>
        </div>
      </div>
    </main>
  );
}
