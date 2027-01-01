// Fictional evidence for the design preview. No files, services or model calls.
export const manuscript = `
import React, { useState } from 'react';
import {
  EvidencePanel, EvidenceQuote, EvidenceSource, EvidenceFinding,
  EvidenceRefusal, EvidenceAnswer, FactList, StandingMarker,
} from './index.js';

const sections = [
  {
    id: 'crossing', title: 'At the crossing',
    text: 'The first sign of the flood was a change in the sound of the river. At the crossing, the ferry crew could hear stones rolling along the bed.',
    sentence: 'By dawn, the lower landing was under water.',
    evidence: {
      kind: 'suggestion', node: 'North bank gauge',
      quote: 'At first light the water covered the lower landing.',
      source: 'Ferry log, 12 May · page 18',
      passage: '05:40. Lower landing submerged. We moved the boat to the upper steps.'
    }
  },
  {
    id: 'second-rise', title: 'The second rise',
    text: 'For a week, the river fell. A line of pale silt marked the height of the water on the stone steps.',
    sentence: 'Eight days separated the two peaks.',
    anchors: [
      { id: 'gauge-peaks', node: 'North bank gauge', standing: 'verified',
        quote: 'Local maxima on 12 May and 20 May.', source: 'Gauge register · May, p. 6' },
      { id: 'peak-interval', node: 'May observations', standing: 'inference',
        quote: 'The second peak came eight days after the first.', source: 'Field notebook · 21 May' }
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
            <p><button type="button" aria-pressed={current === i} onClick={() => select(i)}><span>{sentence}</span></button></p>
          </section>
        )}
      </article>
      {sections[current].anchors
        ? <Review anchors={sections[current].anchors} />
        : <EvidencePanel evidence={records[current]}
            onAccept={item => decide({...item, kind: 'anchor'})} onDismiss={() => decide(null)} />}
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
