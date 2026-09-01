"use client";

import { useEffect, useMemo, useState } from "react";
import {
  buildFoodDiscussionGuide,
  buildFoodDiscussionBrief,
  compatibleFoodOptions,
  type DietaryPattern,
  type FoodExclusion,
} from "../../lib/food-guidance";
import type { DatasetPayload, RangeBasis } from "../../lib/metabolism";

const FOOD_FIT_KEY = "mitotrace-food-fit";
const FOOD_EXCLUSIONS: Array<{ id: FoodExclusion; label: string }> = [
  { id: "fish", label: "Fish or shellfish" },
  { id: "dairy", label: "Dairy" },
  { id: "egg", label: "Egg" },
  { id: "tree-nut", label: "Tree nuts" },
  { id: "soy", label: "Soy" },
];
const DIETARY_PATTERNS: DietaryPattern[] = ["unrestricted", "pescatarian", "vegetarian", "vegan"];

function safeFilePart(value: string) {
  return value.trim().toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "examination";
}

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
  const [dietaryPattern, setDietaryPattern] = useState<DietaryPattern>("unrestricted");
  const [foodExclusions, setFoodExclusions] = useState<FoodExclusion[]>([]);
  const [foodFitLoaded, setFoodFitLoaded] = useState(false);
  const [briefStatus, setBriefStatus] = useState("");
  const items = useMemo(
    () => buildFoodDiscussionGuide(dataset, rangeBasis, datasets),
    [dataset, datasets, rangeBasis],
  );
  const compatibleOptions = useMemo(
    () => new Map(items.map((item) => [
      item.metaboliteId,
      compatibleFoodOptions(item, dietaryPattern, foodExclusions),
    ])),
    [items, dietaryPattern, foodExclusions],
  );
  const foodOptionCount = items.filter(
    (item) => item.tier === "food-options" && compatibleOptions.get(item.metaboliteId)?.length,
  ).length;
  const filtered = foodOptionsOnly
    ? items.filter((item) => item.tier === "food-options")
    : items;
  const visible = showAll ? filtered : filtered.slice(0, 6);

  useEffect(() => {
    const restore = window.setTimeout(() => {
      try {
        const saved = JSON.parse(localStorage.getItem(FOOD_FIT_KEY) ?? "null") as {
          dietaryPattern?: DietaryPattern;
          foodExclusions?: FoodExclusion[];
        } | null;
        if (saved?.dietaryPattern && DIETARY_PATTERNS.includes(saved.dietaryPattern)) {
          setDietaryPattern(saved.dietaryPattern);
        }
        if (Array.isArray(saved?.foodExclusions)) {
          const allowed = new Set(FOOD_EXCLUSIONS.map((item) => item.id));
          setFoodExclusions(saved.foodExclusions.filter((item) => allowed.has(item)));
        }
      } catch {
        // Ignore an unreadable device-only preference and keep the safe defaults.
      } finally {
        setFoodFitLoaded(true);
      }
    }, 0);
    return () => window.clearTimeout(restore);
  }, []);

  useEffect(() => {
    if (!foodFitLoaded) return;
    try {
      localStorage.setItem(FOOD_FIT_KEY, JSON.stringify({ dietaryPattern, foodExclusions }));
    } catch {
      // The filters still work for this session when device storage is unavailable.
    }
  }, [dietaryPattern, foodExclusions, foodFitLoaded]);

  function toggleExclusion(exclusion: FoodExclusion) {
    setFoodExclusions((current) => current.includes(exclusion)
      ? current.filter((item) => item !== exclusion)
      : [...current, exclusion]);
  }

  function downloadDiscussionBrief() {
    const now = new Date();
    const content = buildFoodDiscussionBrief(
      dataset,
      rangeBasis,
      items,
      dietaryPattern,
      foodExclusions,
      now.toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" }),
    );
    const url = URL.createObjectURL(new Blob([content], { type: "text/plain;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `mitotrace-food-discussion-${safeFilePart(dataset.name)}-${now.toISOString().slice(0, 10)}.txt`;
    link.click();
    URL.revokeObjectURL(url);
    setBriefStatus("Discussion brief downloaded.");
    window.setTimeout(() => setBriefStatus(""), 4000);
  }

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

      <details className="food-fit-settings">
        <summary>
          <span><strong>Food fit settings</strong><small>Filter the curated examples</small></span>
          <em>{dietaryPattern === "unrestricted" ? "No pattern filter" : dietaryPattern}</em>
        </summary>
        <div className="food-fit-body">
          <label className="food-pattern-field">
            Dietary pattern
            <select
              value={dietaryPattern}
              onChange={(event) => setDietaryPattern(event.target.value as DietaryPattern)}
            >
              <option value="unrestricted">No food-pattern filter</option>
              <option value="pescatarian">Pescatarian</option>
              <option value="vegetarian">Vegetarian</option>
              <option value="vegan">Vegan</option>
            </select>
          </label>
          <fieldset>
            <legend>Hide examples containing</legend>
            {FOOD_EXCLUSIONS.map((exclusion) => (
              <label key={exclusion.id}>
                <input
                  type="checkbox"
                  checked={foodExclusions.includes(exclusion.id)}
                  onChange={() => toggleExclusion(exclusion.id)}
                />
                {exclusion.label}
              </label>
            ))}
          </fieldset>
          <button
            className="text-button"
            type="button"
            onClick={() => {
              setDietaryPattern("unrestricted");
              setFoodExclusions([]);
            }}
          >
            Reset food fit
          </button>
          <p id="food-fit-boundary">
            These settings only hide examples. They do not check ingredients,
            cross-contact, food–medicine interactions or clinical suitability.
            Always verify the product label and use qualified allergy or dietetic advice.
          </p>
        </div>
      </details>

      <div className="food-brief-actions">
        <div>
          <strong>Prepare for a clinical food discussion</strong>
          <span>Includes every flagged card, its history, current Food fit filters, verification questions, safety notes and evidence links.</span>
          <small>Downloaded text files are not encrypted and may contain sensitive health information.</small>
        </div>
        <button
          className="button secondary compact"
          type="button"
          disabled={!items.length}
          onClick={downloadDiscussionBrief}
        >
          Download discussion brief
        </button>
        <span className="food-brief-status" role="status" aria-live="polite">{briefStatus}</span>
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
          {visible.map((item, index) => {
            const options = compatibleOptions.get(item.metaboliteId) ?? item.foodOptions;
            const hiddenOptionCount = item.foodOptions.length - options.length;
            return (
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
                  {options.length ? (
                    <ul>{options.map((option) => <li key={option.label}>{option.label}</li>)}</ul>
                  ) : (
                    <p className="food-fit-empty">No curated food example remains after the current food fit filters. Do not substitute automatically.</p>
                  )}
                  {!!hiddenOptionCount && (
                    <p className="food-filter-note">
                      {hiddenOptionCount} example{hiddenOptionCount === 1 ? " was" : "s were"} hidden by Food fit settings.
                    </p>
                  )}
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
                <section className="food-evidence-sources">
                  <h3>Evidence used</h3>
                  <a href={item.evidenceUrl} target="_blank" rel="noreferrer">
                    {item.evidenceLabel} <span aria-hidden="true">↗</span>
                  </a>
                  {item.supportingEvidence?.map((source) => (
                    <a href={source.url} target="_blank" rel="noreferrer" key={source.url}>
                      {source.label} <span aria-hidden="true">↗</span>
                    </a>
                  ))}
                  <small>Curated evidence registry reviewed 1 September 2026</small>
                </section>
              </div>
            </details>
            );
          })}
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
