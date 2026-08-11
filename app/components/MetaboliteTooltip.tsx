import {
  getMetaboliteInterpretation,
  type MetaboliteInterpretation,
} from "../../lib/interpretations";
import type { MetaboliteDefinition } from "../../lib/metabolism";

export default function MetaboliteTooltip({
  definition,
  compact = false,
}: {
  definition: MetaboliteDefinition;
  compact?: boolean;
}) {
  const guide: MetaboliteInterpretation =
    getMetaboliteInterpretation(definition);

  return (
    <details className={`metabolite-help ${compact ? "compact" : ""}`}>
      <summary aria-label={`What ${definition.name} means`}>i</summary>
      <div className="metabolite-tooltip" role="tooltip">
        <strong>{guide.commonName}</strong>
        <p>{guide.meaning}</p>
        <dl>
          <div>
            <dt>When high</dt>
            <dd>{guide.high}</dd>
          </div>
          <div>
            <dt>When low</dt>
            <dd>{guide.low}</dd>
          </div>
          <div>
            <dt>Works with</dt>
            <dd>{guide.synergies}</dd>
          </div>
        </dl>
        <p className="tooltip-caution">{guide.caution}</p>
        <a href={guide.source} target="_blank" rel="noreferrer">
          {guide.sourceLabel} <span aria-hidden="true">↗</span>
        </a>
      </div>
    </details>
  );
}
