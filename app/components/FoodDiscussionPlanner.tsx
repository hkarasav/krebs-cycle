"use client";

import { useMemo, useState } from "react";
import { buildFoodDiscussionGuide } from "../../lib/food-guidance";
import type { DatasetPayload, RangeBasis } from "../../lib/metabolism";

export default function FoodDiscussionPlanner({
  dataset,
  datasets,
  rangeBasis,
}: {
  dataset: DatasetPayload;
  datasets: DatasetPayload[];
  rangeBasis: RangeBasis;
}) {
  const [foodOptionsOnly, setFoodOptionsOnly] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const items = useMemo(
    () => buildFoodDiscussionGuide(dataset, rangeBasis, datasets),
    [dataset, datasets, rangeBasis],
  );
  const foodOptionCount = items.filter((item) => item.tier === "food-options").length;
  const filtered = foodOptionsOnly
    ? items.filter((item) => item.tier === "food-options")
    : items;
  const visible = showAll ? filtered : filtered.slice(0, 6);

  return (
    <section className="food-planner-section" id="food-guide" aria-labelledby="food-guide-title">
      <div className="section-heading-row food-planner-heading">
        <div>
          <span className="section-kicker">Evidence-guided food discussion</span>
          <h2 id="food-guide-title">What may be worth discussing—and why.</h2>
        </div>
        <p>
          Uses the selected {rangeBasis === "lab" ? "laboratory range" : "doctor target"}.
          It does not diagnose a deficiency or prescribe a diet.
        </p>
      </div>

      <div className="food-planner-boundary">
        <strong>Clinical review required</strong>
        <p>
          Food options appear only for a small set of defensible links. Every other
          flagged metabolite receives context-first guidance rather than a guessed diet.
          Pregnancy, kidney or liver disease, diabetes, eating disorders, allergies and
          medicines are not fully assessed here.
        </p>
      </div>

      <div className="food-planner-toolbar">
        <div>
          <strong>{items.length}</strong> flagged result{items.length === 1 ? "" : "s"}
          <span>{foodOptionCount} with food options</span>
        </div>
        <label>
          <input
            type="checkbox"
            checked={foodOptionsOnly}
            onChange={(event) => {
              setFoodOptionsOnly(event.target.checked);
              setShowAll(false);
            }}
          />
          Food options only
        </label>
      </div>

      {!filtered.length ? (
        <div className="food-planner-empty">
          <strong>{items.length ? "No food-specific link is supported" : "No above- or below-range result to review"}</strong>
          <p>
            {items.length
              ? "Turn off the filter to read the context-first explanations."
              : "Add results and the selected ranges before using the food discussion planner."}
          </p>
        </div>
      ) : (
        <div className="food-guidance-grid">
          {visible.map((item, index) => (
            <details className={`food-guidance-card tier-${item.tier}`} key={item.metaboliteId} open={index === 0}>
              <summary>
                <span className={`food-status status-${item.status}`}>{item.status}</span>
                <div>
                  <strong>{item.metaboliteName}</strong>
                  <small>{item.valueLabel} · {rangeBasis === "lab" ? "Lab" : "Doctor"} range {item.rangeLabel}</small>
                </div>
                <em>{item.tier === "food-options" ? "Food options" : "Context first"}</em>
              </summary>
              <div className="food-guidance-body">
                <section className={`food-history-panel history-${item.historyKind}`}>
                  <h3>Across examinations</h3>
                  <strong>{item.historySummary}</strong>
                  <div className="food-history-values">
                    {item.history.map((point) => (
                      <span
                        className={`status-${point.status}`}
                        key={point.key}
                        aria-label={`${point.examinationName}: ${point.valueLabel}, ${point.status}`}
                      >
                        <small>{point.sampleDate || "No date"}</small>
                        <b>{point.valueLabel}</b>
                      </span>
                    ))}
                  </div>
                  <p>Each examination is classified against its own recorded {rangeBasis === "lab" ? "laboratory range" : "doctor target"}.</p>
                </section>
                <section>
                  <h3>{item.tier === "food-options" ? "Foods to discuss" : "Food decision"}</h3>
                  <ul>{item.foodOptions.map((option) => <li key={option}>{option}</li>)}</ul>
                </section>
                <section>
                  <h3>Why</h3>
                  <p>{item.why}</p>
                </section>
                <section>
                  <h3>Verify first</h3>
                  <p>{item.verify}</p>
                </section>
                <section className="food-safety-note">
                  <h3>Safety boundary</h3>
                  <p>{item.safety}</p>
                </section>
                <a href={item.evidenceUrl} target="_blank" rel="noreferrer">
                  {item.evidenceLabel} <span aria-hidden="true">↗</span>
                </a>
              </div>
            </details>
          ))}
        </div>
      )}

      {filtered.length > 6 && (
        <button className="button secondary compact food-show-all" onClick={() => setShowAll((current) => !current)}>
          {showAll ? "Show first six" : `Show all ${filtered.length} flagged results`}
        </button>
      )}
    </section>
  );
}
