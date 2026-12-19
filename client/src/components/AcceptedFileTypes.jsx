import { useConfig } from '../context/ConfigContext';

function GroupIcon({ iconKey }) {
  const common = { width: 24, height: 24, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' };
  switch (iconKey) {
    case 'pdf':
      return (
        <svg {...common}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="16" y1="13" x2="8" y2="13" />
          <line x1="16" y1="17" x2="8" y2="17" />
        </svg>
      );
    case 'doc':
      return (
        <svg {...common}>
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
          <polyline points="14 2 14 8 20 8" />
          <line x1="9" y1="15" x2="15" y2="15" />
        </svg>
      );
    case 'ppt':
      return (
        <svg {...common}>
          <rect x="2" y="3" width="20" height="14" rx="2" ry="2" />
          <line x1="8" y1="21" x2="16" y2="21" />
          <line x1="12" y1="17" x2="12" y2="21" />
        </svg>
      );
    case 'jpg':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
          <circle cx="8.5" cy="8.5" r="1.5" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
      );
    case 'png':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
          <polyline points="10 9 9 9 8 9" />
          <polyline points="21 15 16 10 5 21" />
        </svg>
      );
    default:
      return (
        <svg {...common}>
          <polygon points="23 7 16 12 23 17 23 7" />
          <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
        </svg>
      );
  }
}

/**
 * Accepted file types grid (teacher/admin upload page only).
 */
export default function AcceptedFileTypes() {
  const { acceptedFileTypeGroups, maxFileSizeMb } = useConfig();
  const groups = Array.isArray(acceptedFileTypeGroups) ? acceptedFileTypeGroups : [];
  const maxMb = maxFileSizeMb || 500;

  if (groups.length === 0) return null;

  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
      {groups.map((group, idx) => (
        <div key={group.key} className="card-lift p-5 flex flex-col items-center text-center reveal" style={{ '--i': idx }}>
          <div className={`ft-tile ${group.tileClass} mb-3`} aria-hidden="true">
            <GroupIcon iconKey={group.key} />
          </div>
          <div className="font-bold text-ink text-sm">{group.label}</div>
          <div className="text-xs text-bark mt-1">Up to {maxMb} MB</div>
          <div className="text-xs text-bark/80">{group.subtitle}</div>
        </div>
      ))}
    </div>
  );
}
