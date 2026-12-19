import { Link } from 'react-router-dom';

/**
 * Single-line breadcrumb. `items` is [{ label, href? }].
 */
export default function Breadcrumb({ items }) {
  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="breadcrumb-list flex flex-wrap items-center gap-2 text-sm text-bark m-0 p-0 list-none max-w-none">
        {items.map((item, idx) => (
          <span key={idx} className="contents">
            {idx > 0 && <li aria-hidden="true" className="text-wood select-none mb-0">/</li>}
            <li className="inline-flex items-center min-w-0 mb-0">
              {item.href ? (
                <Link
                  to={item.href}
                  className="inline-block max-w-[140px] sm:max-w-xs truncate text-bark no-underline hover:text-ink hover:underline underline-offset-4 transition-colors duration-150 ease-out rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-dusty focus-visible:ring-offset-2"
                >
                  {item.label}
                </Link>
              ) : (
                <span aria-current="page" className="inline-block max-w-[180px] sm:max-w-sm truncate font-semibold text-ink">
                  {item.label}
                </span>
              )}
            </li>
          </span>
        ))}
      </ol>
    </nav>
  );
}
