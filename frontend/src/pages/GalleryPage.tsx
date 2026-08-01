import { useEffect, useMemo, useState } from 'react';
import { usePlants } from '../state/PlantsContext';
import Leaf from '../components/Leaf';
import { formatTimestamp } from '../lib/dates';
import { displayName } from '../lib/watering';
import { photoUrl } from '../lib/photos';

interface GalleryItem {
  photoId: string;
  fileName: string;
  addedAt: string;
  plantName: string;
}

export default function GalleryPage() {
  const { plants } = usePlants();
  const [lightbox, setLightbox] = useState<GalleryItem | null>(null);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightbox]);

  const items = useMemo(() => {
    const all: GalleryItem[] = [];
    for (const plant of plants) {
      for (const photo of plant.photos ?? []) {
        all.push({
          photoId: photo.id,
          fileName: photo.fileName,
          addedAt: photo.addedAt,
          plantName: displayName(plant),
        });
      }
    }
    all.sort((a, b) => (a.addedAt < b.addedAt ? 1 : -1));
    return all;
  }, [plants]);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <h1>Gallery</h1>
          {items.length > 0 && (
            <p className="page-sub">
              {items.length} {items.length === 1 ? 'photo' : 'photos'} across your plants
            </p>
          )}
        </div>
      </header>

      {items.length === 0 ? (
        <div className="empty-state">
          <Leaf size={56} />
          <h2>No photos yet</h2>
          <p>Open a plant and add photos to build a growth timeline you can browse here.</p>
        </div>
      ) : (
        <div className="gallery-grid">
          {items.map((item) => (
            <button key={item.photoId} className="gallery-tile" onClick={() => setLightbox(item)}>
              <img src={photoUrl(item.fileName)} alt={item.plantName} loading="lazy" />
              <span className="gallery-caption">
                <strong>{item.plantName}</strong>
                <span>{formatTimestamp(item.addedAt)}</span>
              </span>
            </button>
          ))}
        </div>
      )}

      {lightbox && (
        <div className="lightbox" onMouseDown={(e) => e.target === e.currentTarget && setLightbox(null)}>
          <figure>
            <img src={photoUrl(lightbox.fileName)} alt={lightbox.plantName} />
            <figcaption>
              <strong>{lightbox.plantName}</strong> · {formatTimestamp(lightbox.addedAt)}
            </figcaption>
          </figure>
          <button className="icon-btn lightbox-close" onClick={() => setLightbox(null)} aria-label="Close">
            ✕
          </button>
        </div>
      )}
    </div>
  );
}
