import { useEffect, useState } from 'react';
import { main } from '../../wailsjs/go/models';
import {
  AddPhoto,
  DeletePhoto,
  DeletePlant,
  MarkWatered,
  UnmarkWatered,
  UpdatePlant,
} from '../../wailsjs/go/main/App';
import { usePlants } from '../state/PlantsContext';
import { useToast } from '../components/Toast';
import ConfirmDialog from '../components/ConfirmDialog';
import DueBadge from '../components/DueBadge';
import Leaf from '../components/Leaf';
import { formatLong, formatTimestamp, todayISO } from '../lib/dates';
import { displayName } from '../lib/watering';
import { photoUrl, plantImageSrc } from '../lib/photos';

interface PlantDetailPanelProps {
  plant: main.Plant;
  onClose: () => void;
}

export default function PlantDetailPanel({ plant, onClose }: PlantDetailPanelProps) {
  const { applyPlant, removePlantLocal } = usePlants();
  const { toast } = useToast();
  const [nickname, setNickname] = useState(plant.nickname);
  const [interval, setInterval] = useState(String(plant.wateringIntervalDays));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [confirmPhoto, setConfirmPhoto] = useState<main.PhotoEntry | null>(null);
  const [busy, setBusy] = useState(false);
  const today = todayISO();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const dirty = nickname !== plant.nickname || Number(interval) !== plant.wateringIntervalDays;

  const saveEdits = async () => {
    const days = Math.max(1, Math.round(Number(interval)) || plant.wateringIntervalDays);
    try {
      const updated = await UpdatePlant(plant.id, nickname, days);
      applyPlant(updated);
      setInterval(String(updated.wateringIntervalDays));
      toast('Saved');
    } catch (err) {
      toast(String(err), 'error');
    }
  };

  const water = async () => {
    try {
      const updated = await MarkWatered(plant.id, '');
      applyPlant(updated);
      toast(`${displayName(updated)} watered 🌿`);
    } catch (err) {
      toast(String(err), 'error');
    }
  };

  const unwater = async (date: string) => {
    try {
      const updated = await UnmarkWatered(plant.id, date);
      applyPlant(updated);
    } catch (err) {
      toast(String(err), 'error');
    }
  };

  const addPhoto = async () => {
    if (busy) return;
    setBusy(true);
    try {
      const updated = await AddPhoto(plant.id);
      applyPlant(updated);
    } catch (err) {
      toast(String(err), 'error');
    } finally {
      setBusy(false);
    }
  };

  const deletePhoto = async (photo: main.PhotoEntry) => {
    try {
      const updated = await DeletePhoto(plant.id, photo.id);
      applyPlant(updated);
      setConfirmPhoto(null);
    } catch (err) {
      toast(String(err), 'error');
    }
  };

  const deletePlant = async () => {
    try {
      await DeletePlant(plant.id);
      removePlantLocal(plant.id);
      toast(`Deleted ${displayName(plant)}`);
      onClose();
    } catch (err) {
      toast(String(err), 'error');
    }
  };

  const heroSrc = plantImageSrc(plant);
  const events = [...(plant.wateringEvents ?? [])].reverse();

  return (
    <div className="panel-overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <aside className="detail-panel">
        <div className="detail-hero">
          {heroSrc ? <img src={heroSrc} alt={displayName(plant)} /> : <Leaf size={64} />}
          <button className="icon-btn panel-close" onClick={onClose} aria-label="Close">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </button>
        </div>

        <div className="detail-body">
          <header className="detail-title">
            <div>
              <h2>{displayName(plant)}</h2>
              {plant.scientificName && <p className="sci-name">{plant.scientificName}</p>}
            </div>
            <DueBadge plant={plant} today={today} />
          </header>

          <button className="btn btn-primary btn-block" onClick={water}>
            Mark watered today
          </button>

          <section className="detail-section">
            <h3>Details</h3>
            <label className="field">
              <span className="field-label">Nickname</span>
              <input className="input" value={nickname} onChange={(e) => setNickname(e.target.value)} />
            </label>
            <label className="field">
              <span className="field-label">Water every (days)</span>
              <input
                className="input input-narrow"
                type="number"
                min={1}
                value={interval}
                onChange={(e) => setInterval(e.target.value)}
              />
            </label>
            {dirty && (
              <button className="btn" onClick={saveEdits}>
                Save changes
              </button>
            )}
          </section>

          {(plant.careLevel || (plant.sunlight ?? []).length > 0 || plant.description) && (
            <section className="detail-section">
              <h3>Care</h3>
              <div className="chip-row">
                {plant.careLevel && <span className="chip">Care: {plant.careLevel}</span>}
                {(plant.sunlight ?? []).map((s) => (
                  <span key={s} className="chip">
                    ☀ {s}
                  </span>
                ))}
              </div>
              {plant.description && <p className="care-text">{plant.description}</p>}
            </section>
          )}

          <section className="detail-section">
            <div className="section-head">
              <h3>Photos</h3>
              <button className="btn" onClick={addPhoto} disabled={busy}>
                {busy ? 'Adding…' : 'Add photo'}
              </button>
            </div>
            {(plant.photos ?? []).length === 0 ? (
              <p className="muted">No photos yet — add one to track how it grows.</p>
            ) : (
              <div className="photo-grid">
                {[...plant.photos].reverse().map((photo) => (
                  <figure key={photo.id} className="photo-tile">
                    <img src={photoUrl(photo.fileName)} alt="" loading="lazy" />
                    <figcaption>
                      {formatTimestamp(photo.addedAt)}
                      <button className="link-btn" onClick={() => setConfirmPhoto(photo)}>
                        Remove
                      </button>
                    </figcaption>
                  </figure>
                ))}
              </div>
            )}
          </section>

          {events.length > 0 && (
            <section className="detail-section">
              <h3>Watering history</h3>
              <ul className="history-list">
                {events.slice(0, 8).map((ev) => (
                  <li key={ev.date}>
                    <span className="history-drop">💧</span> {formatLong(ev.date)}
                    <button className="link-btn" onClick={() => unwater(ev.date)}>
                      Undo
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="detail-section danger-zone">
            <button className="btn btn-danger-quiet" onClick={() => setConfirmDelete(true)}>
              Delete this plant
            </button>
          </section>
        </div>
      </aside>

      {confirmDelete && (
        <ConfirmDialog
          title="Delete plant"
          message={`Delete ${displayName(plant)}? Its photos and watering history will be removed permanently.`}
          confirmLabel="Delete plant"
          onConfirm={deletePlant}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
      {confirmPhoto && (
        <ConfirmDialog
          title="Remove photo"
          message="Remove this photo permanently?"
          confirmLabel="Remove photo"
          onConfirm={() => deletePhoto(confirmPhoto)}
          onCancel={() => setConfirmPhoto(null)}
        />
      )}
    </div>
  );
}
