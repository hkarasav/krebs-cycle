"use client";

import { useEffect, useMemo, useState } from "react";
import MetaboliteTooltip from "./MetaboliteTooltip";
import { trajectoryReview } from '../../lib/trajectory-review';
import { measurementContext, trajectoryUnitKey } from '../../lib/measurement-context';
import ModalDrawer from "./ModalDrawer";
import { examinationValidationIssues, outcomeValue, outcomeResultLabel, validSampleDate } from "../../lib/examination-validation";
import { displayDate } from "../../lib/date-format";
import { handoffMeasurementLines } from "../../lib/clinician-handoff";
import { createReportTranslation, useLanguage } from "./LanguageProvider";
import {
  comparableOutcomeChange,
  comparisonQuality,
  historyContextIssues,
  displayNumber,
  metaboliteChanges,
  normalizeLongitudinalDataset,
  recordedMetaboliteComparisons,
  sortedDatasets,
  sameExamination,
} from "../../lib/longitudinal";
import {
  CATEGORY_ORDER,
  METABOLITES,
  measurementStatus,
  measurementResultLabel,
  measuredNumericValue,
  parseLocalizedNumber,
  type DatasetPayload,
  type MetaboliteCategory,
  type RangeBasis,
} from "../../lib/metabolism";

const DEMO_SERIES: DatasetPayload[] = [
  {
    name: "Baseline",
    sampleDate: "2025-08-01",
    labName: "Illustrative laboratory",
    notes: "Fictional values for the longitudinal demonstration.",
    sampleContext: {
      specimenType: "Urine",
      laboratoryMethod: "GC-MS organic-acid panel",
      collectionKind: "First morning spot",
      collectionTime: "07:30",
      fastingHours: "10",
      urineNormalization: "Creatinine corrected",
      exercise: "Usual activity",
      recentIllness: "",
      medicationContext: "No change",
      menstrualContext: "Not recorded",
    },
    intervention: {
      planName: "Clinician-guided Mediterranean pattern",
      startDate: "2025-08-08",
      foodsIncreased: "Legumes, vegetables, fish",
      foodsReduced: "Ultra-processed snacks",
      supplements: "Recorded by clinician",
      medicationChanges: "None",
      exerciseChanges: "Three walks weekly",
      adherence: "",
      significantEvents: "",
      clinicianNote: "Illustrative plan only; not dietary advice.",
    },
    outcomes: {
      energy: "4",
      sleep: "5",
      digestion: "4",
      mood: "6",
      exerciseTolerance: "4",
      pain: "4",
      weightKg: "79,4",
      waistCm: "94",
      primaryGoals: "Energy, digestion, exercise tolerance",
    },
    measurements: {
      citrate: { value: "460", unit: "mmol/mol Cr", low: "100", high: "350" },
      aconitate: { value: "38", unit: "mmol/mol Cr", low: "10", high: "30" },
      isocitrate: { value: "26", unit: "mmol/mol Cr", low: "10", high: "35" },
      "alpha-ketoglutarate": { value: "180", unit: "mmol/mol Cr", low: "20", high: "100" },
      succinate: { value: "52", unit: "mmol/mol Cr", low: "5", high: "40" },
      fumarate: { value: "8", unit: "mmol/mol Cr", low: "2", high: "15" },
      malate: { value: "7", unit: "mmol/mol Cr", low: "2", high: "15" },
    },
  },
  {
    name: "Month 4",
    sampleDate: "2025-12-01",
    labName: "Illustrative laboratory",
    notes: "Fictional values for the longitudinal demonstration.",
    sampleContext: {
      specimenType: "Urine",
      laboratoryMethod: "GC-MS organic-acid panel",
      collectionKind: "First morning spot",
      collectionTime: "07:40",
      fastingHours: "10",
      urineNormalization: "Creatinine corrected",
      exercise: "No intense exercise for 36 hours",
      recentIllness: "",
      medicationContext: "No change",
      menstrualContext: "Not recorded",
    },
    intervention: {
      planName: "Clinician-guided Mediterranean pattern",
      startDate: "2025-08-08",
      foodsIncreased: "Legumes, vegetables, fish",
      foodsReduced: "Ultra-processed snacks",
      supplements: "Recorded by clinician",
      medicationChanges: "None",
      exerciseChanges: "Three walks weekly",
      adherence: "78",
      significantEvents: "One week of travel",
      clinicianNote: "Continue and reassess tolerability.",
    },
    outcomes: {
      energy: "6",
      sleep: "6",
      digestion: "6",
      mood: "7",
      exerciseTolerance: "6",
      pain: "3",
      weightKg: "77,8",
      waistCm: "91",
      primaryGoals: "Energy, digestion, exercise tolerance",
    },
    measurements: {
      citrate: { value: "390", unit: "mmol/mol Cr", low: "100", high: "350" },
      aconitate: { value: "31", unit: "mmol/mol Cr", low: "10", high: "30" },
      isocitrate: { value: "29", unit: "mmol/mol Cr", low: "10", high: "35" },
      "alpha-ketoglutarate": { value: "132", unit: "mmol/mol Cr", low: "20", high: "100" },
      succinate: { value: "41", unit: "mmol/mol Cr", low: "5", high: "40" },
      fumarate: { value: "9", unit: "mmol/mol Cr", low: "2", high: "15" },
      malate: { value: "8", unit: "mmol/mol Cr", low: "2", high: "15" },
    },
  },
  {
    name: "Month 8",
    sampleDate: "2026-04-01",
    labName: "Illustrative laboratory",
    notes: "Fictional values for the longitudinal demonstration.",
    sampleContext: {
      specimenType: "Urine",
      laboratoryMethod: "GC-MS organic-acid panel",
      collectionKind: "First morning spot",
      collectionTime: "07:25",
      fastingHours: "11",
      urineNormalization: "Creatinine corrected",
      exercise: "No intense exercise for 36 hours",
      recentIllness: "",
      medicationContext: "No change",
      menstrualContext: "Not recorded",
    },
    intervention: {
      planName: "Clinician-guided Mediterranean pattern v2",
      startDate: "2026-01-12",
      foodsIncreased: "Same plan, more meal consistency",
      foodsReduced: "Late evening meals",
      supplements: "Recorded by clinician",
      medicationChanges: "None",
      exerciseChanges: "Walking plus two strength sessions",
      adherence: "86",
      significantEvents: "",
      clinicianNote: "Illustrative plan only; not dietary advice.",
    },
    outcomes: {
      energy: "7",
      sleep: "7",
      digestion: "7",
      mood: "7",
      exerciseTolerance: "7",
      pain: "2",
      weightKg: "76,9",
      waistCm: "89",
      primaryGoals: "Energy, digestion, exercise tolerance",
    },
    measurements: {
      citrate: { value: "342", unit: "mmol/mol Cr", low: "100", high: "350" },
      aconitate: { value: "27", unit: "mmol/mol Cr", low: "10", high: "30" },
      isocitrate: { value: "30", unit: "mmol/mol Cr", low: "10", high: "35" },
      "alpha-ketoglutarate": { value: "106", unit: "mmol/mol Cr", low: "20", high: "100" },
      succinate: { value: "34", unit: "mmol/mol Cr", low: "5", high: "40" },
      fumarate: { value: "10", unit: "mmol/mol Cr", low: "2", high: "15" },
      malate: { value: "9", unit: "mmol/mol Cr", low: "2", high: "15" },
    },
  },
  {
    name: "Month 12",
    sampleDate: "2026-08-01",
    labName: "Illustrative laboratory",
    notes: "Fictional values for the longitudinal demonstration.",
    sampleContext: {
      specimenType: "Urine",
      laboratoryMethod: "GC-MS organic-acid panel",
      collectionKind: "First morning spot",
      collectionTime: "07:30",
      fastingHours: "10",
      urineNormalization: "Creatinine corrected",
      exercise: "No intense exercise for 36 hours",
      recentIllness: "",
      medicationContext: "No change",
      menstrualContext: "Not recorded",
    },
    intervention: {
      planName: "Clinician-guided Mediterranean pattern v2",
      startDate: "2026-01-12",
      foodsIncreased: "Same plan, more meal consistency",
      foodsReduced: "Late evening meals",
      supplements: "Recorded by clinician",
      medicationChanges: "None",
      exerciseChanges: "Walking plus two strength sessions",
      adherence: "88",
      significantEvents: "",
      clinicianNote: "Review sustained changes at the next visit.",
    },
    outcomes: {
      energy: "8",
      sleep: "7",
      digestion: "8",
      mood: "8",
      exerciseTolerance: "8",
      pain: "2",
      weightKg: "76,2",
      waistCm: "87",
      primaryGoals: "Energy, digestion, exercise tolerance",
    },
    measurements: {
      citrate: { value: "318", unit: "mmol/mol Cr", low: "100", high: "350" },
      aconitate: { value: "25", unit: "mmol/mol Cr", low: "10", high: "30" },
      isocitrate: { value: "31", unit: "mmol/mol Cr", low: "10", high: "35" },
      "alpha-ketoglutarate": { value: "94", unit: "mmol/mol Cr", low: "20", high: "100" },
      succinate: { value: "31", unit: "mmol/mol Cr", low: "5", high: "40" },
      fumarate: { value: "10", unit: "mmol/mol Cr", low: "2", high: "15" },
      malate: { value: "9", unit: "mmol/mol Cr", low: "2", high: "15" },
    },
  },
].map(normalizeLongitudinalDataset);

function dateLabel(value: string) {
  if (!value) return "Date not recorded";
  if (!validSampleDate(value)) return "Invalid date — review examination";
  return displayDate(value);
}

function idFor(dataset: DatasetPayload, index: number) {
  return dataset.id ?? `${dataset.sampleDate}-${dataset.name}-${index}`;
}

function elapsedLabel(baseline: DatasetPayload | undefined, item: DatasetPayload, index: number) {
  if (index === 0) return "Baseline";
  if (!baseline || !validSampleDate(baseline.sampleDate) || !validSampleDate(item.sampleDate)) return `Follow-up ${index}`;
  const start = new Date(`${baseline.sampleDate}T00:00:00Z`).getTime();
  const end = new Date(`${item.sampleDate}T00:00:00Z`).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return `Follow-up ${index}`;
  }
  const days = Math.round((end - start) / 86_400_000);
  return days < 45 ? `Day ${days}` : `Month ${Math.max(1, Math.round(days / 30.4375))}`;
}

function comparisonSpanLabel(from: DatasetPayload | undefined, to: DatasetPayload | undefined) {
  if (sameExamination(from, to)) return "Same examination — choose another";
  if (!from || !to || !validSampleDate(from.sampleDate) || !validSampleDate(to.sampleDate)) return "Dates incomplete or invalid";
  const start = new Date(`${from.sampleDate}T00:00:00Z`).getTime();
  const end = new Date(`${to.sampleDate}T00:00:00Z`).getTime();
  if (!Number.isFinite(start) || !Number.isFinite(end)) return "Dates incomplete";
  const days = Math.round(Math.abs(end - start) / 86_400_000);
  if (days === 0) return "Same date · different examinations";
  const span = days < 45 ? `${days} day${days === 1 ? "" : "s"}` : `${Math.max(1, Math.round(days / 30.4375))} months`;
  return end < start ? `${span} · reverse order` : `${span} apart`;
}

const TRAJECTORY_CATEGORY_KEY = "mitotrace-trajectory-category";
const TRAJECTORY_RESULTS_KEY = "mitotrace-trajectory-results-only";
const TRAJECTORY_FAVOURITES_KEY = "mitotrace-trajectory-favourites";
type TrajectoryCategory = "All categories" | MetaboliteCategory;

const OUTCOME_SERIES = [
  { key: "energy", label: "Energy", unit: "/10", maximum: 10 },
  { key: "sleep", label: "Sleep", unit: "/10", maximum: 10 },
  { key: "digestion", label: "Digestion", unit: "/10", maximum: 10 },
  { key: "mood", label: "Mood", unit: "/10", maximum: 10 },
  { key: "exerciseTolerance", label: "Exercise tolerance", unit: "/10", maximum: 10 },
  { key: "pain", label: "Pain", unit: "/10", maximum: 10 },
  { key: "weightKg", label: "Weight", unit: "kg" },
  { key: "waistCm", label: "Waist", unit: "cm" },
] as const;

function bytesToBase64(value: Uint8Array) {
  let binary = "";
  value.forEach((byte) => { binary += String.fromCharCode(byte); });
  return window.btoa(binary);
}

function comparisonCsvCell(value: string | number) {
  const text = String(value);
  const spreadsheetSafe = /^[=+@]/.test(text) || /^-(?!\d+(?:[.,]\d+)?$)/.test(text)
    ? `'${text}`
    : text;
  return `"${spreadsheetSafe.replaceAll('"', '""')}"`;
}

function encryptedPackageHtml(ciphertext: string, salt: string, iv: string, language: "en" | "el") {
  const copy = language === "el"
    ? { title: "Κρυπτογραφημένο πακέτο κλινικού ιατρού MitoTrace", heading: "Πακέτο κλινικού ιατρού MitoTrace", intro: "Αυτό το αρχείο είναι κρυπτογραφημένο. Εισαγάγετε τη φράση πρόσβασης που σας έδωσε ξεχωριστά ο ασθενής.", label: "Φράση πρόσβασης πακέτου", unlock: "Ξεκλείδωμα αναφοράς", error: "Η φράση πρόσβασης είναι λανθασμένη ή το πακέτο έχει υποστεί ζημιά." }
    : { title: "MitoTrace encrypted clinician package", heading: "MitoTrace clinician package", intro: "This file is encrypted. Enter the passphrase supplied separately by the patient.", label: "Package passphrase", unlock: "Unlock report", error: "The passphrase is incorrect or this package is damaged." };
  return `<!doctype html><html lang="${language}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${copy.title}</title><style>body{margin:0;background:#f3efe6;color:#172337;font:16px/1.55 system-ui,sans-serif}.shell{max-width:780px;margin:7vh auto;padding:36px;background:#fffdf8;border:1px solid #d9d5ca;border-radius:18px;box-shadow:0 20px 60px #1b28351a}h1{font:42px/1.05 Georgia,serif;margin:0 0 12px}p{color:#516072}label{display:grid;gap:7px;font-weight:750}input{padding:12px;border:1px solid #b8b4a9;border-radius:9px;font:inherit}button{margin-top:12px;padding:12px 16px;border:0;border-radius:9px;background:#315f82;color:white;font-weight:800;cursor:pointer}pre{display:none;margin-top:28px;padding-top:24px;border-top:1px solid #d9d5ca;white-space:pre-wrap;font:14px/1.6 system-ui,sans-serif}.error{color:#b33e39;font-weight:700}@media print{label,button,.intro,.error{display:none}.shell{max-width:none;margin:0;border:0;box-shadow:none}pre{display:block!important}}</style></head><body><main class="shell"><h1>${copy.heading}</h1><p class="intro">${copy.intro}</p><label>${copy.label}<input id="pass" type="password" autocomplete="current-password"></label><button id="unlock">${copy.unlock}</button><p id="error" class="error" role="alert"></p><pre id="report"></pre></main><script>const cipher=${JSON.stringify(ciphertext)},salt=${JSON.stringify(salt)},iv=${JSON.stringify(iv)},errorCopy=${JSON.stringify(copy.error)};const from64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));document.getElementById('unlock').onclick=async()=>{const error=document.getElementById('error'),report=document.getElementById('report');error.textContent='';try{const pass=document.getElementById('pass').value;const material=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);const key=await crypto.subtle.deriveKey({name:'PBKDF2',salt:from64(salt),iterations:250000,hash:'SHA-256'},material,{name:'AES-GCM',length:256},false,['decrypt']);const plain=await crypto.subtle.decrypt({name:'AES-GCM',iv:from64(iv)},key,from64(cipher));report.textContent=new TextDecoder().decode(plain);report.style.display='block';document.querySelector('label').style.display='none';document.getElementById('unlock').style.display='none'}catch{error.textContent=errorCopy}};</script></body></html>`;
}

export default function LongitudinalDashboard({
  datasets,
  current,
  isDemo,
  rangeBasis,
  onLoad,
  onEdit,
  onReviewExamination,
}: {
  datasets: DatasetPayload[];
  current: DatasetPayload;
  isDemo: boolean;
  rangeBasis: RangeBasis;
  onLoad: (dataset: DatasetPayload, demo: boolean) => void;
  onEdit: () => void;
  onReviewExamination?: (dataset: DatasetPayload, demo: boolean) => void;
}) {
  const { language } = useLanguage();
  const usingDemo = isDemo || datasets.length < 2;
  const timeline = useMemo(
    () => sortedDatasets(usingDemo ? DEMO_SERIES : datasets).map(normalizeLongitudinalDataset),
    [datasets, usingDemo],
  );
  const [fromId, setFromId] = useState("");
  const [toId, setToId] = useState("");
  const [playing, setPlaying] = useState(false);
  const [playIndex, setPlayIndex] = useState(0);
  const [trendCategory, setTrendCategory] =
    useState<TrajectoryCategory>("Krebs cycle");
  const [trajectoryQuery, setTrajectoryQuery] = useState("");
  const [measuredOnly, setMeasuredOnly] = useState(false);
  const [changeCategory, setChangeCategory] = useState<"All" | MetaboliteCategory>("All");
  const [changeStatus, setChangeStatus] = useState<"all" | "improved" | "new" | "persistent" | "changed" | "range-needed" | "not-comparable">("all");
  const [showAllChanges, setShowAllChanges] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportPrinting, setReportPrinting] = useState(false);
  const [reportSections, setReportSections] = useState({ comparison: true, context: true, outcomes: true, trajectory: true });
  const [favouriteIds, setFavouriteIds] = useState<string[]>([]);
  const [favouritesOnly, setFavouritesOnly] = useState(false);
  const [sharePassphrase, setSharePassphrase] = useState("");
  const [sharePassphraseAgain, setSharePassphraseAgain] = useState("");
  const [shareMessage, setShareMessage] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const savedCategory = window.localStorage.getItem(TRAJECTORY_CATEGORY_KEY);
      if (
        savedCategory === "All categories" ||
        CATEGORY_ORDER.includes(savedCategory as MetaboliteCategory)
      ) {
        setTrendCategory(savedCategory as TrajectoryCategory);
      }
      setMeasuredOnly(window.localStorage.getItem(TRAJECTORY_RESULTS_KEY) === "true");
      try {
        const stored = JSON.parse(window.localStorage.getItem(TRAJECTORY_FAVOURITES_KEY) || "[]") as string[];
        setFavouriteIds(stored.filter((id) => METABOLITES.some((item) => item.id === id)));
      } catch { setFavouriteIds([]); }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!reportPrinting) return;
    const finish = () => setReportPrinting(false);
    window.addEventListener("afterprint", finish, { once: true });
    return () => window.removeEventListener("afterprint", finish);
  }, [reportPrinting]);

  const categoryMetabolites = useMemo(
    () => favouritesOnly
      ? METABOLITES.filter((item) => favouriteIds.includes(item.id))
      : trendCategory === "All categories"
        ? METABOLITES
        : METABOLITES.filter((item) => item.category === trendCategory),
    [favouriteIds, favouritesOnly, trendCategory],
  );
  const searchedMetabolites = useMemo(() => {
    const query = trajectoryQuery.trim().toLocaleLowerCase();
    if (!query) return categoryMetabolites;
    return categoryMetabolites.filter((item) =>
      [item.name, item.shortName, item.id, item.category, ...(item.aliases ?? [])]
        .filter(Boolean)
        .some((label) => label!.toLocaleLowerCase().includes(query)),
    );
  }, [categoryMetabolites, trajectoryQuery]);
  const measuredMetabolites = useMemo(
    () => searchedMetabolites.filter((definition) =>
      timeline.some(
        (item) => !["unmeasured", "not-tested"].includes(measurementStatus(item.measurements[definition.id], rangeBasis)),
      ),
    ),
    [rangeBasis, searchedMetabolites, timeline],
  );
  const trendMetabolites = measuredOnly ? measuredMetabolites : searchedMetabolites;

  useEffect(() => {
    if (!playing || timeline.length < 2) return;
    const timer = window.setInterval(() => {
      setPlayIndex((index) => {
        const next = (index + 1) % timeline.length;
        onLoad(timeline[next], usingDemo);
        return next;
      });
    }, 1500);
    return () => window.clearInterval(timer);
  }, [onLoad, playing, timeline, usingDemo]);

  const fallbackFromId = timeline[0] ? idFor(timeline[0], 0) : "";
  const fallbackToId = timeline.at(-1)
    ? idFor(timeline.at(-1)!, timeline.length - 1)
    : "";
  const selectedFromId = timeline.some((item, index) => idFor(item, index) === fromId)
    ? fromId
    : fallbackFromId;
  const selectedToId = timeline.some((item, index) => idFor(item, index) === toId)
    ? toId
    : fallbackToId;
  const fromIndex = timeline.findIndex((item, index) => idFor(item, index) === selectedFromId);
  const toIndex = timeline.findIndex((item, index) => idFor(item, index) === selectedToId);
  const earlier = timeline[fromIndex >= 0 ? fromIndex : 0];
  const later = timeline[toIndex >= 0 ? toIndex : timeline.length - 1];
  const changes = metaboliteChanges(earlier, later, rangeBasis);
  const comparisonRows = recordedMetaboliteComparisons(earlier, later, rangeBasis);
  const quality = comparisonQuality(earlier, later);
  const improved = changes.filter((item) => item.classification === "improved");
  const newlyOutside = changes.filter((item) => item.classification === "new");
  const persistent = changes.filter((item) => item.classification === "persistent");
  const selfComparison = sameExamination(earlier, later);
  const exportDisabled = usingDemo || selfComparison || !comparisonRows.length;
  const exportDisabledReason = usingDemo
    ? (language === "el" ? "Φορτώστε μία αποθηκευμένη εξέταση για εξαγωγή της ιδιωτικής σύγκρισης." : "Load a saved examination to export your private comparison.")
    : selfComparison
      ? (language === "el" ? "Επιλέξτε δύο διαφορετικές εξετάσεις." : "Select two different examinations.")
      : !comparisonRows.length
        ? (language === "el" ? "Δεν υπάρχουν αριθμητικά αποτελέσματα με την ίδια καταγεγραμμένη μονάδα και στις δύο εξετάσεις." : "No numerical results with the same recorded unit are available in both examinations.")
        : "";
  const outcomeChange = selfComparison ? null : comparableOutcomeChange(
    earlier?.outcomes,
    later?.outcomes,
  );
  const maxChange = Math.max(...comparisonRows.map((item) => Math.abs(item.percent ?? 0)), 1);
  const qualityAudit = useMemo(() => {
    const missingDates = timeline.filter((item) => !validSampleDate(item.sampleDate)).length;
    const invalidFields = [...new Set(timeline.flatMap(examinationValidationIssues))];
    const missingUnits = timeline.reduce((total, item) => total + Object.values(item.measurements).filter((measurement) => measuredNumericValue(measurement) !== null && !measurement.unit?.trim()).length, 0);
    const dateCounts = new Map<string, number>();
    timeline.forEach((item) => { if (item.sampleDate) dateCounts.set(item.sampleDate, (dateCounts.get(item.sampleDate) ?? 0) + 1); });
    const duplicateDates = [...dateCounts.values()].filter((count) => count > 1).length;
    const methods = new Set(timeline.map((item) => item.sampleContext?.laboratoryMethod?.trim()).filter(Boolean));
    const missingRanges = timeline.reduce((total, item) => total + Object.values(item.measurements).filter((measurement) => {
      const value = measuredNumericValue(measurement);
      const hasRange = rangeBasis === "lab" ? measurement.low || measurement.high : measurement.doctorLow || measurement.doctorHigh;
      return value !== null && !hasRange;
    }).length, 0);
    const mixedUnits = METABOLITES.filter((definition) => new Set(timeline.filter((item) => measuredNumericValue(item.measurements[definition.id]) !== null).map((item) => item.measurements[definition.id]?.unit?.trim().toLowerCase()).filter(Boolean)).size > 1).length;
    const issues = [
      missingDates ? `${missingDates} examination dates are missing or invalid` : "",
      missingUnits ? `${missingUnits} measured results have no recorded unit` : "",
      ...invalidFields,
      duplicateDates ? `${duplicateDates} duplicate examination date${duplicateDates === 1 ? "" : "s"}` : "",
      methods.size > 1 ? `${methods.size} different laboratory methods recorded` : "",
      missingRanges ? `${missingRanges} measured result${missingRanges === 1 ? " has" : "s have"} no selected range` : "",
      mixedUnits ? `${mixedUnits} metabolite${mixedUnits === 1 ? " has" : "s have"} incompatible units across visits` : "",
    ].filter(Boolean);
    return { issues, score: Math.max(0, 100 - missingDates * 12 - duplicateDates * 10 - Math.max(0, methods.size - 1) * 8 - Math.min(35, missingRanges * 2) - Math.min(25, mixedUnits * 5) - Math.min(25, missingUnits * 5) - Math.min(25, invalidFields.length * 5)) };
  }, [rangeBasis, timeline]);
  const filteredChanges = comparisonRows.filter((item) => {
    const definition = METABOLITES.find((candidate) => candidate.id === item.id);
    const categoryMatches = changeCategory === "All" || definition?.category === changeCategory;
    return categoryMatches && (changeStatus === "all" || item.classification === changeStatus);
  });
  const visibleChanges = showAllChanges ? filteredChanges : filteredChanges.slice(0, 9);

  function downloadComparisonCsv() {
    if (exportDisabled || !earlier || !later) return;
    const headers = [
      "Compare from", "From date", "From laboratory", "Compare to", "To date",
      "To laboratory", "Comparison span", "Range basis", "Comparison quality",
      "Quality score percent", "Context recorded percent", "Recorded context match percent",
      "Quality reasons", "Shared outcome domains", "Comparable outcome change",
      "Metabolite ID", "Metabolite", "Category", "Earlier value", "Later value",
      "Unit", "Earlier status", "Later status", "Comparability", "Comparability reasons", "Classification", "Absolute change",
      "Percent change",
    ];
    const rows = comparisonRows.map((item) => {
      const definition = METABOLITES.find((candidate) => candidate.id === item.id);
      return [
        earlier.name, displayDate(earlier.sampleDate), earlier.labName, later.name, displayDate(later.sampleDate),
        later.labName, comparisonSpanLabel(earlier, later),
        rangeBasis === "lab" ? "Laboratory range" : "Doctor target",
        quality.label, quality.score, quality.completenessScore, quality.matchScore ?? "",
        quality.reasons.join(" | "), outcomeChange?.domains.join(" | ") ?? "",
        outcomeChange ? displayNumber(outcomeChange.delta) : "", item.id, item.name,
        definition?.category ?? "", earlier.measurements[item.id]?.value ?? item.earlierValue,
        later.measurements[item.id]?.value ?? item.laterValue, item.unit,
        item.earlierStatus, item.laterStatus, item.comparable ? "verified for numerical comparison" : "not verified",
        item.contextIssues.join(" | "), item.classification === "new" ? "newly outside" : item.classification,
        displayNumber(item.delta), item.percent === null ? "" : displayNumber(item.percent),
      ];
    });
    const csv = [headers, ...rows]
      .map((row) => row.map(comparisonCsvCell).join(";"))
      .join("\r\n");
    const url = URL.createObjectURL(new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `mitotrace-comparison-${earlier.sampleDate || "from"}-to-${later.sampleDate || "to"}.csv`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
  }

  function focusTrajectoryMetabolite(id: string) {
    const definition = METABOLITES.find((candidate) => candidate.id === id);
    if (!definition) return;
    setTrendCategory(definition.category);
    setFavouritesOnly(false);
    setMeasuredOnly(false);
    window.localStorage.setItem(TRAJECTORY_CATEGORY_KEY, definition.category);
    window.localStorage.setItem(TRAJECTORY_RESULTS_KEY, "false");
    window.setTimeout(() => document.getElementById(`trajectory-${id}`)?.scrollIntoView({ behavior: "smooth", block: "center" }), 50);
  }

  function toggleFavourite(id: string) {
    setFavouriteIds((current) => {
      const next = current.includes(id) ? current.filter((item) => item !== id) : [...current, id];
      try { window.localStorage.setItem(TRAJECTORY_FAVOURITES_KEY, JSON.stringify(next)); } catch { /* Preference remains active for this session. */ }
      return next;
    });
  }

  async function downloadEncryptedClinicianPackage() {
    const translation = createReportTranslation(language);
    const recorded = translation.recorded;
    if (usingDemo) return;
    if (selfComparison) return;
    if (sharePassphrase.length < 12) { setShareMessage("Use a passphrase of at least 12 characters."); return; }
    if (sharePassphrase !== sharePassphraseAgain) { setShareMessage("The two passphrases do not match."); return; }
    const lines = [
      "MITOTRACE CLINICIAN HANDOFF",
      `Created: ${new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeStyle: "short" }).format(new Date())}`,
      "",
      `Comparison: ${earlier ? recorded(earlier.name) : "Not recorded"} (${dateLabel(earlier?.sampleDate ?? "")}) → ${later ? recorded(later.name) : "Not recorded"} (${dateLabel(later?.sampleDate ?? "")})`,
      `Range basis: ${rangeBasis === "lab" ? "Laboratory range" : "Doctor target"}`,
      `Comparison cautions: ${quality.reasons.join(" ")}`,
      `Comparison quality: ${quality.label} · context recorded ${quality.completenessScore}% · recorded context matching ${quality.matchScore === null ? "not available" : `${quality.matchScore}%`} · ${comparisonSpanLabel(earlier, later)}`,
      `Comparable outcome change: ${outcomeChange ? `${outcomeChange.delta >= 0 ? "+" : ""}${displayNumber(outcomeChange.delta)} across ${outcomeChange.domains.join(", ")}` : "Not available; no scored outcome domain was recorded at both examinations"}`,
      "",
    ];
    if (reportSections.comparison) {
      lines.push(...handoffMeasurementLines(earlier, later, rangeBasis, recorded));
      lines.push("MEASURED CHANGES", ...changes.map((item) => `${item.name}: ${item.percent === null ? displayNumber(item.delta) : `${item.percent >= 0 ? "+" : ""}${displayNumber(item.percent)}%`} · ${item.classification.replace("new", "newly outside").replace("range-needed", "range review needed for classification")}`), "");
    }
    if (reportSections.context) {
      const field = (value: string | undefined) => value ? recorded(value) : "Not recorded";
      lines.push("COLLECTION AND INTERVENTION CONTEXT", `Earlier laboratory: ${field(earlier?.labName)}`, `Later laboratory: ${field(later?.labName)}`, `Later method: ${field(later?.sampleContext?.laboratoryMethod)}`, `Intervention: ${field(later?.intervention?.planName)}`, `Foods increased: ${field(later?.intervention?.foodsIncreased)}`, `Foods reduced: ${field(later?.intervention?.foodsReduced)}`, `Medication changes: ${field(later?.intervention?.medicationChanges)}`, "");
    }
    if (reportSections.outcomes) {
      lines.push("PATIENT OUTCOMES", ...OUTCOME_SERIES.map((definition) => `${definition.label}: ${timeline.map((item) => `${recorded(item.name)} ${outcomeResultLabel(definition.key, item.outcomes?.[definition.key], definition.unit)}`).join(" · ")}`), "");
    }
    if (reportSections.trajectory) {
      lines.push(`${favouritesOnly ? "FAVOURITE" : trendCategory.toUpperCase()} METABOLITE TRAJECTORY`, ...trendMetabolites.map((definition) => `${definition.name}: ${timeline.map((item) => `${recorded(item.name)} ${recorded(measurementResultLabel(item.measurements[definition.id]))}`).join(" · ")}`), "");
    }
    lines.push("INTERPRETATION BOUNDARY", "This report compares reported concentrations and patterns. It does not calculate metabolic flux, diagnose an enzyme defect, or prove that a dietary change caused a laboratory change. Unexpected or persistent results belong in clinician review.");
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const material = await crypto.subtle.importKey("raw", new TextEncoder().encode(sharePassphrase), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ name: "PBKDF2", salt, iterations: 250_000, hash: "SHA-256" }, material, { name: "AES-GCM", length: 256 }, false, ["encrypt"]);
    const reportText = translation.render(lines.join("\n"));
    const encrypted = await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, new TextEncoder().encode(reportText));
    const html = encryptedPackageHtml(bytesToBase64(new Uint8Array(encrypted)), bytesToBase64(salt), bytesToBase64(iv), language);
    const url = URL.createObjectURL(new Blob([html], { type: "text/html" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `mitotrace-clinician-package-${new Date().toISOString().slice(0, 10)}.html`;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1_000);
    setSharePassphrase("");
    setSharePassphraseAgain("");
    setShareMessage("Encrypted package downloaded. Send its passphrase through a different secure channel.");
  }

  return (
    <section
      className={`longitudinal-section ${reportPrinting ? `report-printing ${Object.entries(reportSections).filter(([, enabled]) => !enabled).map(([key]) => `report-hide-${key}`).join(" ")}` : ""}`}
      id="timeline"
    >
      <div className="timeline-heading">
        <div>
          <span className="section-kicker">Your longitudinal review</span>
          <h2>See what changed—and how trustworthy the comparison is.</h2>
          <p>
            Results are shown as measured abundance or urinary excretion, not
            reaction speed. Diet and symptoms are placed on the same timeline
            without claiming that one caused the other.
          </p>
        </div>
        <div className="timeline-actions">
          <button
            className="button secondary"
            onClick={() => {
              setPlaying((value) => !value);
              if (!playing) {
                setPlayIndex(0);
                onLoad(timeline[0], usingDemo);
              }
            }}
            disabled={timeline.length < 2}
          >
            {playing ? "Pause timeline" : "Play cycle changes"}
          </button>
          <span className={`disabled-button-tooltip${exportDisabled ? " is-disabled" : ""}`} tabIndex={exportDisabled ? 0 : undefined}>
            <button
              className="button secondary"
              onClick={downloadComparisonCsv}
              disabled={exportDisabled}
              aria-describedby={exportDisabled ? "comparison-export-help" : undefined}
            >
              Export comparison CSV
            </button>
            {exportDisabled && <span id="comparison-export-help" className="disabled-button-tooltip-content" role="tooltip">{exportDisabledReason}</span>}
          </span>
          <button className="button primary" disabled={usingDemo || selfComparison} title={usingDemo || selfComparison ? "Save and select two different real examinations to create a clinician report" : undefined} onClick={() => { if (!usingDemo && !selfComparison) setReportOpen(true); }}>
            Clinician report
          </button>
        </div>
      </div>

      {usingDemo && (
        <div className="demo-timeline-note">
          <strong>Illustrative 12-month story</strong>
          <span>
            Save at least two examinations to replace this fictional series with your private timeline.
            Clinician reports are unavailable for fictional data.
          </span>
          <button onClick={onEdit}>Add my first examination</button>
        </div>
      )}

      <div className="timepoint-rail" aria-label="Examination timeline">
        {timeline.map((item, index) => {
          const active = current.sampleDate === item.sampleDate && current.name === item.name;
          return (
            <button
              key={idFor(item, index)}
              className={active || (playing && index === playIndex) ? "active" : ""}
              aria-current={active || (playing && index === playIndex) ? "date" : undefined}
              aria-label={`${elapsedLabel(timeline[0], item, index)}: ${item.name}, ${dateLabel(item.sampleDate)}`}
              onClick={() => {
                setPlaying(false);
                setPlayIndex(index);
                onLoad(item, usingDemo);
              }}
            >
              <span>{elapsedLabel(timeline[0], item, index)}</span>
              <strong data-no-translate>{item.name}</strong>
              <small>{dateLabel(item.sampleDate)}</small>
            </button>
          );
        })}
      </div>

      <div className="comparison-toolbar report-comparison">
        {!isDemo && current.id && <a className="button secondary" href={`/examinations/${encodeURIComponent(current.id)}/plan`}>Doctor’s plan & response</a>}
        <label>
          Compare from
          <select value={selectedFromId} onChange={(event) => setFromId(event.target.value)}>
            {timeline.map((item, index) => (
              <option key={idFor(item, index)} value={idFor(item, index)}>
                {item.name} · {dateLabel(item.sampleDate)}
              </option>
            ))}
          </select>
        </label>
        <button
          className="compare-swap"
          type="button"
          onClick={() => {
            setFromId(selectedToId);
            setToId(selectedFromId);
          }}
          aria-label="Swap comparison examinations"
          title="Swap comparison examinations"
        >
          ⇄
        </button>
        <label>
          Compare to
          <select value={selectedToId} onChange={(event) => setToId(event.target.value)}>
            {timeline.map((item, index) => (
              <option key={idFor(item, index)} value={idFor(item, index)}>
                {item.name} · {dateLabel(item.sampleDate)}
              </option>
            ))}
          </select>
        </label>
        <div className={`quality-badge quality-${quality.level}`}>
          <span>
            Context recorded {quality.completenessScore}% · matching{" "}
            {quality.matchScore === null ? "—" : `${quality.matchScore}%`}
          </span>
          <strong>{quality.label}</strong>
          <small>{comparisonSpanLabel(earlier, later)}</small>
        </div>
      </div>

      <div className="longitudinal-metrics report-comparison">
        <article className="metric-improved">
          <span>{improved.length.toString().padStart(2, "0")}</span>
          <div><strong>Moved into range</strong><small>Since selected baseline</small></div>
        </article>
        <article className="metric-new">
          <span>{newlyOutside.length.toString().padStart(2, "0")}</span>
          <div><strong>Newly outside range</strong><small>Needs context, not a diagnosis</small></div>
        </article>
        <article className="metric-persistent">
          <span>{persistent.length.toString().padStart(2, "0")}</span>
          <div><strong>Persistent patterns</strong><small>Outside range at both visits</small></div>
        </article>
        <article className="metric-outcome">
          <span>
            {outcomeChange
              ? `${outcomeChange.delta >= 0 ? "+" : ""}${displayNumber(outcomeChange.delta)}`
              : "—"}
          </span>
          <div>
            <strong>Comparable outcome change</strong>
            <small title={outcomeChange?.domains.join(", ")}>
              {outcomeChange
                ? `${outcomeChange.domains.length} shared ${outcomeChange.domains.length === 1 ? "domain" : "domains"} · 1–10`
                : "No shared scored domains"}
            </small>
          </div>
        </article>
      </div>

      <div className="timeline-workbench report-context">
        <article className="change-panel">
          <div className="panel-heading">
            <div>
              <span className="section-kicker">Measured changes</span>
              <h3>Largest recorded shifts</h3>
            </div>
            <div className="change-filters">
              <label>Category
                <select value={changeCategory} onChange={(event) => { setChangeCategory(event.target.value as "All" | MetaboliteCategory); setShowAllChanges(false); }}>
                  <option value="All">All categories</option>
                  {CATEGORY_ORDER.map((category) => <option value={category} key={category}>{category}</option>)}
                </select>
              </label>
              <label>Status
                <select value={changeStatus} onChange={(event) => { setChangeStatus(event.target.value as typeof changeStatus); setShowAllChanges(false); }}>
                  <option value="all">All changes</option>
                  <option value="improved">Moved into range</option>
                  <option value="new">Newly outside range</option>
                  <option value="persistent">Persistent</option>
                  <option value="changed">Changed within same status</option>
                  <option value="range-needed">Range review needed for classification</option>
                  <option value="not-comparable">Comparability not verified</option>
                </select>
              </label>
            </div>
          </div>
          <div className="change-list">
            {visibleChanges.map((item) => (
              <div className={`change-row change-${item.classification}`} key={item.id}>
                <div>
                  <button className="change-name-button" onClick={() => focusTrajectoryMetabolite(item.id)} title="Show this metabolite in the trajectory">
                    {item.name}<span aria-hidden="true">↓</span>
                  </button>
                  <small title={item.contextIssues.join(" · ")}>{item.classification === "not-comparable" ? "Comparability not verified" : item.classification.replace("new", "newly outside").replace("range-needed", "range review needed for classification")}</small>
                </div>
                <div className="change-track" aria-hidden="true">
                  <i style={{ width: `${Math.max(4, (Math.abs(item.percent ?? 0) / maxChange) * 100)}%` }} />
                </div>
                <span>
                  {item.percent === null
                    ? displayNumber(item.delta)
                    : `${item.percent >= 0 ? "+" : ""}${displayNumber(item.percent)}%`}
                </span>
              </div>
            ))}
            {!filteredChanges.length && (
              <p className="empty-comparison">
                No same-unit numerical results match these filters.
              </p>
            )}
            {filteredChanges.length > 9 && (
              <button className="show-all-changes" onClick={() => setShowAllChanges((value) => !value)}>
                {showAllChanges ? "Show largest 9" : `Show all ${filteredChanges.length} changes`}
              </button>
            )}
          </div>
        </article>

        <aside className="comparison-context">
          <div className="context-card">
            <span>Why this quality score?</span>
            <ul>{quality.reasons.slice(0, 4).map((reason) => <li key={reason}>{reason}</li>)}</ul>
          </div>
          <div className="context-card intervention-card">
            <span>Intervention during this period</span>
            <strong>{later?.intervention?.planName || "No diet plan recorded"}</strong>
            <p>{later?.intervention?.foodsIncreased || "Foods increased were not recorded."}</p>
            <dl>
              <div><dt>Adherence</dt><dd>{later?.intervention?.adherence ? `${later.intervention.adherence}%` : "Not recorded"}</dd></div>
              <div><dt>Exercise</dt><dd>{later?.intervention?.exerciseChanges || "No change recorded"}</dd></div>
              <div><dt>Medication</dt><dd>{later?.intervention?.medicationChanges || "No change recorded"}</dd></div>
            </dl>
          </div>
          <div className="context-card outcome-card">
            <span>Patient outcomes at the later visit</span>
            <div className="outcome-chips">
              {[
                ["Energy", later?.outcomes?.energy],
                ["Sleep", later?.outcomes?.sleep],
                ["Digestion", later?.outcomes?.digestion],
                ["Exercise", later?.outcomes?.exerciseTolerance],
              ].map(([label, value]) => (
                <b key={label}>{label}<em>{value || "—"}/10</em></b>
              ))}
            </div>
          </div>
        </aside>
      </div>

      <div className="outcome-trends report-outcomes">
        <div className="panel-heading">
          <div>
            <span className="section-kicker">Patient-reported trajectory</span>
            <h3>Outcomes across examinations</h3>
          </div>
          <small>Each measure keeps its own scale. Pain is shown as reported; lower may be preferable.</small>
        </div>
        <div className="outcome-trend-grid">
          {OUTCOME_SERIES.map((definition) => {
            const values = timeline.map((item) => outcomeValue(definition.key, item.outcomes?.[definition.key]));
            const validValues = values.filter((value): value is number => value !== null);
            const maximum = "maximum" in definition ? definition.maximum : Math.max(...validValues, 1);
            const minimum = "maximum" in definition ? 0 : Math.min(...validValues, 0);
            const span = Math.max(maximum - minimum, 1);
            return (
              <article key={definition.key}>
                <div><strong>{definition.label}</strong><small>{validValues.length} of {timeline.length} recorded</small></div>
                <div className="outcome-mini-bars" aria-label={`${definition.label} across examinations`}>
                  {timeline.map((item, index) => {
                    const value = values[index];
                    const height = value === null ? 4 : Math.max(8, ((value - minimum) / span) * 100);
                    return <span key={idFor(item, index)} title={`${item.name}: ${outcomeResultLabel(definition.key, item.outcomes?.[definition.key], definition.unit)}`}><i style={{ height: `${height}%` }} /></span>;
                  })}
                </div>
                <div className="outcome-mini-values">
                  {timeline.map((item, index) => <span key={idFor(item, index)}><small>{index === 0 ? "Base" : elapsedLabel(timeline[0], item, index)}</small><b>{values[index] ?? "—"}</b></span>)}
                </div>
                <small className="outcome-unit">{definition.unit}</small>
              </article>
            );
          })}
        </div>
      </div>

      <div className="trend-panel report-trajectory">
        <div className="panel-heading">
          <div>
            <span className="section-kicker">Personal trajectory</span>
            <h3>{favouritesOnly ? "Favourite metabolites" : trendCategory} values across all examinations</h3>
          </div>
          <div className="trend-panel-controls">
            <label htmlFor="trajectory-category">Metabolite category</label>
            <select
              id="trajectory-category"
              value={trendCategory}
              disabled={favouritesOnly}
              onChange={(event) => {
                const category = event.target.value as TrajectoryCategory;
                setTrendCategory(category);
                window.localStorage.setItem(TRAJECTORY_CATEGORY_KEY, category);
              }}
            >
              <option value="All categories">All categories</option>
              {CATEGORY_ORDER.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
            <label htmlFor="trajectory-search">Find a metabolite</label>
            <input
              id="trajectory-search"
              type="search"
              value={trajectoryQuery}
              onChange={(event) => setTrajectoryQuery(event.target.value)}
              placeholder="Name or alias, e.g. ketone"
              autoComplete="off"
            />
            <button
              className={`favourites-toggle ${favouritesOnly ? "active" : ""}`}
              type="button"
              disabled={!favouriteIds.length}
              onClick={() => setFavouritesOnly((value) => !value)}
              aria-pressed={favouritesOnly}
            >
              ★ {favouritesOnly ? "Showing favourites" : `Show favourites (${favouriteIds.length})`}
            </button>
            <label className="trend-measured-toggle">
              <input
                type="checkbox"
                checked={measuredOnly}
                onChange={(event) => {
                  setMeasuredOnly(event.target.checked);
                  window.localStorage.setItem(TRAJECTORY_RESULTS_KEY, String(event.target.checked));
                }}
              />
              Show results only
              <span>{measuredMetabolites.length} of {searchedMetabolites.length}</span>
            </label>
            <small>
              Bar height is relative within each metabolite, not between metabolites.
            </small>
          </div>
        </div>
        <div className="trend-legend" aria-label="Trajectory chart legend">
          <span><i className="status-high" /> Above range</span>
          <span><i className="status-normal" /> Within range</span>
          <span><i className="status-low" /> Below range</span>
          <span><i className="status-unscored" /> Needs context</span>
          <span><i className="status-not-detected" /> Non-numeric state · read label</span>
          <small>Select <b>i</b> beside a metabolite for interpretation notes.</small>
        </div>
        <div className="trend-grid">
          {trendMetabolites.map((definition) => {
            const id = definition.id;
            const values = timeline.map((item) => measuredNumericValue(item.measurements[id]));
            const units = Array.from(
              new Set(
                timeline
                  .filter((item) => measuredNumericValue(item.measurements[id]) !== null)
                  .map((item) => trajectoryUnitKey(item.measurements[id]?.unit)),
              ),
            );
            const unitsMatch = units.length <= 1 && !units.includes("");
            const measuredVisits = timeline.filter(item => measuredNumericValue(item.measurements[id]) !== null);
            const contextMatches = measuredVisits.every(item => !historyContextIssues(measuredVisits[0], item, id).length);
            const inferredContext = measuredVisits.some(item => measurementContext(item, id).inferred.length > 0);
            const barsComparable = unitsMatch && contextMatches;
            const review = trajectoryReview(timeline, id);
            const knownContextDifference = review.some(row => row.issues.some(issue => issue.field !== 'Unit' && issue.reason === 'Differs between examinations'));
            const showSharedBars = unitsMatch && !knownContextDifference;
            const maximum = Math.max(...values.map((value) => value ?? 0), 1);
            const recordedCount = values.filter((value) => value !== null).length;
            return (
              <article key={id} id={`trajectory-${id}`} className={timeline.length > 4 ? 'trajectory-many-visits' : undefined}>
                <div className="trend-title">
                  <strong>{definition.shortName ?? definition.name}</strong>
                  <button className={`favourite-metabolite ${favouriteIds.includes(id) ? "active" : ""}`} onClick={() => toggleFavourite(id)} aria-label={`${favouriteIds.includes(id) ? "Remove" : "Add"} ${definition.name} ${favouriteIds.includes(id) ? "from" : "to"} favourites`} aria-pressed={favouriteIds.includes(id)}>★</button>
                  <MetaboliteTooltip definition={definition} compact />
                </div>
                {showSharedBars && <div
                  className="trend-bars"
                  style={{ minWidth: `${timeline.length * 44}px` }}
                  aria-label={`${definition.name} recorded values${barsComparable ? "" : "; comparability not verified"}`}
                >
                  {timeline.map((item, index) => {
                    const value = values[index];
                    const status = measurementStatus(item.measurements[id], rangeBasis);
                    const barHeight =
                      value === null
                        ? 4
                        : Math.max(8, (value / maximum) * 100);
                    return (
                      <span
                        key={idFor(item, index)}
                        title={`${item.name}: ${measurementResultLabel(item.measurements[id])}${unitsMatch ? "" : " (units missing or different)"}`}
                      >
                        <i className={`status-${status}`} style={{ height: `${barHeight}%` }} />
                      </span>
                    );
                  })}
                </div>}
                {inferredContext && <small>Urine · creatinine corrected — recognised from the result unit</small>}
                {!barsComparable && <div className="trajectory-review">
                  <p>{showSharedBars ? "Comparability not verified" : "Values recorded; comparison unavailable."}</p>
                  {showSharedBars && <p>Bars show recorded values, not evidence of improvement. Sample context is incomplete.</p>}
                  <details>
                    <summary>Review comparison details</summary>
                    <p>Check the original laboratory reports. Do not guess missing details or change genuine differences to enable a chart.</p>
                    {review.map(({dataset: visit, issues}) => <div className="trajectory-review-visit" key={visit.id || visit.name}>
                      <strong data-no-translate>{visit.name}</strong>
                      <span>{dateLabel(visit.sampleDate)}</span>
                      <ul>{issues.map(issue => <li key={issue.field}><span>{issue.field}</span>: <span>{issue.reason}</span>{issue.value && <> · <span data-no-translate>{issue.value}</span></>}</li>)}</ul>
                      {onReviewExamination && <button className="button secondary compact" onClick={() => onReviewExamination(visit, usingDemo)}>Review examination details</button>}
                    </div>)}
                  </details>
                </div>}
                {!showSharedBars && <p>Separate results — not a shared scale</p>}
                <div className={`trend-values${showSharedBars ? '' : ' separate-results'}`} style={showSharedBars ? { minWidth: `${timeline.length * 44}px` } : undefined} aria-label={`${definition.name} values`}>
                  {timeline.map((item, index) => {
                    const valueLabel = measurementResultLabel(item.measurements[id]);
                    const displayedValue = values[index] === null ? valueLabel : item.measurements[id].value;
                    return (
                      <span
                        key={idFor(item, index)}
                        aria-label={`${item.name}: ${valueLabel}`}
                        title={`${item.name}: ${valueLabel}`}
                      >
                        <small>{index === 0 ? "Base" : elapsedLabel(timeline[0], item, index)}</small>
                        <b>{displayedValue}</b>
                        {!showSharedBars && <><small data-no-translate>{item.name}</small><small>{dateLabel(item.sampleDate)}</small><small data-no-translate>{item.measurements[id]?.unit || '—'}</small></>}
                      </span>
                    );
                  })}
                </div>
                <small className="trend-unit">
                  {unitsMatch
                    ? showSharedBars
                      ? `${recordedCount} of ${timeline.length} recorded · ${measuredVisits[0]?.measurements[id]?.unit || "unit not recorded"}`
                      : "Sample context differs · separate results shown"
                    : `${recordedCount} of ${timeline.length} recorded · units missing or different · bar heights hidden`}
                </small>
              </article>
            );
          })}
        </div>
        {!trendMetabolites.length && (
          <div className="trend-empty">
            <strong>
              {trajectoryQuery.trim()
                ? `No metabolites match “${trajectoryQuery.trim()}”`
                : `No recorded results in ${favouritesOnly ? "favourites" : trendCategory}`}
            </strong>
            <span>
              {trajectoryQuery.trim()
                ? "Clear the search or choose All categories to look across the full catalogue."
                : "Turn off “Show results only” to see every metabolite in this view."}
            </span>
            {trajectoryQuery.trim() && (
              <button className="button secondary compact" type="button" onClick={() => setTrajectoryQuery("")}>
                Clear search
              </button>
            )}
          </div>
        )}
      </div>

      <div className="clinical-boundary">
        <strong>Interpretation boundary</strong>
        <p>
          This timeline compares reported concentrations and patterns. It does
          not calculate metabolic flux, diagnose an enzyme defect, or prove
          that a dietary change caused a laboratory change. Unexpected or
          persistent results belong in a clinician review.
        </p>
      </div>

      <div className="data-quality-center report-context">
        <div className="quality-score-ring" aria-label={`Data readiness score ${qualityAudit.score} percent`}><strong>{qualityAudit.score}</strong><span>readiness</span></div>
        <div>
          <span className="section-kicker">Data-quality centre</span>
          <h3>{qualityAudit.issues.length ? "Review before interpreting the timeline" : "Your timeline is ready for comparison"}</h3>
          {qualityAudit.issues.length ? <ul>{qualityAudit.issues.map((issue) => <li key={issue}>{issue}</li>)}</ul> : <p>No missing dates, duplicate dates, mixed methods, incompatible units, or missing selected ranges were detected.</p>}
        </div>
        <button className="button secondary" onClick={onEdit}>Review current examination</button>
      </div>

      {reportOpen && !usingDemo && !selfComparison && (
        <ModalDrawer labelledBy="report-title" onClose={() => setReportOpen(false)}>
          <section className="report-drawer">
            <header className="drawer-header">
              <div><span className="section-kicker">Clinician-ready summary</span><h2 id="report-title">Build report</h2><p>Choose what to include, then use the print dialog to save a PDF or print a copy.</p></div>
              <button className="icon-button" onClick={() => setReportOpen(false)} aria-label="Close report builder">×</button>
            </header>
            <div className="report-builder-body">
              <div className="report-visit-summary"><span>Comparison</span><strong>{earlier?.name} → {later?.name}</strong><small>{comparisonSpanLabel(earlier, later)}</small></div>
              {([ 
                ["comparison", "Comparison summary and measured changes"],
                ["context", "Collection, intervention and clinical context"],
                ["outcomes", "Individual patient outcome trajectories"],
                ["trajectory", `${trendCategory} metabolite trajectory`],
              ] as const).map(([key, label]) => (
                <label className="report-option" key={key}><input type="checkbox" checked={reportSections[key]} onChange={(event) => setReportSections((current) => ({ ...current, [key]: event.target.checked }))} /><span>{label}</span></label>
              ))}
              <div className="encrypted-share-panel">
                <div><span>Encrypted clinician package</span><small>Creates a self-contained file protected with AES-256 encryption. The passphrase is never uploaded or stored.</small></div>
                <label>Passphrase<input type="password" value={sharePassphrase} minLength={12} autoComplete="new-password" onChange={(event) => { setSharePassphrase(event.target.value); setShareMessage(""); }} /></label>
                <label>Confirm passphrase<input type="password" value={sharePassphraseAgain} minLength={12} autoComplete="new-password" onChange={(event) => { setSharePassphraseAgain(event.target.value); setShareMessage(""); }} /></label>
                <button className="button secondary" type="button" onClick={() => void downloadEncryptedClinicianPackage()}>Download encrypted package</button>
                {shareMessage && <p className="share-message" role="status">{shareMessage}</p>}
                <p className="share-guidance">Send the file and its passphrase through different secure channels. Anyone who has both can read the report.</p>
              </div>
              <p className="report-boundary-note">The report preserves the interpretation boundary and does not diagnose a condition or establish causation.</p>
            </div>
            <footer className="drawer-footer"><p>PDF availability depends on your browser’s print options.</p><div><button className="button secondary" onClick={() => setReportOpen(false)}>Cancel</button><button className="button primary" onClick={() => { setReportPrinting(true); setReportOpen(false); window.setTimeout(() => window.print(), 80); }}>Print or save PDF</button></div></footer>
          </section>
        </ModalDrawer>
      )}
    </section>
  );
}
