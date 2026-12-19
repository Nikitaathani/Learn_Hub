import { Link } from 'react-router-dom';

const INLINE_VIEWABLE = ['pdf', 'jpg', 'jpeg', 'png'];

function DownloadButton() {
  return (
    <>
      <span>Download</span>
      <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 transition-transform duration-200 ease-out motion-safe:group-hover/dl:translate-y-0.5">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
    </>
  );
}

/**
 * Material card used by Browse and Search. `variant` selects the exact markup
 * of the corresponding EJS view ("browse" or "search").
 */
export default function MaterialCard({ material, variant = 'browse' }) {
  const ext = (material.file_extension || '').toLowerCase();
  const cleanDesc = (material.description || '').trim();
  const showDesc = cleanDesc && cleanDesc !== 'Published directly by admin.';
  const canView = INLINE_VIEWABLE.includes(ext);

  const viewBtn = canView ? (
    <a
      href={`/api/materials/${material.id}/view`}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center justify-center rounded-lg min-h-[40px] px-3.5 text-sm font-medium border border-wood/50 bg-white text-ink no-underline hover:bg-sand hover:text-ink hover:border-dusty hover:no-underline active:scale-[0.98] transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dusty focus-visible:ring-offset-2"
    >
      View
    </a>
  ) : null;

  const downloadBtn = (
    <a
      href={`/api/materials/${material.id}/download`}
      className="group/dl inline-flex items-center justify-center gap-1.5 rounded-lg min-h-[40px] px-3.5 text-sm font-medium bg-dusty text-white no-underline hover:bg-dusty-dark hover:text-white hover:no-underline active:scale-[0.98] transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dusty focus-visible:ring-offset-2"
    >
      <DownloadButton />
    </a>
  );

  const footer = (
    <div className="mt-auto pt-3 border-t border-wood/25 flex items-center justify-between gap-3 flex-wrap">
      <span className="text-xs text-bark truncate max-w-[140px]">
        By {material.uploader_name || 'Faculty'}
      </span>
      <div className="flex items-center gap-2 ml-auto">
        {viewBtn}
        {downloadBtn}
      </div>
    </div>
  );

  if (variant === 'search') {
    return (
      <div className="material-card card-lift p-4">
        <div>
          <div className="material-header mb-3">
            <span className="chip">{ext.toUpperCase() || 'FILE'}</span>
            <span className="chip">Semester {material.semester}</span>
          </div>

          <h3 className="material-title card-title font-bold text-lg mb-2">
            <Link to={`/materials/${material.id}`}>{material.title}</Link>
          </h3>

          <div className="material-meta-row text-xs text-bark mb-3">
            <span><strong>Subject:</strong> {material.subject_name || material.subject_code}</span>
            <span>&bull;</span>
            <span><strong>Topic:</strong> {material.topic}</span>
          </div>

          {showDesc && (
            <p className="text-sm text-bark leading-relaxed line-clamp-2 mb-4 m-0">{cleanDesc}</p>
          )}
        </div>
        {footer}
      </div>
    );
  }

  return (
    <article className="group flex flex-col h-full p-5 bg-white rounded-card border border-wood/40 shadow-card transition-all duration-200 ease-out motion-safe:hover:-translate-y-0.5 hover:shadow-lift hover:border-dusty">
      <div className="flex items-center justify-between gap-2 mb-3">
        <span className="inline-block rounded-md bg-paper border border-wood/30 px-2.5 py-0.5 text-xs font-semibold text-bark uppercase tracking-wide">
          {ext.toUpperCase() || 'FILE'}
        </span>
        <span className="inline-block rounded-md bg-paper border border-wood/30 px-2.5 py-0.5 text-xs font-medium text-bark">
          Semester {material.semester}
        </span>
      </div>

      <h3 className="text-base font-semibold leading-snug text-ink mb-2 line-clamp-2">
        <Link
          to={`/materials/${material.id}`}
          className="text-ink no-underline group-hover:text-dusty hover:underline underline-offset-4 transition-colors duration-200 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dusty focus-visible:ring-offset-2"
        >
          {material.title}
        </Link>
      </h3>

      <div className="text-xs text-bark space-y-1 mb-3">
        <div className="truncate">
          <span className="font-semibold text-ink/80">Subject:</span>{' '}
          <span>{material.subject_name || material.subject_code}</span>
        </div>
        <div className="truncate">
          <span className="font-semibold text-ink/80">Topic:</span>{' '}
          <span>{material.topic}</span>
        </div>
      </div>

      {showDesc && (
        <p className="text-sm text-bark leading-relaxed line-clamp-2 mb-4 m-0">{cleanDesc}</p>
      )}

      {footer}
    </article>
  );
}
