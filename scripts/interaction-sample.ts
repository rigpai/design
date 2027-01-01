// Exercise the same markup under each bundle, without a document editor or persistence.
export const interactions = `
import React, { useState } from 'react';
import { Button, Dialog, Select, Toast, Tooltip } from './index.js';

const passages = [
  ['At dawn the ', 'river', ' stood two steps below the landing.'],
  ['By midday the ', 'river', ' had covered the lowest step.'],
];

export function Page() {
  const [layer, setLayer] = useState('rigpai');
  const [theme, setTheme] = useState('System');
  const [selected, select] = useState(0);
  const [bold, setBold] = useState([true, false]);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [matched, setMatched] = useState(true);
  const changeLayer = e => {
    const value = e.target.value;
    setLayer(value);
    document.querySelector('link[rel="stylesheet"]').href = '../' + value + '/design/tokens.css';
  };
  const changeTheme = e => {
    const value = e.target.value;
    setTheme(value);
    if (value === 'System') document.documentElement.removeAttribute('data-theme');
    else document.documentElement.dataset.theme = value.toLowerCase();
  };
  return <main className="ds-page ds-stack ds-sections" style={{ maxWidth: '46rem' }}>
    <header className="ds-masthead" style={{ marginBottom: 0 }}>
      <strong>Interaction study</strong>
      <div className="ds-row">
        <Select size="sm" aria-label="Design" value={layer} onChange={changeLayer}
          options={[{ value: 'rigpai', label: 'RigpAI' }, 'yidam', 'tonpa', 'tsom']} />
        <Select size="sm" aria-label="Theme" value={theme} onChange={changeTheme}
          options={['System', 'Light', 'Dark']} />
      </div>
    </header>
    <div className="ds-stack">
      <nav aria-label="Notebook" className="ds-row">
        <a href="#notes" aria-current="page" className="ds-current" style={{ color: 'inherit' }}>Field notes</a>
        <span aria-hidden="true">/</span> North bank
      </nav>
      <h1 id="notes" className="ds-title">The morning crossing</h1>
      <p className="ds-description">Select a passage, toggle bold or highlight the matches for “river”.</p>
    </div>
    <section className="ds-stack" aria-label="Passages">
      <div className="ds-row">
        <Tooltip position="right" content="Bold the selected passage">
          <Button size="sm" variant="ghost" aria-pressed={bold[selected]}
            onClick={() => setBold(bold.map((v, i) => i === selected ? !v : v))}>Bold</Button>
        </Tooltip>
        <Button size="sm" variant="ghost" aria-pressed={matched} onClick={() => setMatched(!matched)}>Show matches</Button>
      </div>
      {passages.map(([before, word, after], i) => (
        <label key={i} className={selected === i ? 'ds-selected' : undefined}
          style={{ display: 'flex', alignItems: 'baseline', gap: 'var(--space-3)', padding: 'var(--space-inset-md)',
            borderInlineStart: selected === i ? undefined : 'var(--border-thick) solid transparent', cursor: 'pointer' }}>
          <input type="radio" name="passage" style={{ accentColor: 'var(--text-accent)' }} checked={selected === i} onChange={() => select(i)} />
          <span className="ds-prose" style={{ fontSize: 'var(--text-lg)', fontWeight: bold[i] ? 'var(--weight-semibold)' : 'var(--weight-regular)' }}>
            {before}{matched ? <mark className="ds-match">{word}</mark> : word}{after}
          </span>
        </label>
      ))}
    </section>
    <div className="ds-row ds-actions">
      <Button variant="ghost" onClick={() => setFailed(true)}>Simulate an error</Button>
      <Button onClick={() => setOpen(true)}>Review passage</Button>
    </div>
    {failed && <Toast type="error" message="Could not save" detail="This preview keeps changes in memory." onDismiss={() => setFailed(false)} />}
    <Dialog open={open} title="Selected passage" initialFocusId="return" onClose={() => setOpen(false)}
      footer={<Button id="return" onClick={() => setOpen(false)}>Keep writing</Button>}>
      <div className="ds-prose"><blockquote>{passages[selected].join('')}</blockquote></div>
    </Dialog>
  </main>;
}`;
