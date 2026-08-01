import { main } from '../../wailsjs/go/models';
import { daysUntilDue, dueText, thirstFraction } from '../lib/watering';

interface DueBadgeProps {
  plant: main.Plant;
  today: string;
}

/**
 * The app's signature indicator: a droplet that fills as the next watering
 * approaches, with a plain-language label.
 */
export default function DueBadge({ plant, today }: DueBadgeProps) {
  const days = daysUntilDue(plant, today);
  const fill = thirstFraction(plant, today);
  const tone = days < 0 ? 'overdue' : days === 0 ? 'due' : 'ok';
  // The droplet path spans y=1.5..14.5; reveal water from the bottom up.
  const waterTop = 15 - 13.5 * fill;

  return (
    <span className={`due-badge due-${tone}`} title={`Waters every ${plant.wateringIntervalDays} days`}>
      <svg width="14" height="16" viewBox="0 0 12 16" aria-hidden="true">
        <defs>
          <clipPath id={`drop-${plant.id}`}>
            <rect x="0" y={waterTop} width="12" height="16" />
          </clipPath>
        </defs>
        <path
          d="M6 1.5C4 4.8 1.5 8 1.5 10.7a4.5 4.5 0 009 0C10.5 8 8 4.8 6 1.5z"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.3"
        />
        <path
          d="M6 1.5C4 4.8 1.5 8 1.5 10.7a4.5 4.5 0 009 0C10.5 8 8 4.8 6 1.5z"
          fill="currentColor"
          clipPath={`url(#drop-${plant.id})`}
        />
      </svg>
      {dueText(plant, today)}
    </span>
  );
}
