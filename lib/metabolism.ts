export type MetaboliteCategory =
  | "Krebs cycle"
  | "Carbohydrate & ketones"
  | "Organic acids"
  | "Fatty acids · ω3/ω6"
  | "Fatty acids · mono"
  | "Fatty acids · saturated"
  | "Micronutrients";

export type MetaboliteDefinition = {
  id: string;
  name: string;
  shortName?: string;
  category: MetaboliteCategory;
  aliases?: string[];
  unitHint?: string;
  note?: string;
};

export type Measurement = {
  value: string;
  unit: string;
  low: string;
  high: string;
};

export type DatasetPayload = {
  id?: string;
  name: string;
  sampleDate: string;
  labName: string;
  notes: string;
  measurements: Record<string, Measurement>;
  createdAt?: string;
  updatedAt?: string;
};

export type MeasurementStatus =
  | "high"
  | "normal"
  | "low"
  | "unscored"
  | "unmeasured";

export const CATEGORY_ORDER: MetaboliteCategory[] = [
  "Krebs cycle",
  "Carbohydrate & ketones",
  "Organic acids",
  "Fatty acids · ω3/ω6",
  "Fatty acids · mono",
  "Fatty acids · saturated",
  "Micronutrients",
];

export const METABOLITES: MetaboliteDefinition[] = [
  {
    id: "citrate",
    name: "Citric acid",
    shortName: "Citrate",
    category: "Krebs cycle",
    aliases: ["Citric"],
  },
  {
    id: "aconitate",
    name: "cis-Aconitic acid",
    shortName: "Aconitate",
    category: "Krebs cycle",
    aliases: ["Aconitic"],
  },
  {
    id: "isocitrate",
    name: "Isocitric acid",
    shortName: "Isocitrate",
    category: "Krebs cycle",
    aliases: ["Isocitric"],
  },
  {
    id: "alpha-ketoglutarate",
    name: "2-Ketoglutaric acid",
    shortName: "α-Ketoglutarate",
    category: "Krebs cycle",
    aliases: ["2-ketoglutaric", "2-oxoglutarate"],
  },
  {
    id: "succinate",
    name: "Succinic acid",
    shortName: "Succinate",
    category: "Krebs cycle",
    aliases: ["Succinic"],
  },
  {
    id: "fumarate",
    name: "Fumaric acid",
    shortName: "Fumarate",
    category: "Krebs cycle",
    note: "Added to complete the canonical cycle.",
  },
  {
    id: "malate",
    name: "Malic acid",
    shortName: "Malate",
    category: "Krebs cycle",
    note: "Added to complete the canonical cycle.",
  },
  {
    id: "lactate",
    name: "Lactic acid",
    shortName: "Lactate",
    category: "Carbohydrate & ketones",
    aliases: ["Lactic"],
  },
  {
    id: "pyruvate",
    name: "Pyruvic acid",
    shortName: "Pyruvate",
    category: "Carbohydrate & ketones",
    aliases: ["Pyruvic"],
  },
  {
    id: "3-hydroxybutyrate",
    name: "3-Hydroxybutyric acid",
    shortName: "β-Hydroxybutyrate",
    category: "Carbohydrate & ketones",
    aliases: ["3-Hydroxybutyric"],
  },
  {
    id: "acetoacetate",
    name: "Acetoacetic acid",
    shortName: "Acetoacetate",
    category: "Carbohydrate & ketones",
    aliases: ["Acetoacetic"],
  },
  {
    id: "pyroglutamate",
    name: "Pyroglutamic acid",
    category: "Organic acids",
    aliases: ["Pyroglutamic"],
  },
  {
    id: "2-hydroxyisobutyrate",
    name: "2-Hydroxyisobutyric acid",
    category: "Organic acids",
    aliases: ["2-Hydroxyisobutyric"],
  },
  {
    id: "methylsuccinate",
    name: "Methylsuccinic acid",
    category: "Organic acids",
    aliases: ["Methylsuccinic"],
  },
  {
    id: "glycerate",
    name: "Glyceric acid",
    category: "Organic acids",
    aliases: ["Glyceric"],
  },
  {
    id: "3-hydroxyisovalerate",
    name: "3-Hydroxyisovaleric acid",
    category: "Organic acids",
    aliases: ["3-Hydroxyisovaleric"],
  },
  {
    id: "methylmalonate",
    name: "Methylmalonic acid",
    category: "Organic acids",
    aliases: ["Methymalonic", "Methylmalonic"],
  },
  {
    id: "homovanillate",
    name: "Homovanillic acid",
    category: "Organic acids",
    aliases: ["Homovanilic"],
  },
  {
    id: "5-hiaa",
    name: "5-Hydroxyindoleacetic acid",
    shortName: "5-HIAA",
    category: "Organic acids",
  },
  {
    id: "vanillylmandelate",
    name: "Vanillylmandelic acid",
    shortName: "VMA",
    category: "Organic acids",
    aliases: ["Vanillilmandelic"],
  },
  {
    id: "4-hydroxyphenylacetate",
    name: "4-Hydroxyphenylacetic acid",
    category: "Organic acids",
  },
  {
    id: "hippurate",
    name: "Hippuric acid",
    category: "Organic acids",
    aliases: ["Hippuric"],
  },
  {
    id: "glycolate",
    name: "Glycolic acid",
    category: "Organic acids",
    aliases: ["Glycolic"],
  },
  {
    id: "oxalate",
    name: "Oxalic acid",
    category: "Organic acids",
    aliases: ["Oxalic"],
  },
  {
    id: "ethylmalonate",
    name: "Ethylmalonic acid",
    category: "Organic acids",
    aliases: ["Ethylmalonic"],
  },
  {
    id: "4-hydroxyphenylpyruvate",
    name: "4-Hydroxyphenylpyruvic acid",
    category: "Organic acids",
    aliases: ["4-Hydoxyphenylpyruvic", "4-Hydroxyphenylpyruvic"],
  },
  {
    id: "3-hydroxy-3-methylglutarate",
    name: "3-Hydroxy-3-methylglutaric acid",
    shortName: "HMG acid",
    category: "Organic acids",
  },
  {
    id: "alpha-linolenate",
    name: "α-Linolenic (C18:3 ω3)",
    shortName: "ALA",
    category: "Fatty acids · ω3/ω6",
  },
  {
    id: "eicosatrienoate-w3",
    name: "Eicosatrienoic (C20:3 ω3)",
    category: "Fatty acids · ω3/ω6",
    aliases: ["Eicosatreionic"],
  },
  {
    id: "epa",
    name: "Eicosapentaenoic (C20:5 ω3)",
    shortName: "EPA",
    category: "Fatty acids · ω3/ω6",
    aliases: ["Eicosapentanoic"],
  },
  {
    id: "dha",
    name: "Docosahexaenoic (C22:6 ω3)",
    shortName: "DHA",
    category: "Fatty acids · ω3/ω6",
  },
  {
    id: "gamma-linolenate",
    name: "γ-Linolenic (C18:3 ω6)",
    shortName: "GLA",
    category: "Fatty acids · ω3/ω6",
  },
  {
    id: "linoleate",
    name: "Linoleic (C18:2 ω6)",
    shortName: "LA",
    category: "Fatty acids · ω3/ω6",
    aliases: ["Linolenic (C18:2 ω6)"],
    note: "Corrected from “linolenic”; C18:2 ω6 is linoleic acid.",
  },
  {
    id: "arachidonate",
    name: "Arachidonic (C20:4 ω6)",
    shortName: "AA",
    category: "Fatty acids · ω3/ω6",
  },
  {
    id: "dglA",
    name: "Dihomo-γ-linolenic (C20:3 ω6)",
    shortName: "DGLA",
    category: "Fatty acids · ω3/ω6",
  },
  {
    id: "myristoleate",
    name: "Myristoleic (C14:1)",
    category: "Fatty acids · mono",
  },
  {
    id: "cis10-pentadecenoate",
    name: "cis-10-Pentadecenoic (C15:1)",
    category: "Fatty acids · mono",
  },
  {
    id: "palmitoleate",
    name: "Palmitoleic (C16:1 ω7)",
    category: "Fatty acids · mono",
  },
  {
    id: "oleate",
    name: "Oleic (C18:1 ω9 cis)",
    category: "Fatty acids · mono",
  },
  {
    id: "cis11-eicosenoate",
    name: "cis-11-Eicosenoic (C20:1 ω9)",
    category: "Fatty acids · mono",
  },
  {
    id: "erucate",
    name: "Erucic (C22:1 ω9)",
    category: "Fatty acids · mono",
  },
  {
    id: "nervonate",
    name: "Nervonic (C24:1 ω9)",
    category: "Fatty acids · mono",
  },
  {
    id: "laurate",
    name: "Lauric (C12:0)",
    category: "Fatty acids · saturated",
  },
  {
    id: "myristate",
    name: "Myristic (C14:0)",
    category: "Fatty acids · saturated",
  },
  {
    id: "pentadecanoate",
    name: "Pentadecanoic (C15:0)",
    category: "Fatty acids · saturated",
  },
  {
    id: "palmitate",
    name: "Palmitic (C16:0)",
    category: "Fatty acids · saturated",
  },
  {
    id: "heptadecanoate",
    name: "Heptadecanoic (C17:0)",
    category: "Fatty acids · saturated",
  },
  {
    id: "stearate",
    name: "Stearic (C18:0)",
    category: "Fatty acids · saturated",
  },
  {
    id: "arachidate",
    name: "Arachidic (C20:0)",
    category: "Fatty acids · saturated",
  },
  {
    id: "behenate",
    name: "Behenic (C22:0)",
    category: "Fatty acids · saturated",
    aliases: ["Behenicc"],
  },
  {
    id: "lignocerate",
    name: "Lignoceric (C24:0)",
    category: "Fatty acids · saturated",
    aliases: ["Lignocericc"],
  },
  {
    id: "vitamin-d-25oh",
    name: "Vitamin D (25-OH)",
    category: "Micronutrients",
    unitHint: "ng/mL or nmol/L",
  },
  {
    id: "5-mthf",
    name: "5-Methyltetrahydrofolate",
    shortName: "5-MTHF",
    category: "Micronutrients",
  },
];

export const EMPTY_MEASUREMENT: Measurement = {
  value: "",
  unit: "",
  low: "",
  high: "",
};

export function measurementStatus(
  measurement?: Measurement,
): MeasurementStatus {
  if (!measurement || measurement.value.trim() === "") return "unmeasured";

  const value = Number(measurement.value);
  const low = measurement.low.trim() === "" ? null : Number(measurement.low);
  const high = measurement.high.trim() === "" ? null : Number(measurement.high);

  if (!Number.isFinite(value)) return "unmeasured";
  if (high !== null && Number.isFinite(high) && value > high) return "high";
  if (low !== null && Number.isFinite(low) && value < low) return "low";
  if (
    (low !== null && Number.isFinite(low)) ||
    (high !== null && Number.isFinite(high))
  ) {
    return "normal";
  }
  return "unscored";
}

export function enteredMeasurementCount(
  measurements: Record<string, Measurement>,
) {
  return Object.values(measurements).filter(
    (measurement) => measurement.value.trim() !== "",
  ).length;
}

export const EVIDENCE_LINKS = {
  tca: "https://reactome.org/content/detail/R-HSA-71403",
  carnitine: "https://reactome.org/content/detail/R-HSA-200425",
  betaOxidation: "https://reactome.org/content/detail/R-HSA-77289",
  organicAcids: "https://pubmed.ncbi.nlm.nih.gov/29543224/",
  pdh: "https://pubmed.ncbi.nlm.nih.gov/15562436/",
  thiamin:
    "https://ods.od.nih.gov/factsheets/Thiamin-HealthProfessional/",
  riboflavin:
    "https://ods.od.nih.gov/factsheets/Riboflavin-HealthProfessional/",
  niacin: "https://ods.od.nih.gov/factsheets/Niacin-HealthProfessional/",
  pantothenate:
    "https://ods.od.nih.gov/factsheets/PantothenicAcid-HealthProfessional/",
} as const;

