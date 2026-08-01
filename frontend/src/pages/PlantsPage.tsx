import { useState } from 'react';
import { main } from '../../wailsjs/go/models';
import { MarkWatered } from '../../wailsjs/go/main/App';
import { usePlants } from '../state/PlantsContext';
import { useToast } from '../components/Toast';
import { todayISO } from '../lib/dates';
import { displayName, isDueOn } from '../lib/watering';
import { plantImageSrc } from '../lib/photos';
import { sunlightCategory, sunlightLabel } from '../lib/sunlight';
import DueBadge from '../components/DueBadge';
import Leaf from '../components/Leaf';
import SunlightIcon from '../components/SunlightIcon';
import AddPlantModal from './AddPlantModal';
import PlantDetailPanel from './PlantDetailPanel';

export default function PlantsPage() {
  const { plants, loading, applyPlant } = usePlants();
  const { toast } = useToast();
  const [showAdd, setShowAdd] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const today = todayISO();

  const water = async (e: React.MouseEvent, plant: main.Plant) => {
    e.stopPropagation();
    try {
      const updated = await MarkWatered(plant.id, '');
      applyPlant(updated);
      toast(`${displayName(updated)} watered 🌿`);
    } catch (err) {
      toast(String(err), 'error');
    }
  };

  const selected = plants.find((p) => p.id === selectedId) ?? null;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>My plants</h1>
          {plants.length > 0 && (
            <p className="page-sub">
              {plants.length} {plants.length === 1 ? 'plant' : 'plants'} ·{' '}
              {(() => {
                const due = plants.filter((p) => isDueOn(p, today)).length;
                return due === 1 ? '1 needs water' : `${due} need water`;
              })()}
            </p>
          )}
        </div>
        <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
          Add plant
        </button>
      </header>

      {!loading && plants.length === 0 && (
        <div className="empty-state">
          <Leaf size={56} />
          <h2>No plants yet</h2>
          <p>Add your first plant and Jungled will keep track of when it needs water.</p>
          <button className="btn btn-primary" onClick={() => setShowAdd(true)}>
            Add your first plant
          </button>
        </div>
      )}

      <div className="plant-grid">
        {plants.map((plant) => {
          const src = plantImageSrc(plant);
          const due = isDueOn(plant, today);
          const sun = sunlightCategory(plant.sunlight);
          return (
            <article
              key={plant.id}
              className="plant-card"
              onClick={() => setSelectedId(plant.id)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => e.key === 'Enter' && setSelectedId(plant.id)}
            >
              <div className="plant-card-img">
                {src ? <img src={src} alt={displayName(plant)} loading="lazy" /> : <Leaf size={44} />}
                {sun && (
                  <span
                    className="sun-badge"
                    role="img"
                    title={sunlightLabel(sun)}
                    aria-label={sunlightLabel(sun)}
                  >
                    <SunlightIcon category={sun} />
                  </span>
                )}
              </div>
              <div className="plant-card-body">
                <h3>{displayName(plant)}</h3>
                {plant.scientificName && <p className="sci-name">{plant.scientificName}</p>}
                <div className="plant-card-foot">
                  <DueBadge plant={plant} today={today} />
                  {due && (
                    <button className="btn btn-water" onClick={(e) => water(e, plant)}>
                      Water
                    </button>
                  )}
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {showAdd && <AddPlantModal onClose={() => setShowAdd(false)} />}
      {selected && <PlantDetailPanel plant={selected} onClose={() => setSelectedId(null)} />}
    </div>
  );
}
