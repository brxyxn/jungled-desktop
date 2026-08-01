import type { SunlightCategory } from '../lib/sunlight';

export default function SunlightIcon({
  category,
  size = 14,
}: {
  category: SunlightCategory;
  size?: number;
}) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 16 16',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.5,
    strokeLinecap: 'round' as const,
    'aria-hidden': true,
  };

  switch (category) {
    case 'full-sun':
      return (
        <svg {...common}>
          <circle cx="8" cy="8" r="3" />
          <line x1="8" y1="1" x2="8" y2="2.5" />
          <line x1="8" y1="13.5" x2="8" y2="15" />
          <line x1="1" y1="8" x2="2.5" y2="8" />
          <line x1="13.5" y1="8" x2="15" y2="8" />
          <line x1="3.05" y1="3.05" x2="4.11" y2="4.11" />
          <line x1="11.89" y1="11.89" x2="12.95" y2="12.95" />
          <line x1="3.05" y1="12.95" x2="4.11" y2="11.89" />
          <line x1="11.89" y1="4.11" x2="12.95" y2="3.05" />
        </svg>
      );
    case 'partial-sun':
      return (
        <svg {...common}>
          <path d="M2 11.5h12" />
          <path d="M4.5 11.5a3.5 3.5 0 0 1 7 0" />
          <line x1="8" y1="3" x2="8" y2="4.5" />
          <line x1="3.4" y1="5.4" x2="4.46" y2="6.46" />
          <line x1="12.6" y1="5.4" x2="11.54" y2="6.46" />
        </svg>
      );
    case 'bright-indirect':
      return (
        <svg {...common}>
          <circle cx="5.5" cy="5.5" r="2" />
          <line x1="5.5" y1="1.5" x2="5.5" y2="2.5" />
          <line x1="1.5" y1="5.5" x2="2.5" y2="5.5" />
          <line x1="2.4" y1="2.4" x2="3.1" y2="3.1" />
          <path d="M6 12.5h6a2 2 0 0 0 0-4 3 3 0 0 0-5.8-.7A2.35 2.35 0 0 0 6 12.5Z" />
        </svg>
      );
    case 'low-light':
      return (
        <svg {...common}>
          <path d="M9.8 2.6a5.5 5.5 0 1 0 3.6 8.5A6 6 0 0 1 9.8 2.6Z" />
        </svg>
      );
  }
}
