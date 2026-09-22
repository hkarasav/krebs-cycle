"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { nextTabIndex } from "../../lib/tab-navigation";
import { createLatestRequest } from "../../lib/latest-request";
import { canReplaceDraft, persistExaminationDraft, readExaminationDraft, draftHasChanges } from "../../lib/draft-protection";
import { datasetNameKey, DUPLICATE_DATASET_NAME } from "../../lib/dataset-names";
import LongitudinalDashboard from "./LongitudinalDashboard";
import { LanguageSelector, useLanguage, matchesLocalizedSearch } from "./LanguageProvider";
import { examinationValidationIssues, validSampleDate } from "../../lib/examination-validation";
import { displayDate } from "../../lib/date-format";
import ModalDrawer from "./ModalDrawer";
import LocalDateInput from "./LocalDateInput";
import FoodDiscussionPlanner from "./FoodDiscussionPlanner";
import MetaboliteTooltip from "./MetaboliteTooltip";
import {
  CYCLE_NODES,
  CYCLE_STEPS,
  FUEL_ROUTES,
  stepStatus,
  summarizeCycle,
  type FuelRoute,
  type StepStatus,
} from "../../lib/cycle";
import {
  CSV_COLUMN_FIELDS,
  importDatasetCsv,
  inspectDatasetCsv,
  type CsvColumnMapping,
  type CsvImportResult,
  type CsvInspection,
} from "../../lib/csv";
import { getMetaboliteInterpretation } from "../../lib/interpretations";
import {
  CATEGORY_ORDER,
  EMPTY_MEASUREMENT,
  EVIDENCE_LINKS,
  METABOLITES,
  enteredMeasurementCount,
  measurementValidationIssues,
  measurementStatus,
  measurementResultLabel,
  DETECTION_LABELS,
  normalizeDecimal,
  normalizeMeasurement,
  normalizeMeasurementsForStorage,
  type DatasetPayload,
  type DetectionState,
  type InterventionContext,
  type Measurement,
  type MeasurementStatus,
  type MetaboliteCategory,
  type PatientOutcomes,
  type RangeBasis,
  type SampleContext,
} from "../../lib/metabolism";
import { collectDatasetPages } from "../../lib/dataset-pages";
import {
  BLOOD_TEST_CATEGORIES,
  BLOOD_TESTS,
  EMPTY_BLOOD_TEST,
  enteredBloodTestCount,
  normalizeBloodTest,
  type BloodTestResult,
} from "../../lib/blood-tests";
import {
  EMPTY_INTERVENTION,
  EMPTY_OUTCOMES,
  EMPTY_SAMPLE_CONTEXT,
  normalizeLongitudinalDataset,
} from "../../lib/longitudinal";

const EMPTY_DATASET: DatasetPayload = {
  name: "",
  sampleDate: "",
  labName: "",
  notes: "",
  measurements: {},
  sampleContext: EMPTY_SAMPLE_CONTEXT,
  intervention: EMPTY_INTERVENTION,
  outcomes: EMPTY_OUTCOMES,
  bloodTestCollectedAt: "",
  bloodTestReport: "",
  bloodTests: {},
};

const DEMO_DATASET: DatasetPayload = {
  name: "Illustrative pattern",
  sampleDate: "2026-07-29",
  labName: "Demonstration only",
  notes:
    "Fictional values used to demonstrate the color and transition logic. They are not reference data.",
  measurements: {
    citrate: { value: "460", unit: "mmol/mol Cr", low: "100", high: "350" },
    aconitate: { value: "19", unit: "mmol/mol Cr", low: "10", high: "30" },
    isocitrate: { value: "26", unit: "mmol/mol Cr", low: "10", high: "35" },
    "alpha-ketoglutarate": {
      value: "180",
      unit: "mmol/mol Cr",
      low: "20",
      high: "100",
    },
    succinate: { value: "22", unit: "mmol/mol Cr", low: "5", high: "40" },
    fumarate: { value: "8", unit: "mmol/mol Cr", low: "2", high: "15" },
    malate: { value: "7", unit: "mmol/mol Cr", low: "2", high: "15" },
    lactate: { value: "65", unit: "mmol/mol Cr", low: "5", high: "45" },
    pyruvate: { value: "12", unit: "mmol/mol Cr", low: "5", high: "20" },
    methylmalonate: {
      value: "4,5",
      unit: "mmol/mol Cr",
      low: "0",
      high: "3,5",
    },
    "vitamin-d-25oh": { value: "34", unit: "ng/mL", low: "30", high: "100" },
  },
};

const STATUS_COPY: Record<
  MeasurementStatus | StepStatus,
  { label: string; description: string }
> = {
  ...Object.fromEntries(Object.entries(DETECTION_LABELS).map(([state, label]) => [state, {
    label, description: "Reported result state; not a numeric concentration and not treated as zero.",
  }])) as Record<keyof typeof DETECTION_LABELS, { label: string; description: string }>,
  high: {
    label: "Above range",
    description: "Value is above the laboratory range entered.",
  },
  normal: {
    label: "Within range",
    description: "Value is within the laboratory range entered.",
  },
  low: {
    label: "Below range",
    description: "Value is below the laboratory range entered.",
  },
  unscored: {
    label: "Range needed",
    description: "A value is present, but no laboratory range was entered.",
  },
  unmeasured: {
    label: "Not measured",
    description: "No value has been entered.",
  },
  "not-detected": {
    label: "Not detected",
    description:
      "The laboratory could not detect this substance with the examination used. It is not treated as zero.",
  },
  bottleneck: {
    label: "Pattern flag",
    description:
      "The measured upstream metabolite is high while the measured downstream metabolite is not high.",
  },
  balanced: {
    label: "Measured pair in range",
    description: "Both measured metabolites are within their entered ranges.",
  },
  watch: {
    label: "Mixed pattern",
    description: "The measured pair does not fit the simple pattern rule.",
  },
  insufficient: {
    label: "More data needed",
    description: "One or both metabolites are missing a value or range.",
  },
};

function datasetCopy(dataset: DatasetPayload): DatasetPayload {
  return normalizeLongitudinalDataset({
    ...dataset,
    measurements: normalizeMeasurementsForStorage(dataset.measurements),
  });
}

function formattedDate(value?: string) {
  if (!value) return "No sample date";
  if (!value.includes("T") && !value.includes(" ") && !validSampleDate(value)) return "Invalid date — review examination";
  if (!value.includes("T") && !value.includes(" ")) return displayDate(value);
  const parsed = new Date(value.replace(" ", "T"));
  return Number.isNaN(parsed.getTime()) ? value : `${displayDate(parsed.toISOString().slice(0, 10))} ${parsed.toLocaleTimeString("en-GB")}`;
}

function statusOfNode(
  measurementId: string | undefined,
  measurements: Record<string, Measurement>,
  rangeBasis: RangeBasis = "lab",
) {
  return measurementId
    ? measurementStatus(measurements[measurementId], rangeBasis)
    : "unmeasured";
}

function routeObservation(
  route: FuelRoute,
  measurements: Record<string, Measurement>,
  rangeBasis: RangeBasis,
) {
  const idsByRoute: Record<FuelRoute, string[]> = {
    carbohydrate: [
      "lactate",
      "pyruvate",
      "3-hydroxybutyrate",
      "acetoacetate",
    ],
    lipid: METABOLITES.filter((item) =>
      item.category.startsWith("Fatty acids"),
    ).map((item) => item.id),
    protein: [
      "methylmalonate",
      "3-hydroxyisovalerate",
      "4-hydroxyphenylpyruvate",
      "3-hydroxy-3-methylglutarate",
    ],
  };
  const ids = idsByRoute[route];
  const measured = ids.filter(
    (id) =>
      ["high", "normal", "low", "unscored"].includes(
        measurementStatus(measurements[id], rangeBasis),
      ),
  );
  const high = ids.filter(
    (id) => measurementStatus(measurements[id], rangeBasis) === "high",
  );

  if (!measured.length) {
    return {
      tone: "insufficient" as const,
      text: "No route-specific measurements entered yet.",
    };
  }
  if (high.length) {
    return {
      tone: "watch" as const,
      text: `${high.length} route-specific result${high.length === 1 ? "" : "s"} above the entered range. Treat this as context, not a single-enzyme diagnosis.`,
    };
  }
  return {
    tone: "balanced" as const,
    text: `${measured.length} route-specific result${measured.length === 1 ? "" : "s"} reviewed; none are above the entered ranges.`,
  };
}

function downloadCsv(rows: Array<Array<string | number>>, filename: string) {
  const csv = rows
    .map((row) =>
      row
        .map((cell) => {
          const text = String(cell);
          const spreadsheetSafe = /^[=+@]/.test(text) || /^-(?!\d+(?:[.,]\d+)?$)/.test(text)
            ? `'${text}`
            : text;
          return `"${spreadsheetSafe.replaceAll('"', '""')}"`;
        })
        .join(";"),
    )
    .join("\r\n");
  const blob = new Blob([`\uFEFF${csv}`], {
    type: "text/csv;charset=utf-8",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

function exportDetectionState(measurement?: Measurement): DetectionState {
  if (!measurement) return "not-tested";
  const state = measurement.detectionState ?? (measurement.notDetected ? "not-detected" : "measured");
  return state === "measured" && !measurement.value?.trim() ? "not-tested" : state;
}

const DATASET_EXPORT_HEADERS = [
  "Dataset", "Sample date", "Laboratory", "Notes", "Created", "Updated",
  "Specimen type", "Laboratory method", "Collection type", "Collection time",
  "Fasting hours", "Urine normalisation", "Exercise before collection",
  "Recent illness", "Medication context", "Menstrual context", "Diet plan",
  "Diet plan start", "Foods increased", "Foods reduced", "Supplements",
  "Medication changes", "Exercise changes", "Adherence percent",
  "Significant events", "Clinician note", "Energy score", "Sleep score",
  "Digestion score", "Mood score", "Exercise tolerance score", "Pain score",
  "Weight kg", "Waist cm", "Primary goals", "Metabolite ID", "Metabolite",
  "Category", "Value", "Unit", "Result state", "Reported limit", "Lab low",
  "Lab high", "Doctor low", "Doctor high", "Blood test ID", "Blood test",
  "Blood category", "Blood value", "Blood unit", "Blood reference",
  "Blood specimen", "Blood method", "Blood note", "Blood collection date and time",
  "Blood report",
];

function datasetExportRows(dataset: DatasetPayload) {
  const metadata = [
    dataset.name, displayDate(dataset.sampleDate), dataset.labName, dataset.notes,
    dataset.createdAt ?? "", dataset.updatedAt ?? "",
    dataset.sampleContext?.specimenType ?? "",
    dataset.sampleContext?.laboratoryMethod ?? "",
    dataset.sampleContext?.collectionKind ?? "",
    dataset.sampleContext?.collectionTime ?? "",
    dataset.sampleContext?.fastingHours ?? "",
    dataset.sampleContext?.urineNormalization ?? "",
    dataset.sampleContext?.exercise ?? "",
    dataset.sampleContext?.recentIllness ?? "",
    dataset.sampleContext?.medicationContext ?? "",
    dataset.sampleContext?.menstrualContext ?? "",
    dataset.intervention?.planName ?? "",
    displayDate(dataset.intervention?.startDate),
    dataset.intervention?.foodsIncreased ?? "",
    dataset.intervention?.foodsReduced ?? "",
    dataset.intervention?.supplements ?? "",
    dataset.intervention?.medicationChanges ?? "",
    dataset.intervention?.exerciseChanges ?? "",
    dataset.intervention?.adherence ?? "",
    dataset.intervention?.significantEvents ?? "",
    dataset.intervention?.clinicianNote ?? "",
    dataset.outcomes?.energy ?? "", dataset.outcomes?.sleep ?? "",
    dataset.outcomes?.digestion ?? "", dataset.outcomes?.mood ?? "",
    dataset.outcomes?.exerciseTolerance ?? "", dataset.outcomes?.pain ?? "",
    dataset.outcomes?.weightKg ?? "", dataset.outcomes?.waistCm ?? "",
    dataset.outcomes?.primaryGoals ?? "",
  ];
  const metaboliteRows = METABOLITES.map((definition) => {
      const measurement = dataset.measurements[definition.id];
      return [
        ...metadata, definition.id, definition.name,
        definition.category,
        exportDetectionState(measurement) === "measured" ? normalizeDecimal(measurement?.value) : "",
        measurement?.unit ?? "",
        exportDetectionState(measurement),
        normalizeDecimal(measurement?.detectionLimit),
        normalizeDecimal(measurement?.low), normalizeDecimal(measurement?.high),
        normalizeDecimal(measurement?.doctorLow), normalizeDecimal(measurement?.doctorHigh),
        "", "", "", "", "", "", "", "", "", "", "",
      ];
    });
  const bloodRows = BLOOD_TESTS.flatMap((definition) => {
    const result = dataset.bloodTests?.[definition.id];
    if (!result || !Object.values(result).some((value) => value.trim())) return [];
    return [[
      ...metadata,
      "", "", "", "", "", "", "", "", "", "", "",
      definition.id, definition.name, definition.category, result.value,
      result.unit, result.referenceRange, result.specimen, result.method,
      result.note, dataset.bloodTestCollectedAt ?? "", dataset.bloodTestReport ?? "",
    ]];
  });
  return [...metaboliteRows, ...bloodRows];
}

function exportDataset(dataset: DatasetPayload) {
  downloadCsv(
    [DATASET_EXPORT_HEADERS, ...datasetExportRows(dataset)],
    `${dataset.name || "mitotrace-dataset"}.csv`,
  );
}

function exportTimeline(datasets: DatasetPayload[]) {
  const rows = datasets.flatMap(datasetExportRows);
  const today = new Date().toISOString().slice(0, 10);
  downloadCsv([DATASET_EXPORT_HEADERS, ...rows], `mitotrace-timeline-${today}.csv`);
}

function StatusLegend({ rangeBasis }: { rangeBasis: RangeBasis }) {
  return (
    <div className="status-legend" aria-label="Color key">
      <span>
        <i className="legend-dot status-high" /> red · above{" "}
        {rangeBasis === "lab" ? "lab" : "doctor"} range
      </span>
      <span>
        <i className="legend-dot status-normal" /> green · within range
      </span>
      <span>
        <i className="legend-dot status-unscored" /> blue · needs context
      </span>
      <span>
        <i className="legend-dot status-watch" /> amber · mixed
      </span>
      <span>
        <i className="legend-dot status-not-detected" /> grey · non-numeric state
      </span>
    </div>
  );
}

function FuelSelector({
  activeRoute,
  onRouteChange,
  measurements,
  rangeBasis,
}: {
  activeRoute: FuelRoute;
  onRouteChange: (route: FuelRoute) => void;
  measurements: Record<string, Measurement>;
  rangeBasis: RangeBasis;
}) {
  const route = FUEL_ROUTES[activeRoute];
  const routeIds: FuelRoute[] = ["carbohydrate", "lipid", "protein"];
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const observation = routeObservation(activeRoute, measurements, rangeBasis);

  return (
    <section className="fuel-section" aria-labelledby="fuel-heading">
      <div className="section-heading-row">
        <div>
          <span className="section-kicker">Stage 1 · choose an energy route</span>
          <h2 id="fuel-heading">Three entrances. One mitochondrial core.</h2>
        </div>
        <div className="fuel-tabs" role="tablist" aria-label="Energy source">
          {routeIds.map(
            (routeId, index) => (
              <button
                key={routeId}
                id={`fuel-tab-${routeId}`}
                ref={(element) => { tabRefs.current[index] = element; }}
                type="button"
                className={activeRoute === routeId ? "active" : ""}
                onClick={() => onRouteChange(routeId)}
                onKeyDown={(event) => {
                  const next = nextTabIndex(event.key, index, routeIds.length);
                  if (next === null) return;
                  event.preventDefault();
                  onRouteChange(routeIds[next]);
                  tabRefs.current[next]?.focus();
                }}
                role="tab"
                aria-selected={activeRoute === routeId}
                aria-controls="fuel-route-panel"
                tabIndex={activeRoute === routeId ? 0 : -1}
              >
                {routeId === "carbohydrate"
                  ? "Carbohydrates"
                  : routeId === "lipid"
                    ? "Lipids"
                    : "Proteins"}
              </button>
            ),
          )}
        </div>
      </div>

      <div className={`fuel-route route-${activeRoute}`} id="fuel-route-panel" role="tabpanel" aria-labelledby={`fuel-tab-${activeRoute}`} tabIndex={0}>
        <div className="route-copy">
          <span className="route-eyebrow">{route.eyebrow}</span>
          <h3>{route.title}</h3>
          <p>{route.description}</p>
          <a href={route.evidence} target="_blank" rel="noreferrer">
            View pathway evidence <span aria-hidden="true">↗</span>
          </a>
        </div>
        <div className="route-flow">
          {route.stages.map((stage, index) => (
            <div className="route-stage-wrap" key={stage.label}>
              <article className="route-stage">
                <span>{String(index + 1).padStart(2, "0")}</span>
                <strong>{stage.label}</strong>
                <small>{stage.detail}</small>
                <em>{stage.helpers}</em>
              </article>
              {index < route.stages.length - 1 && (
                <div className="flow-arrow" aria-hidden="true">
                  <i />
                  <b>›</b>
                </div>
              )}
            </div>
          ))}
        </div>
        <div className={`route-observation status-${observation.tone}`}>
          <span>Dataset signal</span>
          <p>{observation.text}</p>
        </div>
      </div>
    </section>
  );
}

function CycleMap({
  measurements,
  activeStepId,
  onSelectStep,
  rangeBasis,
}: {
  measurements: Record<string, Measurement>;
  activeStepId: string;
  onSelectStep: (id: string) => void;
  rangeBasis: RangeBasis;
}) {
  const summary = summarizeCycle(measurements, rangeBasis);
  const activeStep =
    CYCLE_STEPS.find((step) => step.id === activeStepId) ?? CYCLE_STEPS[0];
  const activeNutrients = [
    ...activeStep.nutrients.vitamins,
    ...activeStep.nutrients.minerals,
    ...activeStep.nutrients.other,
  ];

  return (
    <div className="cycle-scroll">
      <div className="cycle-map" aria-label="Interactive Krebs cycle">
        <div className="cycle-orbit" aria-hidden="true">
          <i />
        </div>

        {CYCLE_STEPS.map((step) => {
          const status = stepStatus(step, measurements, rangeBasis);
          const lineStyle = {
            "--line-x": `${step.lineX}px`,
            "--line-y": `${step.lineY}px`,
            "--line-width": `${step.lineWidth}px`,
            "--line-angle": `${step.lineAngle}deg`,
          } as React.CSSProperties;
          const chipStyle = {
            "--chip-x": `${step.chipX}px`,
            "--chip-y": `${step.chipY}px`,
          } as React.CSSProperties;
          return (
            <div key={step.id}>
              <span
                className={`cycle-segment status-${status}`}
                style={lineStyle}
                aria-hidden="true"
              />
              <button
                className={`reaction-chip status-${status} ${
                  activeStepId === step.id ? "selected" : ""
                }`}
                style={chipStyle}
                onClick={() => onSelectStep(step.id)}
                aria-label={`${step.enzyme}: ${STATUS_COPY[status].label}`}
              >
                {step.compact}
              </button>
            </div>
          );
        })}

        {CYCLE_NODES.map((node) => {
          const status = statusOfNode(
            node.measurementId,
            measurements,
            rangeBasis,
          );
          const measurement = node.measurementId
            ? measurements[node.measurementId]
            : undefined;
          const definition = node.measurementId
            ? METABOLITES.find((item) => item.id === node.measurementId)
            : undefined;
          const outgoing = CYCLE_STEPS.find((step) => step.from === node.id);
          const style = {
            "--node-x": `${node.x}px`,
            "--node-y": `${node.y}px`,
          } as React.CSSProperties;
          return (
            <button
              key={node.id}
              className={`cycle-node status-${status}`}
              style={style}
              onClick={() => outgoing && onSelectStep(outgoing.id)}
              aria-label={`${node.label}: ${STATUS_COPY[status].label}`}
              title={
                definition
                  ? getMetaboliteInterpretation(definition).commonName
                  : node.label
              }
            >
              <i aria-hidden="true" />
              <strong>{node.shortLabel}</strong>
              <small>
                {node.measurementId ? measurementResultLabel(measurement) : "Not in panel"}
              </small>
            </button>
          );
        })}

        <div className="cycle-center">
          <span>Krebs cycle</span>
          <strong>
            {summary.bottlenecks.length
              ? `${summary.bottlenecks.length} pattern ${
                  summary.bottlenecks.length === 1 ? "flag" : "flags"
                }`
              : "Core view"}
          </strong>
          <small>Click any reaction to inspect it</small>
          <div className="energy-pulse" aria-hidden="true">
            ATP
          </div>
        </div>

        <div className="acetyl-entry" aria-hidden="true">
          <span>Acetyl-CoA</span>
          <i />
        </div>

        <div className="active-nutrients">
          <span>Needed for this hand-off</span>
          <strong>{activeNutrients.join(" · ")}</strong>
        </div>
      </div>
    </div>
  );
}

function StepInspector({
  stepId,
  measurements,
  rangeBasis,
}: {
  stepId: string;
  measurements: Record<string, Measurement>;
  rangeBasis: RangeBasis;
}) {
  const step = CYCLE_STEPS.find((item) => item.id === stepId) ?? CYCLE_STEPS[0];
  const status = stepStatus(step, measurements, rangeBasis);
  const fromNode = CYCLE_NODES.find((node) => node.id === step.from);
  const toNode = CYCLE_NODES.find((node) => node.id === step.to);
  const fromMeasurement = fromNode?.measurementId
    ? measurements[fromNode.measurementId]
    : undefined;
  const toMeasurement = toNode?.measurementId
    ? measurements[toNode.measurementId]
    : undefined;
  const fromStatus = statusOfNode(
    fromNode?.measurementId,
    measurements,
    rangeBasis,
  );
  const toStatus = statusOfNode(
    toNode?.measurementId,
    measurements,
    rangeBasis,
  );
  const fromDefinition = fromNode?.measurementId
    ? METABOLITES.find((item) => item.id === fromNode.measurementId)
    : undefined;
  const toDefinition = toNode?.measurementId
    ? METABOLITES.find((item) => item.id === toNode.measurementId)
    : undefined;

  return (
    <aside className="step-inspector" aria-live="polite">
      <div className="inspector-status-row">
        <span className={`status-badge status-${status}`}>
          {STATUS_COPY[status].label}
        </span>
        <span>Step {CYCLE_STEPS.indexOf(step) + 1} of {CYCLE_STEPS.length}</span>
      </div>
      <h3>{step.enzyme}</h3>
      <p className="reaction-equation">{step.reaction}</p>

      <div className="pair-reading">
        <div>
          <span>Upstream</span>
          <div className="reading-title">
            <strong className={`text-${fromStatus}`}>{fromNode?.label}</strong>
            {fromDefinition && (
              <MetaboliteTooltip definition={fromDefinition} compact />
            )}
          </div>
          <small>
            {measurementResultLabel(fromMeasurement)}
          </small>
        </div>
        <b aria-hidden="true">→</b>
        <div>
          <span>Downstream</span>
          <div className="reading-title">
            <strong className={`text-${toStatus}`}>{toNode?.label}</strong>
            {toDefinition && (
              <MetaboliteTooltip definition={toDefinition} compact />
            )}
          </div>
          <small>
            {measurementResultLabel(toMeasurement)}
          </small>
        </div>
      </div>

      <p className="logic-note">{STATUS_COPY[status].description}</p>

      <div className="nutrient-panel">
        <span>Nutrients and molecules needed at this step</span>
        <div>
          {step.nutrients.vitamins.map((item) => (
            <em className="nutrient vitamin" key={item}>
              {item}
            </em>
          ))}
          {step.nutrients.minerals.map((item) => (
            <em className="nutrient mineral" key={item}>
              {item}
            </em>
          ))}
          {step.nutrients.other.map((item) => (
            <em className="nutrient molecule" key={item}>
              {item}
            </em>
          ))}
        </div>
        <small>
          These are biochemical requirements, not suggested supplement doses.
        </small>
      </div>

      <dl className="reaction-details">
        <div>
          <dt>Inputs</dt>
          <dd>{step.inputs.join(" · ")}</dd>
        </div>
        <div>
          <dt>Outputs</dt>
          <dd>{step.outputs.join(" · ")}</dd>
        </div>
        <div>
          <dt>Reaction helpers</dt>
          <dd>{step.cofactors.join(" · ")}</dd>
        </div>
      </dl>

      {step.foodPrompt && (
        <div className="food-prompt">
          <span>Food-first prompt</span>
          <p>{step.foodPrompt}</p>
        </div>
      )}
      {step.caution && <p className="inspector-caution">{step.caution}</p>}
      <a
        className="evidence-link"
        href={step.evidence}
        target="_blank"
        rel="noreferrer"
      >
        Open scientific source <span aria-hidden="true">↗</span>
      </a>
    </aside>
  );
}

export function MeasurementDrawer({
  open,
  dataset,
  onChange,
  onClose,
  onSave,
  onCorrect,
  saving,
  notice,
  skippedAnalytes,
}: {
  open: boolean;
  dataset: DatasetPayload;
  onChange: (dataset: DatasetPayload) => void;
  onClose: () => void;
  onSave: () => void;
  onCorrect?: () => void;
  saving: boolean;
  notice?: string;
  skippedAnalytes?: string[];
}) {
  const [category, setCategory] =
    useState<MetaboliteCategory>("Krebs cycle");
  const [query, setQuery] = useState("");
  const [enteredOnly, setEnteredOnly] = useState(false);

  const visible = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    return METABOLITES.filter((item) => {
      const matchesCategory = query ? true : item.category === category;
      const matchesQuery =
        !normalized ||
        matchesLocalizedSearch([item.name, item.shortName ?? "", ...(item.aliases ?? [])], normalized);
      const matchesEntered =
        !enteredOnly ||
        !["not-tested", "unmeasured"].includes(measurementStatus(dataset.measurements[item.id]));
      return matchesCategory && matchesQuery && matchesEntered;
    });
  }, [category, dataset.measurements, enteredOnly, query]);

  if (!open) return null;

  function updateMeasurement(
    id: string,
    field: keyof Measurement,
    value: Measurement[keyof Measurement],
  ) {
    const current = normalizeMeasurement(
      dataset.measurements[id] ?? EMPTY_MEASUREMENT,
    );
    const nextMeasurement = { ...current, [field]: value };
    if (field === "notDetected" && value === true) {
      nextMeasurement.value = "";
    }
    onChange({
      ...dataset,
      measurements: {
        ...dataset.measurements,
        [id]: nextMeasurement,
      },
    });
  }

  function updateDetection(id: string, detectionState: DetectionState) {
    const current = normalizeMeasurement(
      dataset.measurements[id] ?? EMPTY_MEASUREMENT,
    );
    onChange({
      ...dataset,
      measurements: {
        ...dataset.measurements,
        [id]: normalizeMeasurement({ ...current, detectionState }),
      },
    });
  }

  function updateSampleContext(field: keyof SampleContext, value: string) {
    onChange({
      ...dataset,
      sampleContext: {
        ...EMPTY_SAMPLE_CONTEXT,
        ...(dataset.sampleContext ?? {}),
        [field]: value,
      },
    });
  }

  function updateIntervention(field: keyof InterventionContext, value: string) {
    onChange({
      ...dataset,
      intervention: {
        ...EMPTY_INTERVENTION,
        ...(dataset.intervention ?? {}),
        [field]: value,
      },
    });
  }

  function updateOutcome(field: keyof PatientOutcomes, value: string) {
    onChange({
      ...dataset,
      outcomes: {
        ...EMPTY_OUTCOMES,
        ...(dataset.outcomes ?? {}),
        [field]: value,
      },
    });
  }

  function updateBloodTest(id: string, field: keyof BloodTestResult, value: string) {
    const definition = BLOOD_TESTS.find((item) => item.id === id);
    const current = normalizeBloodTest(dataset.bloodTests?.[id] ?? {
      ...EMPTY_BLOOD_TEST,
      specimen: definition?.defaultSpecimen ?? "",
    });
    onChange({
      ...dataset,
      bloodTests: {
        ...(dataset.bloodTests ?? {}),
        [id]: { ...current, [field]: value },
      },
    });
  }

  return (
    <ModalDrawer labelledBy="entry-title" scrollPage onClose={() => { if (!saving) onClose(); }}>
      <section
        className="measurement-drawer"
        tabIndex={0}
        aria-labelledby="entry-title"
        aria-busy={saving}
      >
        <header className="drawer-header">
          <div>
            <span className="section-kicker">Private dataset</span>
            <h2 id="entry-title">Enter laboratory results</h2>
            <p>
              Use the exact units and reference interval printed by the same
              laboratory. Add your doctor’s targets separately; the two ranges
              are never overwritten or mixed. Decimal points are stored as
              decimal commas.
            </p>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close" disabled={saving}>
            ×
          </button>
        </header>

        {notice && (
          <div className="entry-notice" role="status">
            {notice}
          </div>
        )}

        {!!skippedAnalytes?.length && (
          <details className="import-skipped-review" open>
            <summary>
              Review {skippedAnalytes.length} unrecognised analyte
              {skippedAnalytes.length === 1 ? "" : "s"}
            </summary>
            <p>
              These CSV rows were not imported. Check the laboratory spelling
              and enter supported analytes manually when appropriate.
            </p>
            <ul>
              {skippedAnalytes.map((name) => (
                <li key={name}>{name}</li>
              ))}
            </ul>
          </details>
        )}

        <fieldset className="editor-save-lock" disabled={saving}>
        <div className="dataset-meta-form">
          <label>
            Dataset name
            <input
              value={dataset.name}
              onChange={(event) =>
                onChange({ ...dataset, name: event.target.value })
              }
              placeholder="e.g. Baseline · July 2026"
            />
          </label>
          <label>
            Sample date
            <LocalDateInput
              aria-describedby="sample-date-hint"
              value={dataset.sampleDate}
              onValueChange={(sampleDate) => onChange({ ...dataset, sampleDate })}
            />
            <small id="sample-date-hint">Use day/month/year (dd/mm/yyyy).</small>
          </label>
          <label>
            Laboratory
            <input
              value={dataset.labName}
              onChange={(event) =>
                onChange({ ...dataset, labName: event.target.value })
              }
              placeholder="Laboratory name"
            />
          </label>
        </div>

        <div className="longitudinal-entry-grid">
          <details className="context-entry-panel" open>
            <summary>
              <span>1</span>
              <div>
                <strong>Sample comparability</strong>
                <small>Collection and laboratory conditions</small>
              </div>
            </summary>
            <div className="context-fields">
              <label>
                Specimen type
                <select
                  value={dataset.sampleContext?.specimenType ?? ""}
                  onChange={(event) => updateSampleContext("specimenType", event.target.value)}
                >
                  <option value="">Not recorded</option>
                  <option>Urine</option>
                  <option>Plasma</option>
                  <option>Serum</option>
                  <option>Whole blood</option>
                </select>
              </label>
              <label>
                Laboratory method
                <input
                  value={dataset.sampleContext?.laboratoryMethod ?? ""}
                  onChange={(event) => updateSampleContext("laboratoryMethod", event.target.value)}
                  placeholder="e.g. GC-MS organic-acid panel"
                />
              </label>
              <label>
                Collection type
                <select
                  value={dataset.sampleContext?.collectionKind ?? ""}
                  onChange={(event) => updateSampleContext("collectionKind", event.target.value)}
                >
                  <option value="">Not recorded</option>
                  <option>First morning spot</option>
                  <option>Random spot</option>
                  <option>24-hour collection</option>
                  <option>Fasting blood draw</option>
                  <option>Non-fasting blood draw</option>
                </select>
              </label>
              <label>
                Collection time
                <input
                  type="time"
                  value={dataset.sampleContext?.collectionTime ?? ""}
                  onChange={(event) => updateSampleContext("collectionTime", event.target.value)}
                />
              </label>
              <label>
                Fasting hours
                <input
                  inputMode="decimal"
                  value={dataset.sampleContext?.fastingHours ?? ""}
                  onChange={(event) => updateSampleContext("fastingHours", event.target.value)}
                  placeholder="e.g. 10"
                />
              </label>
              <label>
                Urine normalisation
                <select
                  value={dataset.sampleContext?.urineNormalization ?? ""}
                  onChange={(event) => updateSampleContext("urineNormalization", event.target.value)}
                >
                  <option value="">Not recorded / not applicable</option>
                  <option>Creatinine corrected</option>
                  <option>Specific gravity corrected</option>
                  <option>Osmolality corrected</option>
                  <option>24-hour excretion</option>
                  <option>Uncorrected concentration</option>
                </select>
              </label>
              <label className="wide-field">
                Exercise before collection
                <input
                  value={dataset.sampleContext?.exercise ?? ""}
                  onChange={(event) => updateSampleContext("exercise", event.target.value)}
                  placeholder="Intensity and time since last exercise"
                />
              </label>
              <label className="wide-field">
                Recent illness, stress or poor sleep
                <input
                  value={dataset.sampleContext?.recentIllness ?? ""}
                  onChange={(event) => updateSampleContext("recentIllness", event.target.value)}
                  placeholder="Enter None if confirmed; leave blank if unknown"
                />
              </label>
              <label className="wide-field">
                Medication context
                <input
                  value={dataset.sampleContext?.medicationContext ?? ""}
                  onChange={(event) => updateSampleContext("medicationContext", event.target.value)}
                  placeholder="Record changes; do not stop medicines for the test unless instructed"
                />
              </label>
              <label className="wide-field">
                Menstrual-cycle context, if relevant
                <input
                  value={dataset.sampleContext?.menstrualContext ?? ""}
                  onChange={(event) => updateSampleContext("menstrualContext", event.target.value)}
                  placeholder="Optional"
                />
              </label>
            </div>
          </details>

          <details className="context-entry-panel">
            <summary>
              <span>2</span>
              <div>
                <strong>Diet and intervention</strong>
                <small>Before this examination — not the new prescription</small>
              </div>
            </summary>
            <div className="context-fields">
              <label>
                Plan name or version
                <input value={dataset.intervention?.planName ?? ""} onChange={(event) => updateIntervention("planName", event.target.value)} />
              </label>
              <label>
                Plan start date
                <LocalDateInput value={dataset.intervention?.startDate ?? ""} onValueChange={(value) => updateIntervention("startDate", value)} />
              </label>
              <label>
                Adherence estimate (%)
                <input inputMode="decimal" value={dataset.intervention?.adherence ?? ""} onChange={(event) => updateIntervention("adherence", event.target.value)} />
              </label>
              <label className="wide-field">
                Foods increased
                <textarea value={dataset.intervention?.foodsIncreased ?? ""} onChange={(event) => updateIntervention("foodsIncreased", event.target.value)} />
              </label>
              <label className="wide-field">
                Foods reduced or excluded
                <textarea value={dataset.intervention?.foodsReduced ?? ""} onChange={(event) => updateIntervention("foodsReduced", event.target.value)} />
              </label>
              <label className="wide-field">
                Supplements and doses
                <textarea value={dataset.intervention?.supplements ?? ""} onChange={(event) => updateIntervention("supplements", event.target.value)} />
              </label>
              <label className="wide-field">
                Medication changes
                <textarea value={dataset.intervention?.medicationChanges ?? ""} onChange={(event) => updateIntervention("medicationChanges", event.target.value)} />
              </label>
              <label className="wide-field">
                Exercise changes
                <textarea value={dataset.intervention?.exerciseChanges ?? ""} onChange={(event) => updateIntervention("exerciseChanges", event.target.value)} />
              </label>
              <label className="wide-field">
                Significant events
                <textarea value={dataset.intervention?.significantEvents ?? ""} onChange={(event) => updateIntervention("significantEvents", event.target.value)} placeholder="Travel, illness, major stress, schedule changes" />
              </label>
              <label className="wide-field">
                Clinician note
                <textarea value={dataset.intervention?.clinicianNote ?? ""} onChange={(event) => updateIntervention("clinicianNote", event.target.value)} placeholder="Keep clinician guidance distinct from app education" />
              </label>
            </div>
          </details>

          <details className="context-entry-panel">
            <summary>
              <span>3</span>
              <div>
                <strong>Patient outcomes</strong>
                <small>Health goals matter more than greener graphics</small>
              </div>
            </summary>
            <div className="context-fields outcome-entry-fields">
              {([
                ["energy", "Energy"],
                ["sleep", "Sleep"],
                ["digestion", "Digestion"],
                ["mood", "Mood"],
                ["exerciseTolerance", "Exercise tolerance"],
                ["pain", "Pain or headaches"],
              ] as [keyof PatientOutcomes, string][]).map(([field, label]) => (
                <label key={field}>
                  {label} · 1–10
                  <select value={dataset.outcomes?.[field] ?? ""} onChange={(event) => updateOutcome(field, event.target.value)}>
                    <option value="">Not recorded</option>
                    {Array.from({ length: 10 }, (_, index) => index + 1).map((value) => <option key={value}>{value}</option>)}
                  </select>
                </label>
              ))}
              <label>
                Weight · kg
                <input inputMode="decimal" value={dataset.outcomes?.weightKg ?? ""} onChange={(event) => updateOutcome("weightKg", event.target.value)} onBlur={(event) => updateOutcome("weightKg", normalizeDecimal(event.target.value))} />
              </label>
              <label>
                Waist · cm
                <input inputMode="decimal" value={dataset.outcomes?.waistCm ?? ""} onChange={(event) => updateOutcome("waistCm", event.target.value)} onBlur={(event) => updateOutcome("waistCm", normalizeDecimal(event.target.value))} />
              </label>
              <label className="wide-field">
                Three to five primary goals
                <textarea value={dataset.outcomes?.primaryGoals ?? ""} onChange={(event) => updateOutcome("primaryGoals", event.target.value)} placeholder="Choose these before reviewing the next result" />
              </label>
            </div>
          </details>

          <details className="context-entry-panel blood-test-panel">
            <summary>
              <span>4</span>
              <div>
                <strong>Blood and biochemical examinations</strong>
                <small>{enteredBloodTestCount(dataset.bloodTests)} of {BLOOD_TESTS.length} results entered</small>
              </div>
            </summary>
            <div className="blood-test-meta">
              <label>
                Collection date and time
                <input
                  type="datetime-local"
                  value={dataset.bloodTestCollectedAt ?? ""}
                  onChange={(event) => onChange({ ...dataset, bloodTestCollectedAt: event.target.value })}
                />
              </label>
              <label>
                Report or panel name
                <input
                  value={dataset.bloodTestReport ?? ""}
                  onChange={(event) => onChange({ ...dataset, bloodTestReport: event.target.value })}
                  placeholder="e.g. BIO report"
                />
              </label>
            </div>
            <p className="blood-test-boundary">Record the result, unit and reference wording exactly as printed. These examinations are stored separately from metabolomic markers and are not used in Krebs-cycle pattern calculations.</p>
            {BLOOD_TEST_CATEGORIES.map((bloodCategory) => {
              const definitions = BLOOD_TESTS.filter((definition) => definition.category === bloodCategory);
              const count = definitions.filter((definition) => dataset.bloodTests?.[definition.id]?.value?.trim()).length;
              return (
                <details className="blood-test-category" key={bloodCategory} open={bloodCategory === "Complete blood count"}>
                  <summary>{bloodCategory} <small>{count} of {definitions.length}</small></summary>
                  <div className="blood-test-table-wrap">
                    <table className="blood-test-table">
                      <thead>
                        <tr><th>Examination</th><th>Result</th><th>Unit</th><th>Laboratory reference</th><th>Specimen</th><th>Method / note</th></tr>
                      </thead>
                      <tbody>
                        {definitions.map((definition) => {
                          const result = normalizeBloodTest(dataset.bloodTests?.[definition.id] ?? { ...EMPTY_BLOOD_TEST, specimen: definition.defaultSpecimen });
                          return (
                            <tr key={definition.id}>
                              <th scope="row"><strong>{definition.shortName ?? definition.name}</strong>{definition.shortName && <small>{definition.name}</small>}</th>
                              <td><input value={result.value} onChange={(event) => updateBloodTest(definition.id, "value", event.target.value)} aria-label={`${definition.name} blood result`} /></td>
                              <td><input value={result.unit} onChange={(event) => updateBloodTest(definition.id, "unit", event.target.value)} aria-label={`${definition.name} blood unit`} /></td>
                              <td><textarea value={result.referenceRange} onChange={(event) => updateBloodTest(definition.id, "referenceRange", event.target.value)} aria-label={`${definition.name} laboratory reference`} /></td>
                              <td><input value={result.specimen || definition.defaultSpecimen} onChange={(event) => updateBloodTest(definition.id, "specimen", event.target.value)} aria-label={`${definition.name} specimen`} /></td>
                              <td className="blood-test-detail-cell">
                                <input value={result.method} onChange={(event) => updateBloodTest(definition.id, "method", event.target.value)} placeholder="Method" aria-label={`${definition.name} method`} />
                                <textarea value={result.note} onChange={(event) => updateBloodTest(definition.id, "note", event.target.value)} placeholder="Laboratory note" aria-label={`${definition.name} note`} />
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </details>
              );
            })}
          </details>
        </div>

        <div className="entry-tools">
          <label className="search-field">
            <span aria-hidden="true">⌕</span>
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search all metabolites and aliases"
              aria-label="Search metabolites"
            />
          </label>
          <label className="entered-toggle">
            <input
              type="checkbox"
              checked={enteredOnly}
              onChange={(event) => setEnteredOnly(event.target.checked)}
            />
            Entered only
          </label>
        </div>

        <div className="category-strip" aria-label="Metabolite categories">
          {CATEGORY_ORDER.map((item) => (
            <button
              key={item}
              className={category === item && !query ? "active" : ""}
              onClick={() => {
                setCategory(item);
                setQuery("");
              }}
            >
              {item}
            </button>
          ))}
        </div>

        <div className="non-detect-note">
          <span>ND</span>
          <p>
            If the examination could not detect a substance, select{" "}
            <strong>Not detected</strong>. It is stored as a distinct result,
            not as zero, and is excluded from bottleneck calculations.
          </p>
          <a
            href={EVIDENCE_LINKS.detectionLimits}
            target="_blank"
            rel="noreferrer"
          >
            Detection-limit explanation ↗
          </a>
        </div>

        <div className="measurement-table-wrap">
          <table className="measurement-table">
            <thead>
              <tr>
                <th>Metabolite</th>
                <th>Result</th>
                <th>Unit</th>
                <th>Lab range</th>
                <th>Doctor target</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((definition) => {
                const measurement =
                  normalizeMeasurement(
                    dataset.measurements[definition.id] ?? EMPTY_MEASUREMENT,
                  );
                const labStatus = measurementStatus(measurement, "lab");
                const doctorStatus = measurementStatus(
                  measurement,
                  "doctor",
                );
                return (
                  <tr key={definition.id}>
                    <th scope="row">
                      <div className="metabolite-name-row">
                        <strong>{definition.name}</strong>
                        <MetaboliteTooltip definition={definition} />
                      </div>
                      {definition.note && <small>{definition.note}</small>}
                    </th>
                    <td className="result-cell">
                      <input
                        inputMode="decimal"
                        value={measurement.value}
                        disabled={measurement.detectionState !== "measured"}
                        onChange={(event) =>
                          updateMeasurement(
                            definition.id,
                            "value",
                            event.target.value,
                          )
                        }
                        onBlur={(event) =>
                          updateMeasurement(
                            definition.id,
                            "value",
                            normalizeDecimal(event.target.value),
                          )
                        }
                        aria-label={`${definition.name} result`}
                      />
                      <label className="detection-state-field">
                        Result state
                        <select
                          value={measurement.detectionState ?? (measurement.notDetected ? "not-detected" : "measured")}
                          onChange={(event) => updateDetection(definition.id, event.target.value as DetectionState)}
                          aria-label={`${definition.name} result state`}
                        >
                          <option value="measured">Measured value</option>
                          <option value="not-tested">Not tested</option>
                          <option value="not-detected">Not detected</option>
                          <option value="below-detection-limit">Below detection limit</option>
                          <option value="below-quantification-limit">Below quantification limit</option>
                          <option value="present-not-quantifiable">Present, not quantifiable</option>
                          <option value="above-reportable-range">Above reportable range</option>
                        </select>
                      </label>
                      {measurement.detectionState && !["measured", "not-tested"].includes(measurement.detectionState) && (
                        <input
                          className="detection-limit-input"
                          inputMode="decimal"
                          value={measurement.detectionLimit ?? ""}
                          onChange={(event) => updateMeasurement(definition.id, "detectionLimit", event.target.value)}
                          onBlur={(event) => updateMeasurement(definition.id, "detectionLimit", normalizeDecimal(event.target.value))}
                          placeholder="Reported limit, if given"
                          aria-label={`${definition.name} reported detection or quantification limit`}
                        />
                      )}
                    </td>
                    <td>
                      <input
                        value={measurement.unit}
                        onChange={(event) =>
                          updateMeasurement(
                            definition.id,
                            "unit",
                            event.target.value,
                          )
                        }
                        placeholder={definition.unitHint ?? "unit"}
                        aria-label={`${definition.name} unit`}
                      />
                    </td>
                    <td>
                      <div className="range-inputs">
                        <input
                          inputMode="decimal"
                          value={measurement.low}
                          onChange={(event) =>
                            updateMeasurement(
                              definition.id,
                              "low",
                              event.target.value,
                            )
                          }
                          onBlur={(event) =>
                            updateMeasurement(
                              definition.id,
                              "low",
                              normalizeDecimal(event.target.value),
                            )
                          }
                          placeholder="low"
                          aria-label={`${definition.name} reference low`}
                        />
                        <span>–</span>
                        <input
                          inputMode="decimal"
                          value={measurement.high}
                          onChange={(event) =>
                            updateMeasurement(
                              definition.id,
                              "high",
                              event.target.value,
                            )
                          }
                          onBlur={(event) =>
                            updateMeasurement(
                              definition.id,
                              "high",
                              normalizeDecimal(event.target.value),
                            )
                          }
                          placeholder="high"
                          aria-label={`${definition.name} reference high`}
                        />
                      </div>
                    </td>
                    <td>
                      <div className="range-inputs">
                        <input
                          inputMode="decimal"
                          value={measurement.doctorLow ?? ""}
                          onChange={(event) =>
                            updateMeasurement(
                              definition.id,
                              "doctorLow",
                              event.target.value,
                            )
                          }
                          onBlur={(event) =>
                            updateMeasurement(
                              definition.id,
                              "doctorLow",
                              normalizeDecimal(event.target.value),
                            )
                          }
                          placeholder="low"
                          aria-label={`${definition.name} doctor target low`}
                        />
                        <span>–</span>
                        <input
                          inputMode="decimal"
                          value={measurement.doctorHigh ?? ""}
                          onChange={(event) =>
                            updateMeasurement(
                              definition.id,
                              "doctorHigh",
                              event.target.value,
                            )
                          }
                          onBlur={(event) =>
                            updateMeasurement(
                              definition.id,
                              "doctorHigh",
                              normalizeDecimal(event.target.value),
                            )
                          }
                          placeholder="high"
                          aria-label={`${definition.name} doctor target high`}
                        />
                      </div>
                    </td>
                    <td>
                      <div className="dual-status">
                        <span className={`table-status status-${labStatus}`}>
                          Lab · {STATUS_COPY[labStatus].label}
                        </span>
                        <span
                          className={`table-status status-${doctorStatus}`}
                        >
                          Doctor · {STATUS_COPY[doctorStatus].label}
                        </span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {!visible.length && (
            <div className="empty-table">
              No metabolites match this view.
            </div>
          )}
        </div>

        <label className="notes-field">
          Context notes
          <textarea
            value={dataset.notes}
            onChange={(event) =>
              onChange({ ...dataset, notes: event.target.value })
            }
            placeholder="Optional: fasting status, sample type, symptoms or clinician notes. Avoid identifiers you do not need."
          />
        </label>

        </fieldset>
        <footer className="drawer-footer">
          <p>
            {enteredMeasurementCount(dataset.measurements)} of{" "}
            {METABOLITES.length} measurements entered
          </p>
          <div>
            <button className="button secondary" onClick={onClose} disabled={saving}>
              Review cycle
            </button>
            <button
              className="button primary"
              onClick={onSave}
              disabled={saving}
            >
              {saving ? "Saving…" : "Save as new examination"}
            </button>
            {dataset.id && onCorrect && <button className="button secondary" onClick={onCorrect} disabled={saving}>Correct existing examination</button>}
          </div>
          <p>Saving as new requires a unique name and leaves the original unchanged. Correcting keeps the same record and preserves its previous version in history.</p>
        </footer>
      </section>
    </ModalDrawer>
  );
}

function DatasetDrawer({
  open,
  datasets,
  onClose,
  onLoad,
  onTemplate,
  onDelete,
  onExport,
  onExportDataset,
}: {
  open: boolean;
  datasets: DatasetPayload[];
  onClose: () => void;
  onLoad: (dataset: DatasetPayload) => void;
  onTemplate: (dataset: DatasetPayload) => void;
  onDelete: (dataset: DatasetPayload) => void;
  onExport: () => void;
  onExportDataset: (dataset: DatasetPayload) => void;
}) {
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [historyId, setHistoryId] = useState<string | null>(null);
  const [history, setHistory] = useState<DatasetPayload[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const historyRequest = useRef(createLatestRequest());
  useEffect(() => {
    if (!open) {
      historyRequest.current.cancel();
      setHistoryId(null);
      setHistory([]);
      setHistoryLoading(false);
    }
    return () => historyRequest.current.cancel();
  }, [open]);
  const [datasetQuery, setDatasetQuery] = useState("");
  const [datasetSort, setDatasetSort] = useState<"newest" | "oldest" | "name">("newest");
  const visibleDatasets = useMemo(() => {
    const query = datasetQuery.trim().toLocaleLowerCase();
    return datasets
      .filter((dataset) =>
        !query || [
          dataset.name,
          dataset.sampleDate,
          formattedDate(dataset.sampleDate),
          dataset.labName,
          dataset.sampleContext?.laboratoryMethod,
        ].filter(Boolean).some((value) => value!.toLocaleLowerCase().includes(query)),
      )
      .sort((left, right) => {
        if (datasetSort === "name") return left.name.localeCompare(right.name);
        if (!validSampleDate(left.sampleDate) && !validSampleDate(right.sampleDate)) return left.name.localeCompare(right.name);
        if (!validSampleDate(left.sampleDate)) return 1;
        if (!validSampleDate(right.sampleDate)) return -1;
        return datasetSort === "newest"
          ? right.sampleDate.localeCompare(left.sampleDate)
          : left.sampleDate.localeCompare(right.sampleDate);
      });
  }, [datasetQuery, datasetSort, datasets]);
  if (!open) return null;

  async function toggleHistory(dataset: DatasetPayload) {
    const isCurrent = historyRequest.current.begin();
    if (historyId === dataset.id) { setHistoryId(null); return; }
    if (!dataset.id) return;
    setHistoryId(dataset.id);
    setHistory([]);
    setHistoryLoading(true);
    try {
      const response = await fetch(`/api/datasets/${dataset.id}/history`);
      const payload = await response.json() as { revisions?: DatasetPayload[] };
      if (isCurrent()) setHistory(response.ok ? payload.revisions ?? [] : []);
    } catch { if (isCurrent()) setHistory([]); }
    finally { if (isCurrent()) setHistoryLoading(false); }
  }

  return (
    <ModalDrawer labelledBy="saved-title" onClose={onClose}>
      <section
        className="saved-drawer"
      >
        <header className="drawer-header">
          <div>
            <span className="section-kicker">Dataset library</span>
            <h2 id="saved-title">Saved measurements</h2>
            <p>Load an earlier sample to revisit or compare its cycle pattern.</p>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close">
            ×
          </button>
        </header>

        {!!datasets.length && (
          <div className="saved-library-tools">
            <label>
              <span>Find an examination</span>
              <input
                type="search"
                value={datasetQuery}
                onChange={(event) => setDatasetQuery(event.target.value)}
                placeholder="Name, date, laboratory or method"
                autoComplete="off"
              />
            </label>
            <label>
              <span>Sort saved examinations</span>
              <select value={datasetSort} onChange={(event) => setDatasetSort(event.target.value as typeof datasetSort)}>
                <option value="newest">Newest first</option>
                <option value="oldest">Oldest first</option>
                <option value="name">Name A–Z</option>
              </select>
            </label>
            <small aria-live="polite">{visibleDatasets.length} of {datasets.length} shown</small>
          </div>
        )}

        <div className="saved-list">
          {visibleDatasets.map((dataset) => (
            <article className="saved-item" key={dataset.id}>
              <div className="saved-item-main">
                <span>{formattedDate(dataset.sampleDate)}</span>
                <h3 data-no-translate>{dataset.name}</h3>
                <p>
                  {dataset.labName || "Laboratory not noted"} ·{" "}
                  {enteredMeasurementCount(dataset.measurements)} results
                </p>
              </div>
              <div className="saved-item-actions">
                {dataset.id && <a className="button secondary" href={`/examinations/${encodeURIComponent(dataset.id)}/plan`}>Doctor’s plan & response</a>}
                <button
                  className="button secondary"
                  onClick={() => onLoad(dataset)}
                >
                  Load
                </button>
                <button
                  className="button secondary"
                  onClick={() => onTemplate(dataset)}
                >
                  Use as template
                </button>
                <button className="button secondary" onClick={() => onExportDataset(dataset)}>
                  Export CSV
                </button>
                {!!dataset.revisionCount && (
                  <button className="text-button" onClick={() => void toggleHistory(dataset)} aria-expanded={historyId === dataset.id}>
                    History ({dataset.revisionCount})
                  </button>
                )}
                {deleteId === dataset.id ? (
                  <>
                    <button
                      className="button danger"
                      onClick={() => {
                        onDelete(dataset);
                        setDeleteId(null);
                      }}
                    >
                      Confirm delete
                    </button>
                    <button
                      className="text-button"
                      onClick={() => setDeleteId(null)}
                    >
                      Cancel
                    </button>
                  </>
                ) : (
                  <button
                    className="text-button danger-text"
                    onClick={() => setDeleteId(dataset.id ?? null)}
                  >
                    Delete
                  </button>
                )}
              </div>
              {historyId === dataset.id && (
                <div className="revision-list">
                  {historyLoading ? <p>Loading earlier versions…</p> : history.map((revision, index) => (
                    <button key={`${revision.updatedAt}-${index}`} onClick={() => onLoad({ ...revision, revisionCount: dataset.revisionCount })}>
                      <span>Version {dataset.revisionCount! - index}</span>
                      <strong>{formattedDate(revision.updatedAt ?? "")}</strong>
                      <small>Load this version to review or restore it</small>
                    </button>
                  ))}
                  {!historyLoading && !history.length && <p>No earlier versions were found.</p>}
                </div>
              )}
            </article>
          ))}
          {!datasets.length && (
            <div className="saved-empty">
              <span aria-hidden="true">◎</span>
              <h3>No saved datasets yet</h3>
              <p>
                Enter results, include the laboratory ranges, and save the
                sample here.
              </p>
            </div>
          )}
          {!!datasets.length && !visibleDatasets.length && (
            <div className="saved-empty saved-no-results">
              <span aria-hidden="true">⌕</span>
              <h3>No examinations match</h3>
              <p>Try another name, date, laboratory, or method.</p>
              <button className="button secondary compact" type="button" onClick={() => setDatasetQuery("")}>
                Clear search
              </button>
            </div>
          )}
        </div>
        <footer className="privacy-footer">
          <span aria-hidden="true">◉</span>
          <p>
            Datasets are stored in this private app and separated by signed-in
            account.
          </p>
          <button className="button secondary compact" onClick={onExport} disabled={!datasets.length}>
            Export timeline CSV
          </button>
        </footer>
      </section>
    </ModalDrawer>
  );
}

function ResearchSection() {
  const sources = [
    {
      tag: "Core pathway",
      title: "Human citric acid cycle",
      source: "Reactome",
      href: EVIDENCE_LINKS.tca,
    },
    {
      tag: "Fuel route",
      title: "Mitochondrial fatty-acid β-oxidation",
      source: "Reactome",
      href: EVIDENCE_LINKS.betaOxidation,
    },
    {
      tag: "Laboratory practice",
      title: "Organic-acid analysis technical standard",
      source: "ACMG · PubMed",
      href: EVIDENCE_LINKS.organicAcids,
    },
    {
      tag: "Nutrition",
      title: "Thiamin food sources and safety",
      source: "NIH Office of Dietary Supplements",
      href: EVIDENCE_LINKS.thiamin,
    },
  ];

  return (
    <section className="research-section" id="evidence">
      <div className="section-heading-row">
        <div>
          <span className="section-kicker">Evidence shelf</span>
          <h2>Trace every claim to its source.</h2>
        </div>
        <p>
          Pathway chemistry uses curated human reactions. Laboratory pattern
          interpretation stays deliberately conservative.
        </p>
      </div>
      <div className="source-grid">
        {sources.map((source) => (
          <a
            className="source-card"
            href={source.href}
            target="_blank"
            rel="noreferrer"
            key={source.title}
          >
            <span>{source.tag}</span>
            <h3>{source.title}</h3>
            <p>{source.source}</p>
            <b aria-hidden="true">↗</b>
          </a>
        ))}
      </div>
    </section>
  );
}

type ImportProfile = {
  id: string;
  name: string;
  headerSignature: string;
  mapping: CsvColumnMapping;
};

function CsvImportDialog({ open, onClose, onImported }: {
  open: boolean;
  onClose: () => void;
  onImported: (result: CsvImportResult) => void;
}) {
  const [file, setFile] = useState<File | null>(null);
  const fileRequest = useRef(createLatestRequest());
  useEffect(() => {
    if (!open) fileRequest.current.cancel();
    return () => fileRequest.current.cancel();
  }, [open]);
  const [fileText, setFileText] = useState("");
  const [inspection, setInspection] = useState<CsvInspection | null>(null);
  const [mapping, setMapping] = useState<CsvColumnMapping>({});
  const [profiles, setProfiles] = useState<ImportProfile[]>([]);
  const [profileName, setProfileName] = useState("");
  const [selectedProfileId, setSelectedProfileId] = useState("");
  const [saveProfile, setSaveProfile] = useState(false);
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);

  useEffect(() => {
    if (!open) return;
    void fetch("/api/import-profiles")
      .then((response) => response.json() as Promise<{ profiles?: ImportProfile[] }>)
      .then((payload: { profiles?: ImportProfile[] }) => setProfiles(payload.profiles ?? []))
      .catch(() => setProfiles([]));
  }, [open]);

  if (!open) return null;

  async function chooseFile(nextFile?: File) {
    const isCurrent = fileRequest.current.begin();
    setFile(null);
    setFileText("");
    setInspection(null);
    setMapping({});
    setSelectedProfileId("");
    setProfileName("");
    setSaveProfile(false);
    setError("");
    if (!nextFile) return;
    if (nextFile.size > 5_000_000) {
      setError("That CSV is larger than 5 MB. Please choose a smaller file.");
      return;
    }
    try {
      const text = await nextFile.text();
      if (!isCurrent()) return;
      const nextInspection = inspectDatasetCsv(text);
      const matched = profiles.find((profile) => profile.headerSignature === nextInspection.signature);
      setFile(nextFile);
      setFileText(text);
      setInspection(nextInspection);
      setMapping(matched?.mapping ?? nextInspection.mapping);
      setSelectedProfileId(matched?.id ?? "");
      setProfileName(matched?.name ?? nextFile.name.replace(/\.csv$/i, ""));
      setSaveProfile(!matched);
      setError("");
    } catch (reason) {
      if (isCurrent()) setError(reason instanceof Error ? reason.message : "The selected CSV could not be inspected.");
    }
  }

  function applyProfile(id: string) {
    setSelectedProfileId(id);
    const profile = profiles.find((item) => item.id === id);
    setMapping(profile?.mapping ?? inspection?.mapping ?? {});
    if (profile) setProfileName(profile.name);
  }

  async function deleteProfile(id: string) {
    const response = await fetch(`/api/import-profiles/${id}`, { method: "DELETE" });
    if (!response.ok) return;
    setProfiles((items) => items.filter((item) => item.id !== id));
    if (selectedProfileId === id) applyProfile("");
  }

  async function completeImport() {
    if (!file || !inspection) return;
    setWorking(true);
    setError("");
    try {
      const result = importDatasetCsv(fileText, file.name, mapping);
      if (saveProfile && profileName.trim()) {
        const response = await fetch("/api/import-profiles", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ name: profileName, headerSignature: inspection.signature, mapping }),
        });
        if (!response.ok) {
          const payload = await response.json() as { error?: string };
          throw new Error(payload.error || "The import profile could not be saved.");
        }
      }
      onImported(result);
      onClose();
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "The selected CSV could not be imported.");
    } finally {
      setWorking(false);
    }
  }

  return (
    <ModalDrawer labelledBy="import-title" onClose={onClose}>
      <section className="import-drawer">
        <header className="drawer-header">
          <div>
            <span className="section-kicker">Reusable laboratory layouts</span>
            <h2 id="import-title">Import a CSV</h2>
            <p>Import one examination per file. Review the column assignments once, then save them for the next export from the same laboratory.</p>
          </div>
          <button className="icon-button" onClick={onClose} aria-label="Close CSV import">×</button>
        </header>
        <div className="import-drawer-body">
          <label className="import-file-picker">
            <strong>{file ? file.name : "Choose a laboratory CSV"}</strong>
            <span>{file ? `${inspection?.headers.length ?? 0} columns found` : "Up to 5 MB · comma, semicolon or tab separated"}</span>
            <input type="file" accept=".csv,text/csv" disabled={working} onChange={(event) => void chooseFile(event.target.files?.[0])} />
          </label>

          {!!profiles.length && (
            <div className="import-profile-row">
              <label>Saved profile
                <select value={selectedProfileId} onChange={(event) => applyProfile(event.target.value)}>
                  <option value="">Automatic detection</option>
                  {profiles.map((profile) => <option key={profile.id} value={profile.id}>{profile.name}</option>)}
                </select>
              </label>
              {selectedProfileId && <button className="text-button danger-text" onClick={() => void deleteProfile(selectedProfileId)}>Delete profile</button>}
            </div>
          )}

          {inspection && (
            <>
              <div className="column-mapping-grid">
                {CSV_COLUMN_FIELDS.map(({ field, label }) => (
                  <label key={field}>{label}
                    <select value={mapping[field] ?? ""} onChange={(event) => setMapping((current) => ({ ...current, [field]: event.target.value || null }))}>
                      <option value="">Not present</option>
                      {inspection.headers.map((header, index) => <option key={`${header}-${index}`} value={header}>{header || `Column ${index + 1}`}</option>)}
                    </select>
                  </label>
                ))}
              </div>
              <label className="save-profile-toggle">
                <input type="checkbox" checked={saveProfile} onChange={(event) => setSaveProfile(event.target.checked)} />
                <span>Save these assignments as a private laboratory profile</span>
              </label>
              {saveProfile && (
                <label className="profile-name-field">Profile name
                  <input value={profileName} maxLength={120} onChange={(event) => setProfileName(event.target.value)} placeholder="e.g. Organic acids export" />
                </label>
              )}
            </>
          )}
          {error && <p className="import-error" role="alert">{error}</p>}
        </div>
        <footer className="drawer-footer">
          <p>Complete timeline exports are not merged, and duplicate recognised metabolite rows are stopped for review. Imported values remain editable before you save.</p>
          <div>
            <button className="button secondary" onClick={onClose}>Cancel</button>
            <button className="button primary" disabled={!inspection || working} onClick={() => void completeImport()}>{working ? "Importing…" : "Import and review"}</button>
          </div>
        </footer>
      </section>
    </ModalDrawer>
  );
}

export default function KrebsExplorer() {
  const { language } = useLanguage();
  const [activeRoute, setActiveRoute] =
    useState<FuelRoute>("carbohydrate");
  const [activeStepId, setActiveStepId] = useState(
    "isocitrate-dehydrogenase",
  );
  const [dataset, setDataset] = useState<DatasetPayload>(() =>
    datasetCopy(DEMO_DATASET),
  );
  const [datasets, setDatasets] = useState<DatasetPayload[]>([]);
  const [datasetLoadStatus, setDatasetLoadStatus] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [datasetLoadError, setDatasetLoadError] = useState("");
  const [skippedImportAnalytes, setSkippedImportAnalytes] = useState<string[]>([]);
  const [entryOpen, setEntryOpen] = useState(false);
  const [savedOpen, setSavedOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const saveInFlight = useRef(false);
  const [isDemo, setIsDemo] = useState(true);
  const [notice, setNotice] = useState("");
  const [rangeBasis, setRangeBasis] = useState<RangeBasis>("lab");
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [importOpen, setImportOpen] = useState(false);
  const [hasDraft, setHasDraft] = useState(false);
  const [draftLabel, setDraftLabel] = useState('');

  const summary = useMemo(
    () => summarizeCycle(dataset.measurements, rangeBasis),
    [dataset.measurements, rangeBasis],
  );
  const entered = enteredMeasurementCount(dataset.measurements);
  const missingRanges = Object.values(dataset.measurements).filter(
    (measurement) =>
      measurementStatus(measurement, rangeBasis) === "unscored",
  ).length;

  useEffect(() => {
    void refreshDatasets();
    const timer = window.setTimeout(() => {
      try { setHasDraft(Boolean(window.localStorage.getItem("mitotrace-examination-draft"))); } catch { /* Draft recovery is optional. */ }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const check = () => {
      try {
        const raw = window.localStorage.getItem('mitotrace-examination-draft');
        const draft = readExaminationDraft(raw);
        setDraftLabel(draft ? `${draft.dataset.name || 'Untitled'} · ${draft.savedAt && Number.isFinite(Date.parse(draft.savedAt)) ? new Date(draft.savedAt).toLocaleString(language === 'el' ? 'el-GR' : 'en-GB') : (language === 'el' ? 'Δεν καταγράφηκε ώρα' : 'Time not recorded')}` : '');
        setHasDraft(Boolean(raw) && (!draft || datasetLoadStatus !== 'ready' || draftHasChanges(draft, datasets)));
      } catch { /* Keep recovery optional when device storage is unavailable. */ }
    };
    check();
    window.addEventListener('storage', check);
    return () => window.removeEventListener('storage', check);
  }, [datasets, dataset, datasetLoadStatus, language]);

  useEffect(() => {
    let preferredTheme: "light" | "dark" = window.matchMedia(
      "(prefers-color-scheme: dark)",
    ).matches
      ? "dark"
      : "light";
    try {
      const savedTheme = window.localStorage.getItem("mitotrace-theme");
      if (savedTheme === "light" || savedTheme === "dark") {
        preferredTheme = savedTheme;
      }
    } catch {
      // Theme selection still works when browser storage is unavailable.
    }
    const timer = window.setTimeout(() => {
      setTheme(preferredTheme);
      document.documentElement.dataset.theme = preferredTheme;
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function toggleTheme() {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);
    document.documentElement.dataset.theme = nextTheme;
    try {
      window.localStorage.setItem("mitotrace-theme", nextTheme);
    } catch {
      // Keep the current session themed even if the preference cannot be saved.
    }
  }

  async function refreshDatasets() {
    setDatasetLoadStatus("loading");
    setDatasetLoadError("");
    try {
      const result = await collectDatasetPages<DatasetPayload>(async (offset) => {
        const response = await fetch(`/api/datasets?limit=100&offset=${offset}`);
        const payload = (await response.json()) as {
          datasets?: DatasetPayload[];
          error?: string;
          nextOffset?: number | null;
          totalCount?: number;
        };
        if (!response.ok) {
          throw new Error(payload.error || "The private examination library could not be reached.");
        }
        return {
          datasets: payload.datasets ?? [],
          nextOffset: payload.nextOffset ?? null,
          totalCount: payload.totalCount ?? payload.datasets?.length ?? 0,
        };
      });
      setDatasets(result.datasets.map(datasetCopy));
      setDatasetLoadStatus("ready");
    } catch (error) {
      setDatasetLoadStatus("error");
      setDatasetLoadError(
        error instanceof Error
          ? error.message
          : "The private examination library could not be reached.",
      );
    }
  }

  async function saveDataset(mode: 'new' | 'correct' = 'new') {
    if (saveInFlight.current) return;
    const correcting = mode === 'correct' && Boolean(dataset.id);
    if (!dataset.name.trim()) {
      setNotice("Give the dataset a name before saving.");
      setEntryOpen(true);
      return;
    }
    const measurementIssues = [...measurementValidationIssues(dataset.measurements), ...examinationValidationIssues(dataset)];
    if (measurementIssues.length) {
      const shown = measurementIssues.slice(0, 4).join(" ");
      const remaining = measurementIssues.length - 4;
      setNotice(
        `Correct the measurement fields before saving. ${shown}${remaining > 0 ? ` ${remaining} more issue${remaining === 1 ? "" : "s"}.` : ""} Decimal points or commas are accepted.`,
      );
      setEntryOpen(true);
      return;
    }
    if (datasets.some(item => (!correcting || item.id !== dataset.id) && datasetNameKey(item.name) === datasetNameKey(dataset.name))) {
      setNotice(DUPLICATE_DATASET_NAME);
      return;
    }
    if (correcting && !window.confirm(language === 'el'
      ? `Διόρθωση της υπάρχουσας εξέτασης «${dataset.name}»; Θα ενημερωθεί η ίδια εγγραφή. Η προηγούμενη έκδοση θα διατηρηθεί στο ιστορικό. Για νέα επίσκεψη, επιλέξτε Ακύρωση και Αποθήκευση ως νέα εξέταση.`
      : `Correct the existing examination “${dataset.name}”? This updates the same record and keeps the previous version in history. For a new visit, choose Cancel and Save as new examination.`)) return;
    let draftBeforeSave: string | null = null;
    try { draftBeforeSave = window.localStorage.getItem('mitotrace-examination-draft'); } catch { /* Optional recovery. */ }
    saveInFlight.current = true;
    setSaving(true);
    setNotice("");
    try {
      const storageDataset = {
        ...dataset,
        id: correcting ? dataset.id : undefined,
        revisionCount: correcting ? dataset.revisionCount : undefined,
        measurements: normalizeMeasurementsForStorage(dataset.measurements),
      };
      const response = await fetch(
        correcting ? `/api/datasets/${dataset.id}` : "/api/datasets",
        {
          method: correcting ? "PUT" : "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(storageDataset),
        },
      );
      const payload = (await response.json()) as {
        dataset?: DatasetPayload;
        error?: string;
      };
      if (!response.ok) throw new Error(payload.error || "Save failed.");

      setDataset(datasetCopy(payload.dataset ?? storageDataset));
      setSkippedImportAnalytes([]);
      setIsDemo(false);
      setEntryOpen(false);
      setNotice(correcting ? "Dataset updated." : "Dataset saved privately.");
      try {
        if (window.localStorage.getItem('mitotrace-examination-draft') === draftBeforeSave) {
          window.localStorage.removeItem('mitotrace-examination-draft'); setHasDraft(false);
        }
      } catch { /* Saved server-side successfully. */ }
      await refreshDatasets();
    } catch (error) {
      setNotice(
        error instanceof Error
          ? error.message
          : "The dataset could not be saved.",
      );
    } finally {
      saveInFlight.current = false;
      setSaving(false);
    }
  }

  async function deleteDataset(item: DatasetPayload) {
    if (!item.id) return;
    try {
      const response = await fetch(`/api/datasets/${item.id}`, {
        method: "DELETE",
      });
      if (!response.ok) throw new Error();
      if (dataset.id === item.id) {
        setDataset(datasetCopy(EMPTY_DATASET));
        setIsDemo(false);
      }
      setNotice("Dataset deleted.");
      await refreshDatasets();
    } catch {
      setNotice("The dataset could not be deleted.");
    }
  }

  function newDataset() {
    if (!mayReplaceDraft(EMPTY_DATASET)) return;
    persistDraft(EMPTY_DATASET);
    setSkippedImportAnalytes([]);
    setDataset(datasetCopy(EMPTY_DATASET));
    setIsDemo(false);
    setNotice("");
    setEntryOpen(true);
  }

  function mayReplaceDraft(next: DatasetPayload) {
    try {
      const raw = window.localStorage.getItem('mitotrace-examination-draft');
      const draft = readExaminationDraft(raw);
      const name = draft?.dataset.name || (language === 'el' ? 'Χωρίς όνομα' : 'Untitled');
      const when = draft?.savedAt && Number.isFinite(Date.parse(draft.savedAt)) ? new Date(draft.savedAt).toLocaleString(language === 'el' ? 'el-GR' : 'en-GB') : (language === 'el' ? 'Δεν καταγράφηκε ώρα' : 'Time not recorded');
      return canReplaceDraft(raw, next, () => window.confirm(language === 'el'
        ? `Υπάρχει πρόχειρο «${name}» (${when}). Περιέχει μη αποθηκευμένες αλλαγές ή δεν έχει επαληθευτεί με την αποθηκευμένη εξέταση. Να αντικατασταθεί; Επιλέξτε Ακύρωση και Συνέχιση προχείρου για ανάκτηση.`
        : `Draft “${name}” (${when}) contains unsaved changes or has not been verified against the saved examination. Replace it? Choose Cancel, then Resume draft to recover it.`), datasetLoadStatus === 'ready' ? datasets : undefined);
    } catch { return true; }
  }

  function persistDraft(next: DatasetPayload) {
    if (persistExaminationDraft(() => window.localStorage, next)) setHasDraft(true);
  }

  function updateExamination(next: DatasetPayload) {
    if (saveInFlight.current || (isDemo && !mayReplaceDraft(next))) return;
    persistDraft(next);
    setDataset(next);
    setIsDemo(false);
  }

  function openEditor() {
    if (!isDemo && !mayReplaceDraft(dataset)) return;
    setEntryOpen(true);
  }

  function startFromLatest() {
    const latest = datasets.filter((item) => validSampleDate(item.sampleDate)).sort((left, right) => right.sampleDate.localeCompare(left.sampleDate))[0];
    if (!latest) return newDataset();
    startFromDataset(latest);
  }

  function startFromDataset(source: DatasetPayload) {
    if (!mayReplaceDraft(EMPTY_DATASET)) return;
    const measurements = Object.fromEntries(Object.entries(source.measurements).map(([id, measurement]) => [id, {
      ...EMPTY_MEASUREMENT,
      unit: measurement.unit,
      low: measurement.low,
      high: measurement.high,
      doctorLow: measurement.doctorLow ?? "",
      doctorHigh: measurement.doctorHigh ?? "",
    }]));
    setDataset(datasetCopy({
      ...EMPTY_DATASET,
      name: `Follow-up · ${source.name}`.slice(0, 120),
      labName: source.labName,
      sampleContext: {
        ...EMPTY_SAMPLE_CONTEXT,
        specimenType: source.sampleContext?.specimenType ?? "",
        laboratoryMethod: source.sampleContext?.laboratoryMethod ?? "",
        collectionKind: source.sampleContext?.collectionKind ?? "",
        urineNormalization: source.sampleContext?.urineNormalization ?? "",
      },
      measurements,
    }));
    setSkippedImportAnalytes([]);
    setIsDemo(false);
    setSavedOpen(false);
    setNotice(`Created a new unsaved examination from “${source.name}”. Laboratory details, units and ranges were carried forward; results and visit-specific context are blank.`);
    setEntryOpen(true);
  }

  function resumeDraft() {
    try {
      const raw = window.localStorage.getItem("mitotrace-examination-draft");
      if (!raw) return;
      const draft = readExaminationDraft(raw);
      if (!draft) throw new Error('Invalid draft');
      setDataset(datasetCopy(draft.dataset));
      setSkippedImportAnalytes([]);
      setIsDemo(false);
      setNotice("Recovered the unsaved examination draft from this device.");
      setEntryOpen(true);
    } catch { setNotice("The saved draft could not be recovered."); }
  }

  const loadDataset = useCallback((item: DatasetPayload, demo = false) => {
    setDataset(datasetCopy(item));
    setSkippedImportAnalytes([]);
    setIsDemo(demo);
    setSavedOpen(false);
    setNotice(`Loaded “${item.name}”.`);
  }, []);

  function restoreDemo() {
    setDataset(datasetCopy(DEMO_DATASET));
    setSkippedImportAnalytes([]);
    setIsDemo(true);
    setNotice("Illustrative values restored.");
  }

  function acceptCsvImport(result: CsvImportResult) {
    if (!mayReplaceDraft(result.dataset)) return;
    persistDraft(result.dataset);
    setDataset(datasetCopy(result.dataset));
    setSkippedImportAnalytes(result.skippedAnalytes);
    setIsDemo(false);
    setSavedOpen(false);
    setEntryOpen(true);
    const skipped = result.skippedCount
      ? ` ${result.skippedCount} unrecognised row${result.skippedCount === 1 ? " was" : "s were"} skipped; review the names below.`
      : "";
    const context = result.restoredContext
      ? " Examination details and context were also restored; review them before saving."
      : "";
    setNotice(`Imported ${result.importedCount} metabolite result${result.importedCount === 1 ? "" : "s"}.${context} Review everything, then choose Save as new examination.${skipped}`);
  }

  return (
    <main>
      <header className="site-header">
        <div className="header-identity">
        <a className="brand" href="#top" aria-label="MitoTrace home">
          <span className="brand-mark" aria-hidden="true">
            M
          </span>
          <span>
            <strong>MitoTrace</strong>
            <small>Metabolic pathway explorer</small>
          </span>
        </a>
          <LanguageSelector />
        </div>
        <nav aria-label="Main navigation">
          <a href="#timeline">Timeline</a>
          <a href="#cycle">Cycle map</a>
          <a href="#interpretation">Interpretation</a>
          <a href="#food-guide">Food guide</a>
          <a href="#evidence">Evidence</a>
          <a href={language === "el" ? "/user-manual-el.html" : "/user-manual.html"} target="_blank" rel="noreferrer">
            Manual
          </a>
        </nav>
        <div className="header-actions">
          <button
            className="button secondary compact theme-toggle"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
            aria-pressed={theme === "dark"}
          >
            <span className="theme-toggle-icon" aria-hidden="true">
              {theme === "dark" ? "☀" : "☾"}
            </span>
            <span className="theme-toggle-label">
              {theme === "dark" ? "Light" : "Dark"} theme
            </span>
          </button>
          <button
            className="button secondary compact"
            onClick={() => setImportOpen(true)}
          >
            <span aria-hidden="true">↑</span> Import CSV
          </button>
          <button
            className="button secondary compact"
            onClick={() => setSavedOpen(true)}
            aria-busy={datasetLoadStatus === "loading"}
          >
            Saved <span className="count-pill">{datasetLoadStatus === "loading" ? "…" : datasets.length}</span>
          </button>
          {hasDraft && <button className="button secondary compact resume-draft" title={draftLabel} onClick={resumeDraft}>Resume draft</button>}
          {!!datasets.length && <button className="button secondary compact" onClick={startFromLatest}>From latest</button>}
          <button className="button primary compact" onClick={newDataset}>
            <span aria-hidden="true">＋</span> New dataset
          </button>
        </div>
      </header>

      <div id="top" className="hero-shell">
        <section className="hero">
          <div className="hero-copy">
            <span className="hero-eyebrow">
              Personal metabolomics · every four months
            </span>
            <h1>
              See how your pattern
              {" "}
              <br />
              <em>changes over time.</em>
            </h1>
            <p>
              Compare each examination with your baseline, place diet and
              symptoms on the same timeline, and carry a careful, transparent
              review into your next clinical appointment.
            </p>
            <div className="hero-actions">
              <button
                className="button primary large"
                onClick={openEditor}
              >
                Enter measurements <span aria-hidden="true">→</span>
              </button>
              <button className="text-button" onClick={restoreDemo}>
                Replay illustrative data
              </button>
            </div>
            <div className="trust-line">
              <span aria-hidden="true">◉</span>
              Private saved datasets · no advertising · export anytime
            </div>
          </div>

          <div className="hero-preview">
            <div className="preview-topline">
              <div>
                <span>{isDemo ? "Illustrative data" : "Current dataset"}</span>
                <strong data-no-translate>{dataset.name || (language === "el" ? "Σύνολο δεδομένων χωρίς τίτλο" : "Untitled dataset")}</strong>
              </div>
              <span className={isDemo ? "demo-badge" : "private-badge"}>
                {isDemo ? "DEMO" : "PRIVATE"}
              </span>
            </div>
            <div className="mini-cycle" aria-hidden="true">
              <div className="mini-orbit" />
              {[
                ["Citrate", "high"],
                ["Isocitrate", "normal"],
                ["α-KG", "high"],
                ["Succinate", "normal"],
                ["Fumarate", "normal"],
                ["Malate", "normal"],
              ].map(([label, status], index) => (
                <span
                  key={label}
                  className={`mini-node mini-${index} status-${status}`}
                >
                  {label}
                </span>
              ))}
              <strong>
                {summary.bottlenecks.length}
                <small>pattern flags</small>
              </strong>
            </div>
            <div className="preview-footer">
              <span>Animated pathway preview</span>
              <i />
              <span>{entered} results entered</span>
            </div>
          </div>
        </section>
      </div>

      {notice && (
        <div className="notice" role="status">
          {notice}
          <button onClick={() => setNotice("")} aria-label="Dismiss">
            ×
          </button>
        </div>
      )}

      <div className="content-shell">
        {datasetLoadStatus === "error" && (
          <div className="dataset-load-status" role="alert">
            <div>
              <strong>
                {datasets.length
                  ? "Saved examinations could not be refreshed."
                  : "Saved examinations are temporarily unavailable."}
              </strong>
              <span>{datasetLoadError}</span>
            </div>
            <button
              className="button secondary compact"
              type="button"
              onClick={() => void refreshDatasets()}
            >
              Try again
            </button>
          </div>
        )}
        <LongitudinalDashboard
          datasets={datasets}
          current={dataset}
          isDemo={isDemo}
          rangeBasis={rangeBasis}
          onLoad={loadDataset}
          onEdit={openEditor}
          onReviewExamination={(item, demo) => {
            if (!mayReplaceDraft(item)) return;
            loadDataset(item, demo);
            setEntryOpen(true);
          }}
        />

        <FuelSelector
          activeRoute={activeRoute}
          onRouteChange={setActiveRoute}
          measurements={dataset.measurements}
          rangeBasis={rangeBasis}
        />

        <section className="cycle-section" id="cycle">
          <div className="section-heading-row cycle-heading">
            <div>
              <span className="section-kicker">
                Stage 2 · inspect the shared core
              </span>
              <h2>Follow carbon. Watch the hand-offs.</h2>
            </div>
            <div className="cycle-controls">
              <div className="range-basis" aria-label="Comparison range">
                <span>Compare against</span>
                <div>
                  <button
                    className={rangeBasis === "lab" ? "active" : ""}
                    onClick={() => setRangeBasis("lab")}
                  >
                    Lab range
                  </button>
                  <button
                    className={rangeBasis === "doctor" ? "active" : ""}
                    onClick={() => setRangeBasis("doctor")}
                  >
                    Doctor target
                  </button>
                </div>
              </div>
              <div className="dataset-summary">
                <div>
                  <span>Viewing</span>
                  <strong data-no-translate>{dataset.name || (language === "el" ? "Σύνολο δεδομένων χωρίς τίτλο" : "Untitled dataset")}</strong>
                  <small>
                    {formattedDate(dataset.sampleDate)} ·{" "}
                    {dataset.labName || "lab not noted"}
                  </small>
                </div>
                <button
                  className="button secondary compact"
                  onClick={openEditor}
                >
                  Edit values
                </button>
              </div>
            </div>
          </div>

          <StatusLegend rangeBasis={rangeBasis} />

          <div className="cycle-workbench">
            <CycleMap
              measurements={dataset.measurements}
              activeStepId={activeStepId}
              onSelectStep={setActiveStepId}
              rangeBasis={rangeBasis}
            />
            <StepInspector
              stepId={activeStepId}
              measurements={dataset.measurements}
              rangeBasis={rangeBasis}
            />
          </div>
        </section>

        <section className="interpretation-section" id="interpretation">
          <div className="interpretation-copy">
            <span className="section-kicker">Stage 3 · interpret carefully</span>
            <h2>A flag is a question, not an answer.</h2>
            <p>
              Metabolite concentrations reflect production, use, transport,
              kidney handling, collection conditions, diet and medications.
              They do not directly measure mitochondrial reaction speed.
            </p>
            <a
              href={EVIDENCE_LINKS.organicAcids}
              target="_blank"
              rel="noreferrer"
              className="evidence-link"
            >
              Read the ACMG laboratory standard <span aria-hidden="true">↗</span>
            </a>
          </div>

          <div className="interpretation-grid">
            <article>
              <span className="metric-number">
                {summary.highNodes.length.toString().padStart(2, "0")}
              </span>
              <h3>Above-range core values</h3>
              <p>
                These metabolite names appear in red because they exceed the
                selected {rangeBasis === "lab" ? "lab range" : "doctor target"}
                —not because a specific enzyme has been diagnosed.
              </p>
            </article>
            <article>
              <span className="metric-number">
                {summary.bottlenecks.length.toString().padStart(2, "0")}
              </span>
              <h3>Paired pattern flags</h3>
              <p>
                A red transition requires a high measured upstream value and a
                measured downstream value that is not high.
              </p>
            </article>
            <article>
              <span className="metric-number">
                {missingRanges.toString().padStart(2, "0")}
              </span>
              <h3>Values needing a range</h3>
              <p>
                Blue means the app cannot classify the result. Add the
                selected {rangeBasis === "lab" ? "laboratory range" : "doctor target"}
                {" "}before comparing. Grey “not detected” values are kept
                separate from zero and excluded from paired flags.
              </p>
            </article>
          </div>

          <div className="care-banner">
            <div>
              <span aria-hidden="true">!</span>
            </div>
            <p>
              <strong>Before changing food or supplements:</strong> review
              repeated or striking abnormalities with a clinician or
              registered dietitian, especially during pregnancy, kidney or
              liver disease, diabetes, eating disorders, medication use, or
              suspected inherited metabolic disease. Do not start iron,
              manganese or high-dose B vitamins from this screen alone.
            </p>
          </div>
        </section>

          <FoodDiscussionPlanner dataset={dataset} datasets={datasets} rangeBasis={rangeBasis} isDemo={isDemo} />

        <ResearchSection />

        <section className="dataset-callout">
          <div>
            <span className="section-kicker">Build a timeline</span>
            <h2>One panel is a snapshot. Saved panels show the story.</h2>
            <p>
              Store each laboratory result as its own dataset, reload it later,
              export a clean CSV for a clinical conversation, or import that
              CSV again on another visit.
            </p>
          </div>
          <div className="callout-actions">
            <button
              className="button secondary"
              onClick={() => setImportOpen(true)}
            >
              Import CSV
            </button>
            <button
              className="button secondary"
              onClick={() => setSavedOpen(true)}
            >
              Browse saved datasets
            </button>
            <button
              className="button primary"
              onClick={() => exportDataset(dataset)}
              disabled={!entered}
            >
              Export current CSV
            </button>
          </div>
        </section>
      </div>

      <footer className="site-footer">
        <div className="brand footer-brand">
          <span className="brand-mark" aria-hidden="true">
            M
          </span>
          <span>
            <strong>MitoTrace</strong>
            <small>Educational pathway explorer</small>
          </span>
        </div>
        <p>
          Not a diagnostic device. It does not calculate metabolic flux,
          identify deficiencies, or prescribe treatment.
        </p>
        <a href="#top">Back to top ↑</a>
      </footer>

      <MeasurementDrawer
        open={entryOpen}
        dataset={dataset}
        onChange={updateExamination}
        onClose={() => { if (!saveInFlight.current) setEntryOpen(false); }}
        onSave={() => void saveDataset('new')}
        onCorrect={() => void saveDataset('correct')}
        saving={saving}
        notice={notice}
        skippedAnalytes={skippedImportAnalytes}
      />
      <DatasetDrawer
        open={savedOpen}
        datasets={datasets}
        onClose={() => setSavedOpen(false)}
        onLoad={loadDataset}
        onTemplate={startFromDataset}
        onDelete={deleteDataset}
        onExport={() => exportTimeline(datasets)}
        onExportDataset={exportDataset}
      />
      <CsvImportDialog
        open={importOpen}
        onClose={() => setImportOpen(false)}
        onImported={acceptCsvImport}
      />
    </main>
  );
}
