/** Public fields read from the index.json corpus record. */
export interface CorpusRecord {
  id: string;
  title: string;
  description: string;
  address: string | null;
  repository: string;
  notes: number;
  committed_at: string;
  commit: string;
  license: string;
  license_note?: string;
  release: { tag: string } | null;
}

export interface CorpusIndexProps {
  corpora: readonly CorpusRecord[];
}

export declare function CorpusIndex(props: CorpusIndexProps): JSX.Element;
