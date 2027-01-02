// Fictional evidence for the design preview. No files, services or model calls.
import { citation } from './citation-sample.ts';

export const manuscript = (startCiting = false) => `
import React, { useState, useEffect, useRef } from 'react';
import {
  Button, MatchText, SearchField, SearchResults, PassagePicker, EvidencePanel, EvidenceQuote, EvidenceSource, EvidenceFinding,
  EvidenceRefusal, EvidenceAnswer, FactList, StandingMarker,
} from './index.js';

${citation}
const sections = [
  {
    id: 'crossing', title: 'At the crossing',
    text: 'The first sign of the flood was a change in the sound of the river. At the crossing, the ferry crew could hear stones rolling along the bed.',
    sentence: 'By dawn, the lower landing was under water.',
    evidence: { ...firstPassage, kind: 'suggestion' }
  },
  {
    id: 'second-rise', title: 'The second rise',
    text: 'For a week, the river fell. A line of pale silt marked the height of the water on the stone steps.',
    sentence: 'Eight days separated the two peaks.',
    anchors: [
      { id: 'gauge-peaks', node: 'North bank gauge', standing: 'verified',
        quote: 'Local maxima on 12 May and 20 May.', source: 'Gauge register · May, p. 6' },
      peakInterval
    ]
  }
];

function Review({ anchors }) {
  return <EvidencePanel>
    <FactList items={[
      { label: 'Tier', value: 'Inference' },
      { label: 'Field report', value: 'Strong enough' },
      { label: 'Public notice', value: 'Too weak' },
    ]} />
    <EvidenceFinding label="Finding from review" check="peak-times">
      The register gives dates without times.
    </EvidenceFinding>
    <section className="ds-stack ts-evidence-part">
      <h3>Anchored passages</h3>
      {anchors.map(anchor => <div className="ds-stack ts-anchor" key={anchor.id}>
        <div className="ds-row">
          <strong>{anchor.node}</strong>
          <StandingMarker standing={anchor.standing} />
        </div>
        <EvidenceQuote>{anchor.quote}</EvidenceQuote>
        <EvidenceSource>{anchor.source}</EvidenceSource>
      </div>)}
    </section>
    <section className="ds-stack ts-evidence-part" aria-label="Response">
      <EvidenceRefusal label="Refusal" node="North bank gauge">The log cannot establish an exact interval in hours.</EvidenceRefusal>
      <EvidenceAnswer label="The writer’s answer">I counted calendar dates. I’ll make that clear in the next draft.</EvidenceAnswer>
    </section>
  </EvidencePanel>;
}

export const Page = () => {
  const [current, select] = useState(0);
  const [records, update] = useState(sections.map(section => section.evidence));
  const [citing, setCiting] = useState(${startCiting});
  const [added, setAdded] = useState(() => sections.map(() => []));
  const returning = useRef(false);
  const selected = useRef(null);
  useEffect(() => {
    if (returning.current && !citing) {
      selected.current.focus();
      returning.current = false;
    }
  }, [citing]);
  const record = records[current];
  const existing = sections[current].anchors ?? (record?.kind === 'anchor' ? [record] : []);
  const evidence = added[current].some(item => item.id === record?.id) ? null : record;
  if (citing) return <Citation sentence={sections[current].sentence} existing={existing} anchors={added[current]}
    setAnchors={items => setAdded(added.map((list, i) => i === current ? items : list))}
    onBack={() => { returning.current = true; setCiting(false); }} />;

  function decide(next) {
    update(records.map((item, i) => i === current ? next : item));
  }
  return <div className="ds-page">
    <header className="ds-masthead">
      <picture>
        <source media="(prefers-color-scheme: dark)" srcSet="../tsom/design/assets/logo-dark.svg" />
        <img src="../tsom/design/assets/logo.svg" alt="tsom" />
      </picture>
      <span>Manuscript preview</span>
    </header>
    <main className="ts-workspace">
      <article className="ts-manuscript">
        <h1 className="ds-title">The spring flood</h1>
        {sections.map(({id, title, text, sentence}, i) =>
          <section id={id} key={id}>
            <h2 className="ds-heading">{title}</h2>
            <p>{text}</p>
            <p><button ref={current === i ? selected : null} type="button" aria-pressed={current === i} onClick={() => select(i)}><span>{sentence}</span></button></p>
          </section>
        )}
      </article>
      <div className="ds-stack">
        <Button size="sm" variant="ghost" onClick={() => setCiting(true)}>Find a passage</Button>
        {sections[current].anchors
          ? <Review anchors={sections[current].anchors} />
          : (evidence || !added[current].length) && <EvidencePanel evidence={evidence}
              onAccept={item => decide({...item, kind: 'anchor'})} onDismiss={() => decide(null)} />}
        {added[current].length > 0 && <section className="ts-evidence ds-stack">
          <h2 className="ds-heading">New anchors</h2>
          <AddedAnchors anchors={added[current]} />
        </section>}
      </div>
      <nav aria-label="Outline" className="ds-stack ts-outline">
        <h2 className="ds-heading">Outline</h2>
        {sections.map(({id, title}, i) =>
          <a key={id} href={'#' + id} aria-current={current === i ? 'location' : undefined}
            onClick={() => select(i)}>{title}</a>
        )}
      </nav>
    </main>
  </div>;
};
`;
