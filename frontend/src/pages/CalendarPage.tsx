import { useMemo, useState } from 'react';
import { main } from '../../wailsjs/go/models';
import { MarkWatered } from '../../wailsjs/go/main/App';
import { usePlants } from '../state/PlantsContext';
import { useToast } from '../components/Toast';
import { formatLong, monthGrid, monthLabel, todayISO } from '../lib/dates';
import { calendarData, displayName, isDueOn } from '../lib/watering';
import type { DayEntry } from '../lib/watering';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MAX_CHIPS = 3;

export default function CalendarPage() {
  const { plants, applyPlant } = usePlants();
  const { toast } = useToast();
  const today = todayISO();
  const now = new Date();
  const [view, setView] = useState({ year: now.getFullYear(), month: now.getMonth() });
  const [expandedDay, setExpandedDay] = useState<string | null>(null);

  const cells = useMemo(() => monthGrid(view.year, view.month), [view]);
  const data = useMemo(
    () => calendarData(plants, cells[0].iso, cells[cells.length - 1].iso, today),
    [plants, cells, today],
  );

  const dueToday = plants.filter((p) => isDueOn(p, today));

  const shift = (delta: number) => {
    setExpandedDay(null);
    setView(({ year, month }) => {
      const d = new Date(year, month + delta, 1);
      return { year: d.getFullYear(), month: d.getMonth() };
    });
  };

  const goToday = () => {
    setExpandedDay(null);
    const d = new Date();
    setView({ year: d.getFullYear(), month: d.getMonth() });
  };

  const water = async (plant: main.Plant) => {
    try {
      const updated = await MarkWatered(plant.id, '');
      applyPlant(updated);
      toast(`${displayName(updated)} watered 🌿`);
    } catch (err) {
      toast(String(err), 'error');
    }
  };

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Watering calendar</h1>
          <p className="page-sub">
            {dueToday.length === 0
              ? 'Everything is watered — nothing due today.'
              : `${dueToday.length} ${dueToday.length === 1 ? 'plant needs' : 'plants need'} water today`}
          </p>
        </div>
        <div className="cal-controls">
          <button className="btn" onClick={() => shift(-1)} aria-label="Previous month">
            ←
          </button>
          <button className="btn" onClick={goToday}>
            Today
          </button>
          <button className="btn" onClick={() => shift(1)} aria-label="Next month">
            →
          </button>
        </div>
      </header>

      {dueToday.length > 0 && (
        <div className="due-strip">
          {dueToday.map((p) => (
            <span key={p.id} className="due-strip-item">
              {displayName(p)}
              <button className="btn btn-water" onClick={() => water(p)}>
                Water
              </button>
            </span>
          ))}
        </div>
      )}

      <h2 className="cal-month">{monthLabel(view.year, view.month)}</h2>
      <div className="cal-weekdays">
        {WEEKDAYS.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="cal-grid">
        {cells.map((cell) => {
          const entries = data.get(cell.iso) ?? [];
          const isToday = cell.iso === today;
          const overflow = entries.length - MAX_CHIPS;
          return (
            <div
              key={cell.iso}
              className={[
                'cal-cell',
                cell.inMonth ? '' : 'cal-out',
                isToday ? 'cal-today' : '',
              ].join(' ')}
            >
              <span className="cal-day">{cell.day}</span>
              <div className="cal-chips">
                {entries.slice(0, MAX_CHIPS).map((entry, i) => (
                  <Chip key={i} entry={entry} />
                ))}
                {overflow > 0 && (
                  <button className="cal-more" onClick={() => setExpandedDay(cell.iso)}>
                    +{overflow} more
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="cal-legend">
        <span>
          <i className="dot dot-overdue" /> Overdue
        </span>
        <span>
          <i className="dot dot-due" /> Due today
        </span>
        <span>
          <i className="dot dot-projected" /> Upcoming
        </span>
        <span>
          <i className="dot dot-watered" /> Watered
        </span>
      </div>

      {expandedDay && (
        <div className="modal-overlay" onMouseDown={(e) => e.target === e.currentTarget && setExpandedDay(null)}>
          <div className="modal">
            <div className="modal-head">
              <h2>{formatLong(expandedDay)}</h2>
              <button className="icon-btn" onClick={() => setExpandedDay(null)} aria-label="Close">
                ✕
              </button>
            </div>
            <ul className="day-list">
              {(data.get(expandedDay) ?? []).map((entry, i) => (
                <li key={i}>
                  <Chip entry={entry} />
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

function Chip({ entry }: { entry: DayEntry }) {
  const labels: Record<DayEntry['kind'], string> = {
    watered: 'watered',
    due: 'due today',
    overdue: 'overdue',
    projected: 'upcoming',
  };
  return (
    <span className={`cal-chip chip-${entry.kind}`} title={`${displayName(entry.plant)} — ${labels[entry.kind]}`}>
      {entry.kind === 'watered' ? '💧 ' : ''}
      {displayName(entry.plant)}
    </span>
  );
}
