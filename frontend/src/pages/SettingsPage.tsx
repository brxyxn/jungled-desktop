import { useState } from 'react';
import { main } from '../../wailsjs/go/models';
import { SaveSettings, TestAPIKey } from '../../wailsjs/go/main/App';
import { BrowserOpenURL } from '../../wailsjs/runtime/runtime';
import { usePlants } from '../state/PlantsContext';
import { useToast } from '../components/Toast';

export default function SettingsPage() {
  const { settings, setSettingsLocal } = usePlants();
  const { toast } = useToast();
  const [key, setKey] = useState(settings.perenualApiKey);
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  const test = async () => {
    setTesting(true);
    setTestResult(null);
    try {
      await TestAPIKey(key);
      setTestResult('ok');
    } catch (err) {
      setTestResult(String(err));
    } finally {
      setTesting(false);
    }
  };

  const save = async () => {
    try {
      const saved = await SaveSettings(new main.Settings({ perenualApiKey: key }));
      setSettingsLocal(saved);
      setKey(saved.perenualApiKey);
      toast(saved.perenualApiKey ? 'API key saved' : 'API key removed — using the built-in catalog');
    } catch (err) {
      toast(String(err), 'error');
    }
  };

  return (
    <div className="page page-narrow">
      <header className="page-head">
        <div>
          <h1>Settings</h1>
        </div>
      </header>

      <section className="settings-card">
        <h3>Plant database</h3>
        <p className="settings-text">
          Jungled searches the free{' '}
          <button className="link-btn link-inline" onClick={() => BrowserOpenURL('https://perenual.com/docs/api')}>
            Perenual plant API
          </button>{' '}
          when a key is set — thousands of species with watering guidance, care tips, and photos. Without a
          key, the app uses its built-in catalog of common houseplants and everything still works.
        </p>
        <label className="field">
          <span className="field-label">Perenual API key</span>
          <input
            className="input"
            value={key}
            onChange={(e) => {
              setKey(e.target.value);
              setTestResult(null);
            }}
            placeholder="sk-…"
            spellCheck={false}
          />
        </label>
        <div className="settings-actions">
          <button className="btn" onClick={test} disabled={testing || !key.trim()}>
            {testing ? 'Testing…' : 'Test key'}
          </button>
          <button className="btn btn-primary" onClick={save} disabled={key.trim() === settings.perenualApiKey}>
            Save
          </button>
        </div>
        {testResult === 'ok' && <div className="banner banner-ok">The key works — you're connected.</div>}
        {testResult && testResult !== 'ok' && <div className="banner banner-warn">{testResult}</div>}
        <p className="settings-text muted">
          Get a free key at{' '}
          <button className="link-btn link-inline" onClick={() => BrowserOpenURL('https://perenual.com')}>
            perenual.com
          </button>{' '}
          (100 requests per day). Plant details are saved locally when you add a plant, so day-to-day use
          doesn't consume requests.
        </p>
      </section>

      <section className="settings-card">
        <h3>Your data</h3>
        <p className="settings-text muted">
          Plants, photos, and watering history are stored locally on this computer and never leave it.
        </p>
      </section>
    </div>
  );
}
