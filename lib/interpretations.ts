import {
  EVIDENCE_LINKS,
  METABOLITES,
  type MetaboliteDefinition,
} from "./metabolism";

export type MetaboliteInterpretation = {
  commonName: string;
  meaning: string;
  high: string;
  low: string;
  synergies: string;
  caution: string;
  source: string;
  sourceLabel: string;
};

const TCA_SOURCE = EVIDENCE_LINKS.tca;
const ORGANIC_SOURCE = EVIDENCE_LINKS.organicAcids;

const overrides: Record<string, Partial<MetaboliteInterpretation>> = {
  citrate: {
    commonName: "Citrate · first TCA-cycle product",
    meaning:
      "Citrate is made when acetyl-CoA joins oxaloacetate. Urine values also reflect kidney handling, diet and collection conditions.",
    high:
      "Above range is nonspecific; review aconitate and isocitrate before calling it a pathway pattern.",
    low:
      "Low urinary citrate can matter in kidney-stone assessment, but only with the correct urine collection and clinical context.",
    synergies: "Aconitate, isocitrate, oxalate and the citrate-to-oxalate context.",
  },
  aconitate: {
    commonName: "Aconitate · aconitase intermediate",
    meaning:
      "cis-Aconitate is the short-lived intermediate between citrate and isocitrate.",
    high:
      "An above-range result alone does not prove oxidation or damage to aconitase; the neighbouring citrate and isocitrate values provide the useful context.",
    low:
      "A low result can simply reflect rapid turnover or specimen handling and is not a deficiency marker.",
    synergies: "Citrate and isocitrate; the reaction uses an iron–sulfur enzyme cluster.",
  },
  isocitrate: {
    commonName: "Isocitrate · citrate isomer",
    meaning:
      "Isocitrate is oxidised to α-ketoglutarate while NADH and carbon dioxide are produced.",
    high:
      "Review it with α-ketoglutarate; the value does not directly measure isocitrate-dehydrogenase speed.",
    low:
      "Low urine excretion is not evidence of a blocked cycle by itself.",
    synergies: "Aconitate, α-ketoglutarate, NAD⁺/B3 and magnesium or manganese.",
  },
  "alpha-ketoglutarate": {
    commonName: "α-Ketoglutarate · 2-oxoglutarate",
    meaning:
      "A TCA intermediate and amino-acid carbon hub, especially for glutamate-related metabolism.",
    high:
      "Compare with isocitrate and succinate; a high urine value cannot identify a vitamin or enzyme defect alone.",
    low:
      "A low urine value is usually nonspecific and does not quantify mitochondrial reserves.",
    synergies: "Isocitrate, succinate, glutamate-family amino acids, B1, B2, B3, B5 and lipoate.",
  },
  succinate: {
    commonName: "Succinate · Complex II fuel",
    meaning:
      "Succinate links the TCA cycle to respiratory-chain Complex II as it becomes fumarate.",
    high:
      "Compare with fumarate; high urine succinate does not diagnose Complex II dysfunction.",
    low:
      "Low excretion is nonspecific and does not mean the cycle lacks succinate.",
    synergies: "α-Ketoglutarate, fumarate, FAD/B2, ubiquinone and iron–sulfur centres.",
  },
  fumarate: {
    commonName: "Fumarate · succinate oxidation product",
    meaning: "Fumarate is hydrated with water to form malate.",
    high:
      "Review with succinate and malate; a result is not a direct fumarase activity test.",
    low: "Low urine fumarate is usually nonspecific.",
    synergies: "Succinate, malate and aromatic-amino-acid entry pathways.",
  },
  malate: {
    commonName: "Malate · oxaloacetate precursor",
    meaning:
      "Malate is converted to oxaloacetate while NAD⁺ is reduced to NADH.",
    high:
      "Review with fumarate and citrate; urine malate does not measure cellular NAD⁺ availability.",
    low: "Low urine malate is usually nonspecific.",
    synergies: "Fumarate, citrate/oxaloacetate and NAD⁺ derived from niacin (B3).",
  },
  lactate: {
    commonName: "Lactate · redox partner of pyruvate",
    meaning:
      "Lactate and pyruvate interconvert through lactate dehydrogenase and the NADH/NAD⁺ redox pair.",
    high:
      "May rise with recent exercise, difficult collection, hypoxia, medicines or metabolic illness; review the specimen and pyruvate rather than interpreting it alone.",
    low: "A low urine result is rarely a standalone concern.",
    synergies: "Pyruvate, the lactate-to-pyruvate relationship and carbohydrate entry.",
  },
  pyruvate: {
    commonName: "Pyruvate · end product of glycolysis",
    meaning:
      "Pyruvate can become lactate, acetyl-CoA or oxaloacetate depending on cellular needs.",
    high:
      "Review with lactate and TCA intermediates; collection handling can strongly affect pyruvate.",
    low: "A low urine value does not show inadequate carbohydrate metabolism.",
    synergies: "Lactate, citrate, B1, B2, B3, B5 and lipoate at pyruvate dehydrogenase.",
    source: EVIDENCE_LINKS.pdh,
    sourceLabel: "Pyruvate-dehydrogenase review",
  },
  "3-hydroxybutyrate": {
    commonName: "3-Hydroxybutyrate · major ketone body",
    meaning:
      "A liver-derived fuel that commonly rises with fasting, carbohydrate restriction or prolonged exercise.",
    high:
      "Interpret with acetoacetate, glucose, symptoms and clinical context; marked ketones can be urgent in diabetes.",
    low: "Low is expected when ketone production is not active.",
    synergies: "Acetoacetate, fatty-acid oxidation and acetyl-CoA entry.",
  },
  acetoacetate: {
    commonName: "Acetoacetate · ketone body",
    meaning:
      "Acetoacetate interconverts with 3-hydroxybutyrate and can feed acetyl-CoA in extrahepatic tissues.",
    high:
      "Interpret with 3-hydroxybutyrate, glucose, fasting status and symptoms.",
    low: "Low is common outside ketosis.",
    synergies: "3-Hydroxybutyrate, fatty-acid oxidation and acetyl-CoA.",
  },
  pyroglutamate: {
    commonName: "5-Oxoproline · glutathione-cycle intermediate",
    meaning:
      "Pyroglutamate participates in the γ-glutamyl cycle used in glutathione metabolism.",
    high:
      "A high result is nonspecific; medication exposure such as repeated acetaminophen use and clinical 5-oxoprolinuria require clinician review.",
    low: "A low value is not a validated marker of excess glutathione.",
    synergies: "Glutamate-related metabolism, glycine/cysteine supply and oxidative-stress context.",
  },
  "2-hydroxyisobutyrate": {
    commonName: "2-Hydroxyisobutyrate · microbial/xenobiotic co-metabolite",
    meaning:
      "A nonspecific organic acid influenced by host, microbial and environmental metabolism.",
    high:
      "An isolated increase does not identify a toxin, microbe or blocked enzyme.",
    low: "A low or undetected value is usually not clinically interpretable.",
    synergies: "Hippurate and the broader organic-acid pattern.",
  },
  methylsuccinate: {
    commonName: "Methylsuccinate · branched dicarboxylic acid",
    meaning:
      "A minor organic acid best interpreted as part of a broader branched-chain and dicarboxylic-acid pattern.",
    high: "An isolated high result is nonspecific.",
    low: "Low or undetected is usually not clinically interpretable.",
    synergies: "Ethylmalonate, succinate and methylmalonate.",
  },
  glycerate: {
    commonName: "Glycerate · carbohydrate/serine metabolite",
    meaning:
      "Glycerate connects carbohydrate and serine-related metabolism.",
    high:
      "A marked, persistent increase can justify specialised follow-up, but a single value does not diagnose glyceric aciduria.",
    low: "Low or undetected is usually not clinically interpretable.",
    synergies: "Glycolate, lactate and the wider organic-acid profile.",
  },
  "3-hydroxyisovalerate": {
    commonName: "3-Hydroxyisovalerate · leucine breakdown product",
    meaning: "This organic acid arises in leucine catabolism.",
    high:
      "It is sometimes discussed as a functional biotin signal, but elevation is not specific enough to diagnose biotin deficiency.",
    low: "Low or undetected is usually not clinically interpretable.",
    synergies: "3-Hydroxy-3-methylglutarate, leucine metabolism and biotin-dependent carboxylation.",
  },
  methylmalonate: {
    commonName: "MMA · functional vitamin-B12 marker",
    meaning:
      "Methylmalonic acid rises when conversion of methylmalonyl-CoA to succinyl-CoA is impaired.",
    high:
      "Can support vitamin-B12 deficiency assessment, but kidney function, age and inherited disorders also affect it.",
    low: "A low result is generally reassuring and not a deficiency signal.",
    synergies: "Vitamin B12, folate/5-MTHF, odd-chain fatty acids and succinyl-CoA entry.",
    source: EVIDENCE_LINKS.vitaminB12,
    sourceLabel: "NIH vitamin B12 fact sheet",
  },
  homovanillate: {
    commonName: "Dopamine metabolite · HVA",
    meaning:
      "Homovanillic acid is a downstream breakdown product of dopamine; it is not a direct measurement of brain dopamine.",
    high:
      "Diet, medicines, specimen type and catecholamine metabolism matter; clinically marked results require the laboratory’s intended interpretation.",
    low:
      "A low urine value does not prove low brain dopamine or explain mood symptoms.",
    synergies: "VMA and the wider catecholamine-metabolite pattern.",
    source: EVIDENCE_LINKS.hva,
    sourceLabel: "Mayo Clinic Laboratories HVA guide",
  },
  "5-hiaa": {
    commonName: "Serotonin metabolite · 5-HIAA",
    meaning:
      "5-HIAA is the major urinary breakdown product of serotonin; it is not a direct measurement of brain serotonin.",
    high:
      "Serotonin-rich foods and medicines can affect urine results; use the collection instructions and laboratory interpretation.",
    low:
      "A low urine value does not prove low brain serotonin or explain mood symptoms.",
    synergies: "Diet/medicine collection context and related indole metabolites.",
    source: EVIDENCE_LINKS.fiveHiaa,
    sourceLabel: "Mayo Clinic Laboratories 5-HIAA guide",
  },
  vanillylmandelate: {
    commonName: "Catecholamine metabolite · VMA",
    meaning:
      "Vanillylmandelic acid is a breakdown product of norepinephrine and epinephrine, not a direct neurotransmitter level.",
    high:
      "Collection conditions, medicines and the clinical reason for testing determine significance.",
    low: "A low value is usually not interpreted as low adrenaline.",
    synergies: "HVA and other catecholamine metabolites.",
    source: EVIDENCE_LINKS.hva,
    sourceLabel: "Mayo Clinic Laboratories catecholamine context",
  },
  "4-hydroxyphenylacetate": {
    commonName: "4-Hydroxyphenylacetate · tyrosine/microbial co-metabolite",
    meaning:
      "A host–microbial organic acid related to aromatic amino-acid metabolism.",
    high: "An isolated increase does not identify gut permeability or a specific microbe.",
    low: "Low or undetected is usually not clinically interpretable.",
    synergies: "4-Hydroxyphenylpyruvate, hippurate and tyrosine metabolism.",
  },
  hippurate: {
    commonName: "Hippurate · glycine–benzoate conjugate",
    meaning:
      "A host–microbial co-metabolite influenced by diet, gut microbial metabolism, liver conjugation and kidney excretion.",
    high:
      "High hippurate does not by itself mean “leaky gut”; some human cohorts associate higher urine hippurate with greater microbial gene richness and metabolic health.",
    low:
      "Lower values have been associated with lower microbial diversity in some cohorts, but no individual diagnosis follows from one result.",
    synergies: "Diet/collection context, glycine conjugation and 4-hydroxyphenylacetate.",
    source: EVIDENCE_LINKS.hippurate,
    sourceLabel: "Human hippurate–microbiome study",
  },
  glycolate: {
    commonName: "Glycolate · glyoxylate-pathway metabolite",
    meaning:
      "Glycolate sits upstream of glyoxylate and oxalate metabolism.",
    high:
      "Persistent elevation is interpreted with oxalate and the laboratory method; it does not diagnose primary hyperoxaluria alone.",
    low: "Low or undetected is usually not clinically interpretable.",
    synergies: "Oxalate and glycerate.",
  },
  oxalate: {
    commonName: "Oxalate · terminal dicarboxylate",
    meaning:
      "Oxalate is an end product affected by endogenous production, diet, gut absorption and kidney excretion.",
    high:
      "High urine oxalate can increase calcium-oxalate stone risk and warrants collection-specific clinical review.",
    low: "Low is usually not a concern.",
    synergies: "Citrate, glycolate, urine volume and calcium context.",
  },
  ethylmalonate: {
    commonName: "Ethylmalonate · dicarboxylic-acid marker",
    meaning:
      "Ethylmalonate can appear in fatty-acid and short-chain acyl-CoA patterns.",
    high:
      "It can be elevated in short-chain acyl-CoA dehydrogenase-related patterns but is common and nonspecific; confirmatory testing is required.",
    low: "Low or undetected is usually not clinically interpretable.",
    synergies: "Methylsuccinate, acylcarnitines and fatty-acid oxidation context.",
  },
  "4-hydroxyphenylpyruvate": {
    commonName: "4-Hydroxyphenylpyruvate · tyrosine intermediate",
    meaning: "An intermediate in tyrosine breakdown.",
    high:
      "Review persistent elevation with related tyrosine metabolites; it does not identify one enzyme defect alone.",
    low: "Low or undetected is usually not clinically interpretable.",
    synergies: "4-Hydroxyphenylacetate and tyrosine metabolism.",
  },
  "3-hydroxy-3-methylglutarate": {
    commonName: "HMG acid · leucine/ketogenesis intermediate",
    meaning:
      "3-Hydroxy-3-methylglutarate is related to leucine breakdown and ketone/cholesterol pathway chemistry.",
    high:
      "A marked persistent result needs specialist interpretation; it does not diagnose HMG-CoA lyase deficiency by itself.",
    low: "Low or undetected is usually not clinically interpretable.",
    synergies: "3-Hydroxyisovalerate, acetoacetate and 3-hydroxybutyrate.",
  },
  dglA: {
    commonName: "DGLA · omega-6 intermediate",
    meaning:
      "Dihomo-γ-linolenic acid lies between GLA and arachidonic acid in omega-6 metabolism.",
    high:
      "Higher DGLA has been associated with insulin resistance or fatty-liver traits in some cohorts, but it does not diagnose either condition.",
    low:
      "Interpret against the laboratory’s fatty-acid panel and the neighbouring omega-6 values.",
    synergies: "Linoleic acid, GLA, arachidonic acid and fatty-acid ratios.",
    source: EVIDENCE_LINKS.dglA,
    sourceLabel: "Human DGLA association study",
  },
  "vitamin-d-25oh": {
    commonName: "25-OH vitamin D · vitamin-D status marker",
    meaning:
      "25-hydroxyvitamin D is the usual circulating marker used to assess vitamin-D status; it is not a TCA intermediate.",
    high:
      "Use the laboratory and clinician’s target; excessive supplementation can cause toxicity.",
    low:
      "A low result should be interpreted with the clinician’s target, health history and units.",
    synergies: "Calcium, kidney function, sun exposure, diet and prescribed supplementation.",
    source: "https://ods.od.nih.gov/factsheets/VitaminD-HealthProfessional/",
    sourceLabel: "NIH vitamin D fact sheet",
  },
  "5-mthf": {
    commonName: "5-MTHF · active circulating folate",
    meaning:
      "5-Methyltetrahydrofolate supports one-carbon transfer and remethylation of homocysteine; it is not a direct TCA intermediate.",
    high:
      "Interpret with the assay and supplement use; a high value does not exclude vitamin-B12 deficiency.",
    low:
      "Low folate status warrants clinician review, especially before or during pregnancy.",
    synergies: "Vitamin B12, methylmalonate and homocysteine context.",
    source: "https://ods.od.nih.gov/factsheets/Folate-HealthProfessional/",
    sourceLabel: "NIH folate fact sheet",
  },
};

const omegaRelations: Record<string, string> = {
  "alpha-linolenate": "EPA and DHA",
  "eicosatrienoate-w3": "ALA, EPA and DHA",
  epa: "ALA, omega-3 eicosatrienoic acid and DHA",
  dha: "ALA and EPA",
  "gamma-linolenate": "Linoleic acid, DGLA and arachidonic acid",
  linoleate: "GLA, DGLA and arachidonic acid",
  arachidonate: "Linoleic acid, GLA and DGLA",
};

const monoRelations: Record<string, string> = {
  myristoleate: "Myristic acid and other monounsaturated fatty acids",
  "cis10-pentadecenoate": "Pentadecanoic acid and odd-chain fatty acids",
  palmitoleate: "Palmitic acid and the palmitoleic-to-palmitic ratio",
  oleate: "Stearic acid and the oleic-to-stearic ratio",
  "cis11-eicosenoate": "Oleic, erucic and nervonic acids",
  erucate: "Eicosenoic and nervonic acids",
  nervonate: "Erucic, behenic and lignoceric acids",
};

const saturatedRelations: Record<string, string> = {
  laurate: "Myristic and palmitic acids",
  myristate: "Lauric, palmitic and myristoleic acids",
  pentadecanoate: "Heptadecanoic acid and methylmalonate/propionate context",
  palmitate: "Palmitoleic and stearic acids",
  heptadecanoate: "Pentadecanoic acid and methylmalonate/propionate context",
  stearate: "Palmitic, oleic and arachidic acids",
  arachidate: "Stearic and behenic acids",
  behenate: "Arachidic, erucic and lignoceric acids",
  lignocerate: "Behenic and nervonic acids",
};

function defaultInterpretation(
  definition: MetaboliteDefinition,
): MetaboliteInterpretation {
  const commonName = definition.shortName
    ? `${definition.shortName} · ${definition.name}`
    : definition.name;

  if (definition.category === "Krebs cycle") {
    return {
      commonName,
      meaning: "A measured intermediate in the shared mitochondrial TCA cycle.",
      high:
        "Compare it with the neighbouring measured intermediates; one urine result cannot measure reaction speed.",
      low: "Low urine excretion is not proof of a blocked cycle.",
      synergies: "The metabolites immediately before and after this step.",
      caution:
        "This is educational context, not a diagnosis or treatment recommendation.",
      source: TCA_SOURCE,
      sourceLabel: "Reactome human pathway",
    };
  }

  if (definition.category === "Fatty acids · ω3/ω6") {
    return {
      commonName,
      meaning:
        "This value describes one fatty acid within the specimen’s omega-3/omega-6 composition; specimen type and laboratory method matter.",
      high:
        "An above-range percentage or concentration can reflect diet and endogenous fatty-acid processing, but it does not diagnose inflammation or metabolic disease.",
      low:
        "Interpret a low result within the full fatty-acid panel rather than as an isolated deficiency.",
      synergies: omegaRelations[definition.id] ?? "The complete omega-3/omega-6 pattern.",
      caution:
        "Use the same specimen type, units and laboratory when comparing dates.",
      source: EVIDENCE_LINKS.fattyAcids,
      sourceLabel: "Human fatty-acid biomarker review",
    };
  }

  if (definition.category === "Fatty acids · mono") {
    return {
      commonName,
      meaning:
        "A monounsaturated fatty acid influenced by food intake, synthesis, elongation and specimen type.",
      high:
        "Above range is a composition signal, not a diagnosis; paired saturated/monounsaturated ratios are research context only.",
      low:
        "Interpret a low result within the complete fatty-acid panel.",
      synergies: monoRelations[definition.id] ?? "The complete monounsaturated-fatty-acid pattern.",
      caution:
        "Do not infer enzyme activity or dietary intake from one fatty acid alone.",
      source: EVIDENCE_LINKS.fattyAcids,
      sourceLabel: "Human fatty-acid biomarker review",
    };
  }

  if (definition.category === "Fatty acids · saturated") {
    return {
      commonName,
      meaning:
        "A saturated fatty acid influenced by diet, synthesis, chain elongation and specimen type.",
      high:
        "An above-range value is not equivalent to dietary intake and does not diagnose cardiometabolic disease.",
      low:
        "Interpret a low result with neighbouring chain lengths and the full panel.",
      synergies: saturatedRelations[definition.id] ?? "The complete saturated-fatty-acid pattern.",
      caution:
        "Use the same specimen type, units and laboratory when comparing dates.",
      source: EVIDENCE_LINKS.fattyAcids,
      sourceLabel: "Human fatty-acid biomarker review",
    };
  }

  return {
    commonName,
    meaning:
      "This organic-acid result is most useful as one part of a laboratory pattern.",
    high:
      "An isolated above-range value is nonspecific and does not diagnose a blocked enzyme or nutrient deficiency.",
    low: "A low or undetected value is usually not interpretable on its own.",
    synergies: "Neighbouring metabolites and the wider organic-acid profile.",
    caution:
      "Interpret with the specimen type, units, laboratory range, medicines, diet and clinical context.",
    source: ORGANIC_SOURCE,
    sourceLabel: "ACMG organic-acid laboratory standard",
  };
}

export function getMetaboliteInterpretation(
  definitionOrId: MetaboliteDefinition | string,
): MetaboliteInterpretation {
  const definition =
    typeof definitionOrId === "string"
      ? METABOLITES.find((item) => item.id === definitionOrId)
      : definitionOrId;
  if (!definition) {
    throw new Error(`Unknown metabolite: ${definitionOrId}`);
  }

  const fallback = defaultInterpretation(definition);
  return {
    ...fallback,
    ...overrides[definition.id],
    caution:
      overrides[definition.id]?.caution ??
      fallback.caution,
    source: overrides[definition.id]?.source ?? fallback.source,
    sourceLabel:
      overrides[definition.id]?.sourceLabel ??
      fallback.sourceLabel,
  };
}

export const INTERPRETATION_COUNT = METABOLITES.filter((definition) =>
  Boolean(getMetaboliteInterpretation(definition)),
).length;
