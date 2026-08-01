import { useEffect, useRef, useState } from 'react';
import { main } from '../../wailsjs/go/models';
import { AddPlant, SearchSpecies } from '../../wailsjs/go/main/App';
import Modal from '../components/Modal';
import Leaf from '../components/Leaf';
import { usePlants } from '../state/PlantsContext';
import { useToast } from '../components/Toast';

interface AddPlantModalProps {
  onClose: () => void;
}

export default function AddPlantModal({ onClose }: AddPlantModalProps) {
  const { settings, addPlantLocal } = usePlants();
  const { toast } = useToast();
  const [query, setQuery] = useState('');
  const [result, setResult] = useState<main.SearchResult | null>(null);
  const [searching, setSearching] = useState(false);
  const [selected, setSelected] = useState<main.SpeciesSummary | null>(null);
  const [nickname, setNickname] = useState('');
  const [adding, setAdding] = useState(false);
  const requestSeq = useRef(0);

  const onQueryChange = (value: string) => {
    setQuery(value);
    if (value.trim().length < 2) {
      setResult(null);
      setSearching(false);
    } else {
      setSearching(true);
    }
  };

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;
    const seq = ++requestSeq.current;
    const timer = window.setTimeout(async () => {
      try {
        const r = await SearchSpecies(trimmed);
        if (seq === requestSeq.current) setResult(r);
      } catch (err) {
        if (seq === requestSeq.current) {
          setResult(null);
          toast(String(err), 'error');
        }
      } finally {
        if (seq === requestSeq.current) setSearching(false);
      }
    }, 350);
    return () => window.clearTimeout(timer);
  }, [query, toast]);

  const add = async () => {
    if (!selected || adding) return;
    setAdding(true);
    try {
      const plant = await AddPlant(selected, nickname);
      addPlantLocal(plant);
      toast(`Added ${plant.nickname || plant.commonName || 'plant'} to your plants`);
      onClose();
    } catch (err) {
      toast(String(err), 'error');
      setAdding(false);
    }
  };

  const offlineNoKey = !settings.perenualApiKey && result?.source === 'offline';

  return (
    <Modal title="Add a plant" onClose={onClose} wide>
      {!selected ? (
        <>
          <input
            className="input search-input"
            placeholder="Search by name — try “monstera”…"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            autoFocus
          />
          {result?.warning && <div className="banner banner-warn">{result.warning}</div>}
          {offlineNoKey && (
            <div className="banner banner-info">
              Searching the built-in catalog. Add a free Perenual API key in Settings to search the full
              species database.
            </div>
          )}
          <div className="search-results">
            {searching && <div className="muted search-status">Searching…</div>}
            {!searching && result && result.results.length === 0 && (
              <div className="muted search-status">No plants found for “{query.trim()}”.</div>
            )}
            {!searching &&
              result?.results.map((sp) => (
                <button
                  key={sp.source === 'perenual' ? `p-${sp.speciesId}` : `o-${sp.speciesSlug}`}
                  className="search-row"
                  onClick={() => setSelected(sp)}
                >
                  <span className="search-thumb">
                    {sp.thumbnailUrl ? <img src={sp.thumbnailUrl} alt="" /> : <Leaf size={22} />}
                  </span>
                  <span className="search-names">
                    <span className="search-common">{sp.commonName || sp.scientificName}</span>
                    {sp.scientificName && sp.commonName && (
                      <span className="search-sci">{sp.scientificName}</span>
                    )}
                  </span>
                </button>
              ))}
          </div>
        </>
      ) : (
        <div className="add-confirm">
          <div className="add-confirm-species">
            <span className="search-thumb">
              {selected.thumbnailUrl ? <img src={selected.thumbnailUrl} alt="" /> : <Leaf size={22} />}
            </span>
            <span className="search-names">
              <span className="search-common">{selected.commonName || selected.scientificName}</span>
              {selected.scientificName && <span className="search-sci">{selected.scientificName}</span>}
            </span>
            <button className="btn btn-quiet" onClick={() => setSelected(null)}>
              Change
            </button>
          </div>
          <label className="field">
            <span className="field-label">Nickname (optional)</span>
            <input
              className="input"
              placeholder="e.g. “Kitchen monstera”"
              value={nickname}
              onChange={(e) => setNickname(e.target.value)}
              autoFocus
              onKeyDown={(e) => e.key === 'Enter' && add()}
            />
          </label>
          <div className="modal-actions">
            <button className="btn" onClick={onClose}>
              Cancel
            </button>
            <button className="btn btn-primary" onClick={add} disabled={adding}>
              {adding ? 'Adding…' : 'Add plant'}
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
