import { getMetaboliteInterpretation } from "./interpretations";
import { historyContextIssues } from "./longitudinal";
import { validSampleDate } from "./examination-validation";
import { displayDate } from "./date-format";
import { buildMarkerCombinationGuide, COMBINATION_COPY, hasOmega3FoodContext } from "./marker-combinations";
import {
  METABOLITES,
  measurementStatus,
  type DatasetPayload,
  type MeasurementStatus,
  type RangeBasis,
} from "./metabolism";

export type FoodGuidanceTier = "food-options" | "context-first";
export type DietaryPattern = "unrestricted" | "pescatarian" | "vegetarian" | "vegan";
export type FoodExclusion = "fish" | "dairy" | "egg" | "tree-nut" | "soy";
export type FoodOption = {
  label: string;
  incompatiblePatterns?: DietaryPattern[];
  contains?: FoodExclusion[];
};
export type FoodHistoryKind =
  | "recurring"
  | "newly-outside"
  | "mixed"
  | "units-mixed"
  | "context-review"
  | "single";

export type FoodHistoryPoint = {
  key: string;
  examinationName: string;
  sampleDate: string;
  valueLabel: string;
  status: Extract<MeasurementStatus, "high" | "normal" | "low">;
};

export type FoodContextCheck = {
  key: string;
  label: string;
  recorded: boolean;
};

export type FoodDiscussionItem = {
  metaboliteId: string;
  metaboliteName: string;
  status: Extract<MeasurementStatus, "high" | "low">;
  valueLabel: string;
  rangeLabel: string;
  historyKind: FoodHistoryKind;
  historySummary: string;
  history: FoodHistoryPoint[];
  contextChecks: FoodContextCheck[];
  tier: FoodGuidanceTier;
  foodOptions: FoodOption[];
  why: string;
  verify: string;
  safety: string;
  evidenceLabel: string;
  evidenceUrl: string;
  supportingEvidence?: Array<{ label: string; url: string }>;
};

type TargetedRule = Omit<
  FoodDiscussionItem,
  | "metaboliteId"
  | "metaboliteName"
  | "status"
  | "valueLabel"
  | "rangeLabel"
  | "historyKind"
  | "historySummary"
  | "history"
  | "contextChecks"
>;

const ODS = {
  vitaminD: "https://ods.od.nih.gov/factsheets/VitaminD-HealthProfessional/",
  folate: "https://ods.od.nih.gov/factsheets/Folate-HealthProfessional/",
  omega3: "https://ods.od.nih.gov/factsheets/Omega3FattyAcids-HealthProfessional/",
  vitaminB12: "https://ods.od.nih.gov/factsheets/VitaminB12-HealthProfessional/",
} as const;

function targetedRule(id: string, status: "high" | "low"): TargetedRule | null {
  if (id === "vitamin-d-25oh" && status === "low") {
    return {
      tier: "food-options",
      foodOptions: [
        {
          label: "Fatty fish such as trout, salmon, tuna or mackerel.",
          incompatiblePatterns: ["vegetarian", "vegan"],
          contains: ["fish"],
        },
        {
          label: "A vitamin-D-fortified milk, plant beverage or breakfast cereal that fits the selected dietary pattern; check the label.",
        },
        {
          label: "Egg yolk can contribute a smaller amount.",
          incompatiblePatterns: ["vegan"],
          contains: ["egg"],
        },
        { label: "UV-exposed mushrooms can provide a variable amount; check the label." },
      ],
      why: "25-hydroxyvitamin D is the standard status marker, but food intake is only one contributor; sun exposure, absorption, liver and kidney handling, body composition and medicines can also matter.",
      verify: "Confirm the unit, laboratory interval, repeated result and clinical context. A clinician should decide whether food alone is sufficient and whether treatment or further testing is needed.",
      safety: "Do not calculate or start a vitamin D supplement dose from MitoTrace. Excess supplemental vitamin D can be harmful.",
      evidenceLabel: "NIH Office of Dietary Supplements · Vitamin D",
      evidenceUrl: ODS.vitaminD,
    };
  }

  if (id === "5-mthf" && status === "low") {
    return {
      tier: "food-options",
      foodOptions: [
        { label: "Dark-green leafy vegetables, asparagus and Brussels sprouts." },
        { label: "Beans, peas and lentils, alongside fruit such as oranges." },
        { label: "Enriched or fortified grain products when they fit the person's dietary pattern." },
      ],
      why: "Food folate supports one-carbon metabolism, but a single 5-MTHF result is not a complete folate assessment and can be influenced by recent intake, method and related nutrients.",
      verify: "Review vitamin B12 status, medicines, alcohol exposure, absorption concerns and pregnancy planning with a qualified clinician.",
      safety: "Do not use high-dose folate to self-treat this value. Large supplemental amounts can complicate recognition of vitamin B12 deficiency.",
      evidenceLabel: "NIH Office of Dietary Supplements · Folate",
      evidenceUrl: ODS.folate,
    };
  }

  if (id === "methylmalonate" && status === "high") {
    return {
      tier: "food-options",
      foodOptions: [
        {
          label: "Fish or shellfish that contain vitamin B12, when suitable.",
          incompatiblePatterns: ["vegetarian", "vegan"],
          contains: ["fish"],
        },
        {
          label: "Meat or poultry that contain vitamin B12, when suitable.",
          incompatiblePatterns: ["pescatarian", "vegetarian", "vegan"],
        },
        {
          label: "Eggs that contain vitamin B12, when suitable.",
          incompatiblePatterns: ["vegan"],
          contains: ["egg"],
        },
        {
          label: "Dairy foods that contain vitamin B12, when suitable.",
          incompatiblePatterns: ["vegan"],
          contains: ["dairy"],
        },
        { label: "Vitamin-B12-fortified foods can be useful in vegan or low-animal-food dietary patterns; check the label." },
      ],
      why: "Methylmalonate can rise with vitamin B12 deficiency, but it is not specific and can also be influenced by kidney function and other clinical factors.",
      verify: "Discuss serum vitamin B12, kidney function, symptoms, medicines such as metformin or acid suppressants, and absorption history before changing intake.",
      safety: "Food options do not replace evaluation of neurological symptoms, anemia, malabsorption or kidney disease. Do not infer a supplement dose from this result.",
      evidenceLabel: "NIH Office of Dietary Supplements · Vitamin B12",
      evidenceUrl: ODS.vitaminB12,
    };
  }

  if (["alpha-linolenate", "epa", "dha"].includes(id) && status === "low") {
    const ala = id === "alpha-linolenate";
    return {
      tier: "food-options",
      foodOptions: ala
        ? [
            { label: "ALA sources such as chia seeds, flaxseed, and canola or soybean oil." },
            { label: "Walnuts are an ALA source.", contains: ["tree-nut"] },
            { label: "Use these as substitutions within the existing eating pattern rather than simply adding extra energy." },
          ]
        : [
            {
              label: "EPA and DHA sources such as salmon, sardines, herring, mackerel or trout.",
              incompatiblePatterns: ["vegetarian", "vegan"],
              contains: ["fish"],
            },
            { label: "For a plant-based pattern, discuss appropriately fortified foods and whether clinician-guided algal products are relevant." },
          ],
      why: ala
        ? "ALA is an essential fatty acid obtained from food."
        : "EPA and DHA occur mainly in fish and seafood; conversion from plant ALA is limited. A laboratory fatty-acid value still depends on specimen type, method and the rest of the fatty-acid pattern.",
      verify: "Confirm specimen type, whether the result is a percentage or concentration, the laboratory interval, dietary pattern, allergy status and relevant medicines.",
      safety: "Do not infer a fish-oil dose from this result. Supplements can interact with medicines and are outside this food discussion guide.",
      evidenceLabel: "NIH Office of Dietary Supplements · Omega-3 fatty acids",
      evidenceUrl: ODS.omega3,
    };
  }

  if (id === "linoleate" && status === "low") {
    return {
      tier: "food-options",
      foodOptions: [
        { label: "Liquid vegetable oils that supply omega-6 fatty acids, such as corn or safflower oil, used as substitutions within the existing eating pattern." },
        { label: "Soybean oil is another omega-6 source when suitable.", contains: ["soy"] },
      ],
      why: "Linoleic acid is an essential omega-6 fatty acid that must be obtained from food. A low reported fatty-acid value is not, by itself, proof of essential-fatty-acid deficiency because specimen type, recent intake, method, the rest of the fatty-acid pattern and clinical context matter.",
      verify: "Confirm specimen type, fasting and collection context, whether the result is a percentage or concentration, the laboratory interval, overall energy and fat intake, and any malabsorption or parenteral-nutrition history.",
      safety: "Do not calculate an oil or supplement dose from this result. Use food substitutions rather than simply adding energy, and seek clinical review if restrictive intake, malabsorption, skin changes or nutrition support is relevant.",
      evidenceLabel: "NIH Office of Dietary Supplements · Essential fatty acids",
      evidenceUrl: ODS.omega3,
      supportingEvidence: [{
        label: "MedlinePlus · Polyunsaturated-fat food sources",
        url: "https://medlineplus.gov/definitions/nutritiondefinitions.html#polyunsaturatedfat",
      }],
    };
  }

  if (id === "oxalate" && status === "high") {
    return {
      tier: "context-first",
      foodOptions: [
        { label: "Do not start a broad low-oxalate diet from this result alone." },
        { label: "If calcium-oxalate stone risk is clinically confirmed, a clinician or renal dietitian may review fluid needs, food calcium, sodium, animal protein and high-oxalate foods together." },
      ],
      why: "Oxalate handling depends on endogenous production, gut absorption, kidney excretion, collection quality and the type of kidney-stone risk; restriction can be inappropriate without that context.",
      verify: "Review specimen type, urine collection, kidney function, stone history and stone composition with a clinician.",
      safety: "Fluid and mineral advice must be individualized in kidney, heart or fluid-balance disorders.",
      evidenceLabel: "NIDDK · Eating, diet and nutrition for kidney stones",
      evidenceUrl: "https://www.niddk.nih.gov/health-information/urologic-diseases/kidney-stones/eating-diet-nutrition",
    };
  }

  if (id === "5-hiaa" && status === "high") {
    return {
      tier: "context-first",
      foodOptions: [
        { label: "Do not make a long-term food restriction from this value." },
        { label: "Before repeat testing, follow the ordering laboratory's exact preparation instructions rather than a generic internet list." },
      ],
      why: "Urinary 5-HIAA can be affected by serotonin-rich foods, caffeine and medicines around collection, so preparation artifacts must be considered before interpretation.",
      verify: "Confirm collection duration, preparation instructions, medicines and supplements with the ordering clinician and laboratory.",
      safety: "Never stop a prescribed medicine for repeat testing unless the prescribing clinician says it is safe.",
      evidenceLabel: "Mayo Clinic Laboratories · 5-HIAA urine test",
      evidenceUrl: "https://www.mayocliniclabs.com/test-catalog/overview/9248",
    };
  }

  return null;
}

function rangeLabel(dataset: DatasetPayload, id: string, basis: RangeBasis) {
  const measurement = dataset.measurements[id];
  const low = basis === "doctor" ? measurement?.doctorLow : measurement?.low;
  const high = basis === "doctor" ? measurement?.doctorHigh : measurement?.high;
  if (low && high) return `${low}–${high}`;
  if (low) return `≥ ${low}`;
  if (high) return `≤ ${high}`;
  return "not recorded";
}

function combinedTimeline(current: DatasetPayload, datasets: DatasetPayload[]) {
  const unique = new Map<string, DatasetPayload>();
  for (const item of datasets) {
    // History ends at the selected examination, never at a future saved visit.
    // Same-day and undated visits cannot establish an earlier/later order.
    if (!validSampleDate(current.sampleDate) || !validSampleDate(item.sampleDate) || item.sampleDate >= current.sampleDate || (current.id && item.id === current.id)) continue;
    unique.set(item.id ? `id:${item.id}` : `visit:${item.name}|${item.sampleDate}`, item);
  }
  unique.set(
    current.id ? `id:${current.id}` : `current:${current.name}|${current.sampleDate}`,
    current,
  );
  return [...unique.values()].sort((left, right) => {
    if (!left.sampleDate && !right.sampleDate) return left.name.localeCompare(right.name);
    if (!left.sampleDate) return 1;
    if (!right.sampleDate) return -1;
    return left.sampleDate.localeCompare(right.sampleDate);
  });
}

function metaboliteHistory(
  current: DatasetPayload,
  datasets: DatasetPayload[],
  id: string,
  basis: RangeBasis,
) {
  const points = combinedTimeline(current, datasets).flatMap((item, index): FoodHistoryPoint[] => {
    const measurement = item.measurements[id];
    const status = measurementStatus(measurement, basis);
    if (status !== "high" && status !== "normal" && status !== "low") return [];
    return [{
      key: item.id ?? `${item.name}-${item.sampleDate}-${index}`,
      examinationName: item.name || "Untitled examination",
      sampleDate: item.sampleDate,
      valueLabel: `${measurement.value}${measurement.unit ? ` ${measurement.unit}` : ""}`,
      status,
    }];
  });
  const units = combinedTimeline(current, datasets).flatMap((item) => {
    const measurement = item.measurements[id];
    const status = measurementStatus(measurement, basis);
    if (status !== "high" && status !== "normal" && status !== "low") return [];
    return [measurement.unit.trim().toLocaleLowerCase()];
  });
  const unitsComparable = points.length < 2 || (
    units.every(Boolean) && new Set(units).size === 1
  );
  const abnormalCount = points.filter((point) => point.status !== "normal").length;
  const previous = points.at(-2);

  if (points.length <= 1) {
    return {
      history: points,
      historyKind: "single" as const,
      historySummary: "Only one scored examination is available for this metabolite.",
    };
  }
  if (!unitsComparable) {
    return {
      history: points,
      historyKind: "units-mixed" as const,
      historySummary: "Units are missing or differ across examinations, so the values are shown but not trend-prioritized.",
    };
  }
  const scoredIds = new Set(points.map((point) => point.key));
  const contextMismatch = combinedTimeline(current, datasets).some((item, index) =>
    scoredIds.has(item.id ?? `${item.name}-${item.sampleDate}-${index}`) && historyContextIssues(item, current).length > 0,
  );
  if (contextMismatch) {
    return {
      history: points,
      historyKind: "context-review" as const,
      historySummary: "Context needs review: specimen type, laboratory method or urine normalisation is missing or differs. Values are shown without a recurring or newly outside classification.",
    };
  }
  if (abnormalCount >= 2) {
    return {
      history: points,
      historyKind: "recurring" as const,
      historySummary: `Outside the selected range in ${abnormalCount} of ${points.length} scored examinations.`,
    };
  }
  if (previous?.status === "normal") {
    return {
      history: points,
      historyKind: "newly-outside" as const,
      historySummary: "Changed from within range to outside range in the current examination.",
    };
  }
  return {
    history: points,
    historyKind: "mixed" as const,
    historySummary: "The recorded history is mixed; review timing and collection context before acting.",
  };
}

function hasRecordedText(value: string | undefined) {
  return Boolean(value?.trim());
}

export function buildFoodContextChecks(
  dataset: DatasetPayload,
  id: string,
  basis: RangeBasis,
  history: FoodHistoryPoint[],
): FoodContextCheck[] {
  const measurement = dataset.measurements[id];
  const selectedLow = basis === "doctor" ? measurement?.doctorLow : measurement?.low;
  const selectedHigh = basis === "doctor" ? measurement?.doctorHigh : measurement?.high;
  const sample = dataset.sampleContext;
  const intervention = dataset.intervention;
  return [
    { key: "unit", label: "Measurement unit", recorded: hasRecordedText(measurement?.unit) },
    { key: "range", label: basis === "doctor" ? "Doctor target" : "Laboratory range", recorded: hasRecordedText(selectedLow) || hasRecordedText(selectedHigh) },
    { key: "date", label: "Sample date", recorded: hasRecordedText(dataset.sampleDate) },
    { key: "specimen", label: "Specimen type", recorded: hasRecordedText(sample?.specimenType) },
    { key: "method", label: "Laboratory method", recorded: hasRecordedText(sample?.laboratoryMethod) },
    {
      key: "collection",
      label: "Collection or fasting context",
      recorded: [sample?.collectionKind, sample?.collectionTime, sample?.fastingHours].some(hasRecordedText),
    },
    {
      key: "medicines",
      label: "Medicine context",
      recorded: [sample?.medicationContext, intervention?.medicationChanges].some(hasRecordedText),
    },
    { key: "supplements", label: "Supplement context", recorded: hasRecordedText(intervention?.supplements) },
    { key: "repeat", label: "Repeated measurement", recorded: history.length >= 2 },
  ];
}

export function buildFoodDiscussionGuide(
  dataset: DatasetPayload,
  basis: RangeBasis,
  datasets: DatasetPayload[] = [],
  isDemo = false,
) {
  return METABOLITES.flatMap((definition): FoodDiscussionItem[] => {
    const measurement = dataset.measurements[definition.id];
    const status = measurementStatus(measurement, basis);
    if (status !== "high" && status !== "low") return [];
    const interpretation = getMetaboliteInterpretation(definition);
    let targeted = targetedRule(definition.id, status);
    if (targeted && ["epa", "dha"].includes(definition.id) && !hasOmega3FoodContext(dataset)) {
      targeted = { ...targeted, tier: "context-first", foodOptions: [{ label: COMBINATION_COPY.withheld }] };
    }
    const history = metaboliteHistory(dataset, isDemo ? [] : datasets, definition.id, basis);
    const contextChecks = buildFoodContextChecks(dataset, definition.id, basis, history.history);
    const fallback: TargetedRule = {
      tier: "context-first",
      foodOptions: [
        { label: "No metabolite-specific food change is supported from this isolated result." },
        { label: "Use the complete dietary pattern and clinical history—not one metabolite—to guide a dietitian discussion." },
      ],
      why: `${interpretation.meaning} ${status === "high" ? interpretation.high : interpretation.low}`,
      verify: "Review the specimen, units, laboratory method, collection conditions, medicines, repeated measurements and related metabolites before considering a food change.",
      safety: interpretation.caution,
      evidenceLabel: "Metabolite interpretation source",
      evidenceUrl: interpretation.source,
    };

    return [{
      metaboliteId: definition.id,
      metaboliteName: definition.shortName ?? definition.name,
      status,
      valueLabel: `${measurement?.value || "—"}${measurement?.unit ? ` ${measurement.unit}` : ""}`,
      rangeLabel: rangeLabel(dataset, definition.id, basis),
      ...history,
      contextChecks,
      ...(targeted ?? fallback),
    }];
  }).sort((left, right) => {
    const priority: Record<FoodHistoryKind, number> = {
      recurring: 0,
      "newly-outside": 1,
      mixed: 2,
      "units-mixed": 3,
      "context-review": 3,
      single: 4,
    };
    if (priority[left.historyKind] !== priority[right.historyKind]) {
      return priority[left.historyKind] - priority[right.historyKind];
    }
    if (left.tier !== right.tier) return left.tier === "food-options" ? -1 : 1;
    return left.metaboliteName.localeCompare(right.metaboliteName);
  });
}

export function compatibleFoodOptions(
  item: Pick<FoodDiscussionItem, "tier" | "foodOptions">,
  pattern: DietaryPattern,
  exclusions: FoodExclusion[],
) {
  if (item.tier !== "food-options") return item.foodOptions;
  return item.foodOptions.filter((option) => {
    if (option.incompatiblePatterns?.includes(pattern)) return false;
    return !option.contains?.some((tag) => exclusions.includes(tag));
  });
}

export function buildFoodDiscussionBrief(
  dataset: DatasetPayload,
  basis: RangeBasis,
  items: FoodDiscussionItem[],
  pattern: DietaryPattern,
  exclusions: FoodExclusion[],
  generatedOn: string,
  isDemo = false,
  recorded: (value: string) => string = (value) => value,
) {
  const lines = [
    "MITOTRACE FOOD DISCUSSION BRIEF",
    ...(isDemo ? ["FICTIONAL DEMONSTRATION — not a personal examination or clinical report"] : []),
    "Educational preparation for clinician or registered-dietitian review",
    "",
    `Examination: ${dataset.name ? recorded(dataset.name) : "Untitled examination"}`,
    `Sample date: ${dataset.sampleDate ? recorded(displayDate(dataset.sampleDate)) : "Not recorded"}`,
    `Range basis: ${basis === "lab" ? "Laboratory range" : "Doctor target"}`,
    `Dietary-pattern filter: ${pattern === "unrestricted" ? "None" : pattern}`,
    `Hidden example categories: ${exclusions.length ? exclusions.join(", ") : "None"}`,
    `Brief generated: ${generatedOn}`,
    "",
    "IMPORTANT BOUNDARY",
    "This brief organises recorded laboratory values and curated educational food options. It does not diagnose a deficiency, prescribe a diet, calculate nutrient or supplement doses, assess allergy safety, or replace clinical care.",
    "",
  ];

  lines.push(COMBINATION_COPY.heading, COMBINATION_COPY.boundary, COMBINATION_COPY.scope);
  for (const combination of buildMarkerCombinationGuide(dataset)) {
    lines.push("", combination.title, COMBINATION_COPY[combination.state]);
    for (const observation of combination.observations) {
      lines.push(`${observation.name}: ${observation.value ? recorded(observation.value) : COMBINATION_COPY.unavailable}; ${COMBINATION_COPY.lab}: ${observation.range ? recorded(observation.range) : "—"}; ${COMBINATION_COPY.required}: ${observation.expected}`);
    }
    if (combination.state !== "matched") continue;
    lines.push(combination.meaning, COMBINATION_COPY.applicability, combination.evidence,
      COMBINATION_COPY.context, combination.verify, COMBINATION_COPY.diet,
      combination.foodWithheld ? COMBINATION_COPY.withheld : combination.diet);
    const options = compatibleFoodOptions(combination, pattern, exclusions);
    lines.push(...options.map(option => `- ${option.label}`));
    if (combination.foodOptions.length && !options.length) lines.push("No curated food example remains after the current Food fit settings. Do not substitute automatically.");
    lines.push(COMBINATION_COPY.source, ...combination.sources.map(source => `${source.label}: ${source.url}`));
  }
  lines.push(COMBINATION_COPY.noDiagnosis, COMBINATION_COPY.reviewed, "");

  items.forEach((item, index) => {
    const options = compatibleFoodOptions(item, pattern, exclusions);
    const hiddenCount = item.foodOptions.length - options.length;
    lines.push(
      `${index + 1}. ${item.metaboliteName} — ${item.status.toUpperCase()}`,
      `Current value: ${recorded(item.valueLabel)}`,
      `Selected range: ${recorded(item.rangeLabel)}`,
      `Across examinations: ${item.historySummary}`,
      "Recorded history:",
      ...item.history.map((point) => `- ${point.sampleDate ? recorded(displayDate(point.sampleDate)) : "No date"}: ${recorded(point.valueLabel)} (${point.status})`),
      `Context recorded: ${item.contextChecks.filter((check) => check.recorded).length} of ${item.contextChecks.length}`,
      ...item.contextChecks.map((check) => `- ${check.recorded ? "Recorded" : "Clarify"}: ${check.label}`),
      "Context completeness is not medical confidence, evidence strength, severity or urgency.",
      item.tier === "food-options" ? "Foods to discuss:" : "Food decision:",
      ...(options.length
        ? options.map((option) => `- ${option.label}`)
        : ["- No curated food example remains after the current Food fit settings. Do not substitute automatically."]),
      ...(hiddenCount ? [`- ${hiddenCount} curated example${hiddenCount === 1 ? " was" : "s were"} hidden by Food fit settings.`] : []),
      `Why: ${item.why}`,
      `Verify first: ${item.verify}`,
      `Safety boundary: ${item.safety}`,
      "Evidence used:",
      `- ${item.evidenceLabel}: ${item.evidenceUrl}`,
      ...(item.supportingEvidence ?? []).map((source) => `- ${source.label}: ${source.url}`),
      "",
    );
  });

  if (!items.length) {
    lines.push("No above- or below-range numerical result with a usable selected range was available.", "");
  }

  lines.push(
    "SHARING AND PRIVACY",
    "This downloaded text file is not encrypted and can contain sensitive health information. Share it only through a method appropriate for the intended recipient.",
    "",
    "Curated evidence registry reviewed 1 September 2026.",
  );
  return `${lines.join("\n")}\n`;
}
