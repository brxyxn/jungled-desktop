import { main } from '../../wailsjs/go/models';
import { addDays, diffDays } from './dates';

type Plant = main.Plant;

/** Latest watering date, or null if never watered. Events are kept sorted. */
export function lastWatered(p: Plant): string | null {
  const events = p.wateringEvents;
  if (!events || events.length === 0) return null;
  return events[events.length - 1].date;
}

/** Next due date. A never-watered plant is due today. */
export function nextDue(p: Plant, today: string): string {
  const last = lastWatered(p);
  if (!last) return today;
  return addDays(last, p.wateringIntervalDays);
}

/** Days until due: 0 = today, negative = overdue. */
export function daysUntilDue(p: Plant, today: string): number {
  return diffDays(today, nextDue(p, today));
}

export function isOverdue(p: Plant, today: string): boolean {
  return daysUntilDue(p, today) < 0;
}

export function isDueOn(p: Plant, today: string): boolean {
  return daysUntilDue(p, today) <= 0;
}

export type DayEntryKind = 'watered' | 'due' | 'overdue' | 'projected';

export interface DayEntry {
  plant: Plant;
  kind: DayEntryKind;
}

/**
 * Data for a month view. Past cells show real watering history; today's cell
 * surfaces everything due or overdue; future cells show the projected
 * schedule (nextDue, then +interval repeatedly).
 */
export function calendarData(
  plants: Plant[],
  rangeStart: string,
  rangeEnd: string,
  today: string,
): Map<string, DayEntry[]> {
  const map = new Map<string, DayEntry[]>();
  const push = (iso: string, entry: DayEntry) => {
    if (iso < rangeStart || iso > rangeEnd) return;
    const list = map.get(iso);
    if (list) list.push(entry);
    else map.set(iso, [entry]);
  };

  for (const plant of plants) {
    for (const ev of plant.wateringEvents ?? []) {
      if (ev.date <= today) push(ev.date, { plant, kind: 'watered' });
    }
    const due = nextDue(plant, today);
    // Overdue plants are clamped to today so they always surface.
    let cursor = due < today ? today : due;
    while (cursor <= rangeEnd) {
      if (cursor === today) {
        push(cursor, { plant, kind: due < today ? 'overdue' : 'due' });
      } else if (cursor > today) {
        push(cursor, { plant, kind: 'projected' });
      }
      cursor = addDays(cursor, Math.max(1, plant.wateringIntervalDays));
    }
  }

  for (const list of map.values()) {
    list.sort((a, b) => {
      const order: Record<DayEntryKind, number> = { overdue: 0, due: 1, projected: 2, watered: 3 };
      return order[a.kind] - order[b.kind] || displayName(a.plant).localeCompare(displayName(b.plant));
    });
  }
  return map;
}

export function displayName(p: Plant): string {
  return p.nickname || p.commonName || p.scientificName || 'Unnamed plant';
}

/** Human text for the due badge. */
export function dueText(p: Plant, today: string): string {
  const days = daysUntilDue(p, today);
  if (days < -1) return `${-days} days overdue`;
  if (days === -1) return '1 day overdue';
  if (days === 0) return 'Water today';
  if (days === 1) return 'Water tomorrow';
  return `Water in ${days} days`;
}

/**
 * How "empty" the plant's water reserve is, 0..1 (1 = due or overdue).
 * Drives the droplet fill indicator.
 */
export function thirstFraction(p: Plant, today: string): number {
  const days = daysUntilDue(p, today);
  if (days <= 0) return 1;
  const interval = Math.max(1, p.wateringIntervalDays);
  return Math.max(0, Math.min(1, (interval - days) / interval));
}
