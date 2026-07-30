import {
  EVIDENCE_LINKS,
  type Measurement,
  type MeasurementStatus,
  type RangeBasis,
  measurementStatus,
} from "./metabolism";

export type FuelRoute = "carbohydrate" | "lipid" | "protein";

export type CycleNode = {
  id: string;
  label: string;
  shortLabel: string;
  measurementId?: string;
  x: number;
  y: number;
};

export type CycleStep = {
  id: string;
  from: string;
  to: string;
  enzyme: string;
  compact: string;
  reaction: string;
  inputs: string[];
  outputs: string[];
  cofactors: string[];
  nutrients: {
    vitamins: string[];
    minerals: string[];
    other: string[];
  };
  evidence: string;
  foodPrompt?: string;
  caution?: string;
  chipX: number;
  chipY: number;
  lineX: number;
  lineY: number;
  lineWidth: number;
  lineAngle: number;
};

export type StepStatus = "bottleneck" | "balanced" | "watch" | "insufficient";

export const CYCLE_NODES: CycleNode[] = [
  {
    id: "oxaloacetate",
    label: "Oxaloacetate",
    shortLabel: "Oxaloacetate",
    x: 270,
    y: 58,
  },
  {
    id: "citrate",
    label: "Citrate",
    shortLabel: "Citrate",
    measurementId: "citrate",
    x: 490,
    y: 58,
  },
  {
    id: "aconitate",
    label: "cis-Aconitate",
    shortLabel: "Aconitate",
    measurementId: "aconitate",
    x: 660,
    y: 145,
  },
  {
    id: "isocitrate",
    label: "Isocitrate",
    shortLabel: "Isocitrate",
    measurementId: "isocitrate",
    x: 690,
    y: 305,
  },
  {
    id: "alpha-ketoglutarate",
    label: "α-Ketoglutarate",
    shortLabel: "α-Ketoglutarate",
    measurementId: "alpha-ketoglutarate",
    x: 585,
    y: 455,
  },
  {
    id: "succinyl-coa",
    label: "Succinyl-CoA",
    shortLabel: "Succinyl-CoA",
    x: 405,
    y: 525,
  },
  {
    id: "succinate",
    label: "Succinate",
    shortLabel: "Succinate",
    measurementId: "succinate",
    x: 205,
    y: 495,
  },
  {
    id: "fumarate",
    label: "Fumarate",
    shortLabel: "Fumarate",
    measurementId: "fumarate",
    x: 65,
    y: 375,
  },
  {
    id: "malate",
    label: "Malate",
    shortLabel: "Malate",
    measurementId: "malate",
    x: 65,
    y: 205,
  },
];

export const CYCLE_STEPS: CycleStep[] = [
  {
    id: "citrate-synthase",
    from: "oxaloacetate",
    to: "citrate",
    enzyme: "Citrate synthase",
    compact: "Acetyl-CoA + H₂O",
    reaction: "Oxaloacetate + acetyl-CoA + H₂O → citrate + CoA-SH",
    inputs: ["Oxaloacetate", "Acetyl-CoA", "H₂O"],
    outputs: ["Citrate", "CoA-SH"],
    cofactors: ["No vitamin-derived coenzyme is consumed"],
    nutrients: {
      vitamins: ["B5 supports CoA synthesis upstream"],
      minerals: [],
      other: ["Acetyl-CoA", "Oxaloacetate", "H₂O"],
    },
    evidence: EVIDENCE_LINKS.tca,
    foodPrompt:
      "This step uses acetyl-CoA and oxaloacetate directly. A varied diet normally supplies pantothenate (B5) used to make CoA.",
    caution:
      "B5 supports CoA biology, but it is not consumed as a vitamin tablet at this reaction.",
    chipX: 370,
    chipY: 42,
    lineX: 285,
    lineY: 78,
    lineWidth: 195,
    lineAngle: 0,
  },
  {
    id: "aconitase-dehydration",
    from: "citrate",
    to: "aconitate",
    enzyme: "Aconitase · dehydration",
    compact: "Fe–S · −H₂O",
    reaction: "Citrate ⇌ cis-aconitate + H₂O",
    inputs: ["Citrate"],
    outputs: ["cis-Aconitate", "H₂O"],
    cofactors: ["[4Fe–4S] enzyme cluster"],
    nutrients: {
      vitamins: [],
      minerals: ["Iron in the enzyme’s Fe–S cluster"],
      other: ["Sulfur-containing Fe–S cluster"],
    },
    evidence: EVIDENCE_LINKS.tca,
    foodPrompt:
      "Food-first check: include varied iron-containing foods, but do not add iron unless deficiency is confirmed.",
    caution:
      "Urinary citrate or aconitate cannot diagnose aconitase or iron status.",
    chipX: 565,
    chipY: 96,
    lineX: 515,
    lineY: 82,
    lineWidth: 145,
    lineAngle: 27,
  },
  {
    id: "aconitase-rehydration",
    from: "aconitate",
    to: "isocitrate",
    enzyme: "Aconitase · rehydration",
    compact: "Fe–S · +H₂O",
    reaction: "cis-Aconitate + H₂O ⇌ isocitrate",
    inputs: ["cis-Aconitate", "H₂O"],
    outputs: ["Isocitrate"],
    cofactors: ["[4Fe–4S] enzyme cluster"],
    nutrients: {
      vitamins: [],
      minerals: ["Iron in the enzyme’s Fe–S cluster"],
      other: ["H₂O", "Sulfur-containing Fe–S cluster"],
    },
    evidence: EVIDENCE_LINKS.tca,
    foodPrompt:
      "Food-first check: use a varied diet with legumes, whole grains, seafood or lean meats according to your dietary pattern.",
    caution:
      "The pattern is a prompt for review, not evidence of aconitase inhibition.",
    chipX: 650,
    chipY: 225,
    lineX: 682,
    lineY: 180,
    lineWidth: 115,
    lineAngle: 80,
  },
  {
    id: "isocitrate-dehydrogenase",
    from: "isocitrate",
    to: "alpha-ketoglutarate",
    enzyme: "Isocitrate dehydrogenase",
    compact: "NAD⁺ · Mg²⁺/Mn²⁺",
    reaction:
      "Isocitrate + NAD⁺ → α-ketoglutarate + CO₂ + NADH + H⁺",
    inputs: ["Isocitrate", "NAD⁺"],
    outputs: ["α-Ketoglutarate", "CO₂", "NADH", "H⁺"],
    cofactors: ["Mg²⁺ or Mn²⁺", "NAD⁺ is derived from niacin (B3)"],
    nutrients: {
      vitamins: ["B3 (niacin) supports NAD⁺"],
      minerals: ["Mg²⁺ or Mn²⁺"],
      other: ["NAD⁺"],
    },
    evidence: EVIDENCE_LINKS.tca,
    foodPrompt:
      "Food-first check: magnesium-rich foods include legumes, nuts, seeds, whole grains and leafy greens.",
    caution:
      "Do not use high-dose manganese supplements based on this display.",
    chipX: 620,
    chipY: 374,
    lineX: 675,
    lineY: 335,
    lineWidth: 145,
    lineAngle: 125,
  },
  {
    id: "alpha-ketoglutarate-dehydrogenase",
    from: "alpha-ketoglutarate",
    to: "succinyl-coa",
    enzyme: "α-Ketoglutarate dehydrogenase complex",
    compact: "B1 · B2 · B3 · B5 · lipoate",
    reaction:
      "α-Ketoglutarate + CoA-SH + NAD⁺ → succinyl-CoA + CO₂ + NADH + H⁺",
    inputs: ["α-Ketoglutarate", "CoA-SH", "NAD⁺"],
    outputs: ["Succinyl-CoA", "CO₂", "NADH", "H⁺"],
    cofactors: [
      "TPP (B1)",
      "Lipoamide",
      "FAD (B2)",
      "NAD⁺ (B3)",
      "CoA (B5)",
    ],
    nutrients: {
      vitamins: ["B1 → TPP", "B2 → FAD", "B3 → NAD⁺", "B5 → CoA"],
      minerals: [],
      other: ["Lipoamide", "CoA-SH"],
    },
    evidence: EVIDENCE_LINKS.pdh,
    foodPrompt:
      "Food-first check: combine whole or enriched grains/legumes (B1), eggs or dairy (B2), lean protein (B3), and varied plant and animal foods (B5).",
    caution:
      "This cofactor list does not mean a high α-ketoglutarate result proves a vitamin deficiency.",
    chipX: 465,
    chipY: 484,
    lineX: 555,
    lineY: 478,
    lineWidth: 135,
    lineAngle: 158,
  },
  {
    id: "succinyl-coa-synthetase",
    from: "succinyl-coa",
    to: "succinate",
    enzyme: "Succinyl-CoA synthetase",
    compact: "GDP/ADP · Pi",
    reaction:
      "Succinyl-CoA + GDP (or ADP) + Pi ⇌ succinate + CoA-SH + GTP (or ATP)",
    inputs: ["Succinyl-CoA", "GDP or ADP", "Pi"],
    outputs: ["Succinate", "CoA-SH", "GTP or ATP"],
    cofactors: ["Mg²⁺ supports nucleotide handling"],
    nutrients: {
      vitamins: [],
      minerals: ["Mg²⁺"],
      other: ["GDP or ADP", "Inorganic phosphate (Pi)"],
    },
    evidence: EVIDENCE_LINKS.tca,
    foodPrompt:
      "Magnesium is widely available from legumes, nuts, seeds, whole grains and leafy greens.",
    caution:
      "The reaction also needs GDP/ADP and phosphate made and recycled by cells; they are not supplement targets from this result.",
    chipX: 295,
    chipY: 507,
    lineX: 385,
    lineY: 532,
    lineWidth: 155,
    lineAngle: 188,
  },
  {
    id: "succinate-dehydrogenase",
    from: "succinate",
    to: "fumarate",
    enzyme: "Succinate dehydrogenase · Complex II",
    compact: "FAD · Q",
    reaction: "Succinate + ubiquinone (Q) → fumarate + ubiquinol (QH₂)",
    inputs: ["Succinate", "Ubiquinone (Q)"],
    outputs: ["Fumarate", "Ubiquinol (QH₂)"],
    cofactors: ["FAD (derived from B2)", "Fe–S centers"],
    nutrients: {
      vitamins: ["B2 (riboflavin) supports FAD"],
      minerals: ["Iron in Fe–S centres"],
      other: ["Ubiquinone (coenzyme Q)"],
    },
    evidence: EVIDENCE_LINKS.tca,
    foodPrompt:
      "Food-first check: riboflavin sources include eggs, milk or yogurt, lean meats, almonds, mushrooms and fortified grains.",
    caution:
      "A succinate result alone does not measure respiratory Complex II activity.",
    chipX: 125,
    chipY: 435,
    lineX: 185,
    lineY: 490,
    lineWidth: 145,
    lineAngle: 220,
  },
  {
    id: "fumarase",
    from: "fumarate",
    to: "malate",
    enzyme: "Fumarase",
    compact: "+H₂O",
    reaction: "Fumarate + H₂O ⇌ malate",
    inputs: ["Fumarate", "H₂O"],
    outputs: ["Malate"],
    cofactors: ["No vitamin-derived coenzyme is consumed"],
    nutrients: {
      vitamins: [],
      minerals: [],
      other: ["H₂O"],
    },
    evidence: EVIDENCE_LINKS.tca,
    foodPrompt:
      "Water is the direct reaction input. This display does not imply that isolated fumarate or malate values diagnose hydration.",
    caution:
      "No vitamin-derived coenzyme is consumed in this reaction.",
    chipX: 28,
    chipY: 288,
    lineX: 75,
    lineY: 355,
    lineWidth: 125,
    lineAngle: 270,
  },
  {
    id: "malate-dehydrogenase",
    from: "malate",
    to: "oxaloacetate",
    enzyme: "Malate dehydrogenase",
    compact: "NAD⁺ → NADH",
    reaction: "Malate + NAD⁺ ⇌ oxaloacetate + NADH + H⁺",
    inputs: ["Malate", "NAD⁺"],
    outputs: ["Oxaloacetate", "NADH", "H⁺"],
    cofactors: ["NAD⁺ is derived from niacin (B3)"],
    nutrients: {
      vitamins: ["B3 (niacin) supports NAD⁺"],
      minerals: [],
      other: ["NAD⁺"],
    },
    evidence: EVIDENCE_LINKS.tca,
    foodPrompt:
      "Food-first check: niacin is available from poultry, fish, meat, nuts, legumes and enriched grains.",
    caution:
      "Urinary malate does not directly quantify mitochondrial NAD⁺ availability.",
    chipX: 132,
    chipY: 105,
    lineX: 85,
    lineY: 190,
    lineWidth: 205,
    lineAngle: 320,
  },
];

export const FUEL_ROUTES = {
  carbohydrate: {
    eyebrow: "Carbohydrate entry",
    title: "Sugars → pyruvate → acetyl-CoA",
    description:
      "Glycolysis converts glucose and other sugars to pyruvate. Lactate dehydrogenase reversibly links lactate and pyruvate; the pyruvate dehydrogenase complex commits pyruvate carbon to acetyl-CoA.",
    stages: [
      {
        label: "Glucose & sugars",
        detail: "Glycolysis",
        helpers: "ADP, Pi, NAD⁺, Mg²⁺",
      },
      {
        label: "Pyruvate ↔ lactate",
        detail: "LDH balances redox state",
        helpers: "NADH ↔ NAD⁺",
      },
      {
        label: "Acetyl-CoA",
        detail: "Pyruvate dehydrogenase",
        helpers: "B1, B2, B3, B5, lipoamide",
      },
    ],
    evidence: EVIDENCE_LINKS.pdh,
  },
  lipid: {
    eyebrow: "Lipid entry",
    title: "Fatty acids → β-oxidation → acetyl-CoA",
    description:
      "Long-chain fatty acids use the carnitine shuttle to reach the mitochondrial matrix. Repeated β-oxidation rounds shorten acyl-CoA and generate acetyl-CoA, NADH and FADH₂; glycerol can enter glycolysis.",
    stages: [
      {
        label: "Fatty acids",
        detail: "Activation to acyl-CoA",
        helpers: "ATP, CoA (B5)",
      },
      {
        label: "Mitochondrial entry",
        detail: "Long-chain carnitine shuttle",
        helpers: "Carnitine",
      },
      {
        label: "Acetyl-CoA",
        detail: "β-oxidation spiral",
        helpers: "FAD (B2), NAD⁺ (B3), CoA, H₂O",
      },
    ],
    evidence: EVIDENCE_LINKS.betaOxidation,
  },
  protein: {
    eyebrow: "Protein entry",
    title: "Amino-acid carbon skeletons enter at several points",
    description:
      "After nitrogen handling, amino-acid carbon skeletons feed pyruvate, acetyl-CoA or TCA intermediates. There is no separate protein Krebs cycle—the same mitochondrial core receives several entry streams.",
    stages: [
      {
        label: "Glu · Gln · Pro · Arg · His",
        detail: "Enter near α-ketoglutarate",
        helpers: "Transamination often uses PLP (B6)",
      },
      {
        label: "Val · Ile · Met · Thr",
        detail: "Enter via succinyl-CoA",
        helpers: "Biotin and B12 occur upstream",
      },
      {
        label: "Asp/Asn · Phe/Tyr · Leu/Lys",
        detail: "OAA · fumarate · acetyl-CoA/acetoacetate",
        helpers: "Pathway-specific enzymes",
      },
    ],
    evidence: EVIDENCE_LINKS.tca,
  },
} as const;

function nodeStatus(
  nodeId: string,
  measurements: Record<string, Measurement>,
  rangeBasis: RangeBasis,
): MeasurementStatus {
  const node = CYCLE_NODES.find((item) => item.id === nodeId);
  if (!node?.measurementId) return "unmeasured";
  return measurementStatus(measurements[node.measurementId], rangeBasis);
}

export function stepStatus(
  step: CycleStep,
  measurements: Record<string, Measurement>,
  rangeBasis: RangeBasis = "lab",
): StepStatus {
  const upstream = nodeStatus(step.from, measurements, rangeBasis);
  const downstream = nodeStatus(step.to, measurements, rangeBasis);

  if (upstream === "high" && (downstream === "normal" || downstream === "low")) {
    return "bottleneck";
  }
  if (upstream === "normal" && downstream === "normal") return "balanced";
  if (
    upstream === "unmeasured" ||
    downstream === "unmeasured" ||
    upstream === "not-detected" ||
    downstream === "not-detected" ||
    upstream === "unscored" ||
    downstream === "unscored"
  ) {
    return "insufficient";
  }
  return "watch";
}

export function summarizeCycle(
  measurements: Record<string, Measurement>,
  rangeBasis: RangeBasis = "lab",
) {
  const statuses = CYCLE_STEPS.map((step) => ({
    step,
    status: stepStatus(step, measurements, rangeBasis),
  }));
  const bottlenecks = statuses.filter((item) => item.status === "bottleneck");
  const balanced = statuses.filter((item) => item.status === "balanced");
  const highNodes = CYCLE_NODES.filter(
    (node) =>
      node.measurementId &&
      measurementStatus(measurements[node.measurementId], rangeBasis) ===
        "high",
  );
  return { statuses, bottlenecks, balanced, highNodes };
}
