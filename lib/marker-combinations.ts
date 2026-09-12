import { METABOLITES, measurementStatus, parseLocalizedNumber, type DatasetPayload } from "./metabolism";
import type { FoodOption } from "./food-guidance";

// Reviewed educational rules, not validated diagnostic classifiers. Keep source
// applicability separate from the observation that two lab flags coexist.
export const COMBINATION_TRANSLATIONS: Record<string, string> = {};
function t(en: string, el: string) { COMBINATION_TRANSLATIONS[en] = el; return en; }
export const COMBINATION_COPY = {
  heading: t("Marker combinations", "Συνδυασμοί δεικτών"),
  boundary: t("These four reviews use laboratory ranges only, even when Doctor target is selected. Flags must coexist in this examination; results from different visits are never combined. They are review prompts, not diagnoses or validated risk scores.", "Αυτοί οι τέσσερις έλεγχοι χρησιμοποιούν μόνο τα εργαστηριακά όρια, ακόμη και όταν επιλέγεται ο στόχος γιατρού. Οι αποκλίσεις πρέπει να συνυπάρχουν στην ίδια εξέταση· δεν συνδυάζονται αποτελέσματα διαφορετικών επισκέψεων. Είναι αφορμές για αξιολόγηση, όχι διαγνώσεις ή επικυρωμένες βαθμολογίες κινδύνου."),
  matched: t("Combination observed", "Παρατηρείται ο συνδυασμός"),
  incomplete: t("Cannot assess: incomplete results", "Δεν αξιολογείται: ελλιπή αποτελέσματα"),
  absent: t("Combination not observed", "Δεν παρατηρείται ο συνδυασμός"),
  noDiagnosis: t("No match does not exclude disease. Missing, non-numeric, unitless or invalid-range results cannot establish a combination. Other marker combinations are not assessed by this registry.", "Η απουσία συνδυασμού δεν αποκλείει νόσο. Ελλιπή ή μη αριθμητικά αποτελέσματα, χωρίς μονάδα ή με μη έγκυρα όρια, δεν τεκμηριώνουν συνδυασμό. Άλλοι συνδυασμοί δεικτών δεν αξιολογούνται από αυτό το μητρώο."),
  context: t("Before applying the evidence", "Πριν εφαρμοστούν τα τεκμήρια"),
  applicability: t("Evidence applicability", "Εφαρμοσιμότητα τεκμηρίων"),
  diet: t("Dietary discussion", "Διατροφική συζήτηση"),
  source: t("Research and guidance", "Έρευνα και οδηγίες"),
  reviewed: t("Combination registry v1 · reviewed 11 September 2026", "Μητρώο συνδυασμών v1 · έλεγχος 11 Σεπτεμβρίου 2026"),
  scope: t("Selected guidance and research within 2006–2026, not a systematic review of all studies. No rule estimates Krebs-cycle efficiency, proves a dietary cause, or credits a supplement for a subsequent change.", "Επιλεγμένες οδηγίες και έρευνες της περιόδου 2006–2026, όχι συστηματική ανασκόπηση όλων των μελετών. Κανένας κανόνας δεν εκτιμά την απόδοση του κύκλου του Krebs, δεν αποδεικνύει διατροφική αιτία ούτε αποδίδει μια μεταγενέστερη αλλαγή σε συμπλήρωμα."),
  withheld: t("Food examples withheld: confirm a blood specimen and laboratory method first. Mixed-specimen examinations must be reviewed against the original reports.", "Δεν εμφανίζονται παραδείγματα τροφών: επιβεβαιώστε πρώτα δείγμα αίματος και εργαστηριακή μέθοδο. Εξετάσεις με διαφορετικά είδη δειγμάτων χρειάζονται έλεγχο των αρχικών αναφορών."),
  unavailable: t("Result, unit or usable laboratory range missing", "Λείπει αποτέλεσμα, μονάδα ή έγκυρο εργαστηριακό όριο"),
  lab: t("Laboratory range", "Εργαστηριακό εύρος"),
  required: t("Required direction", "Απαιτούμενη κατεύθυνση"),
  brief: t("Includes every flagged card and all four combination reviews, with verification questions, safety notes, evidence links and current Food fit settings.", "Περιλαμβάνει κάθε κάρτα απόκλισης και τους τέσσερις ελέγχους συνδυασμών, με ερωτήσεις επαλήθευσης, σημειώσεις ασφάλειας, πηγές και τις τρέχουσες ρυθμίσεις τροφών."),
};

type Rule = {
  id: string; title: string; requires: Array<[string, "low" | "high"]>;
  meaning: string; evidence: string; verify: string; diet: string;
  sources: Array<{ label: string; url: string }>; foodOptions: FoodOption[];
};
export const MARKER_COMBINATION_RULES: Rule[] = [
  {
    id: "epa-dha", title: t("EPA low + DHA low", "Χαμηλό EPA + χαμηλό DHA"), requires: [["epa", "low"], ["dha", "low"]],
    meaning: t("Review long-chain omega-3 food intake. Two low laboratory flags do not establish an omega-3 deficiency or a cardiovascular risk level.", "Εξετάστε την πρόσληψη ω-3 μακράς αλύσου από τρόφιμα. Δύο χαμηλές εργαστηριακές τιμές δεν τεκμηριώνουν ανεπάρκεια ω-3 ούτε επίπεδο καρδιαγγειακού κινδύνου."),
    evidence: t("AHA dietary advisory (2018) supports seafood in a heart-healthy eating pattern. It did not validate this two-flag rule or a diet that normalises these values. NIH notes that universal normal ranges are not established; blood compartments are not interchangeable.", "Η διατροφική οδηγία της AHA (2018) υποστηρίζει την κατανάλωση θαλασσινών στο πλαίσιο καρδιοπροστατευτικής διατροφής. Δεν επικύρωσε αυτόν τον κανόνα δύο αποκλίσεων ούτε δίαιτα ομαλοποίησης των τιμών. Το NIH αναφέρει ότι δεν υπάρχουν καθολικά φυσιολογικά όρια· τα διαφορετικά κλάσματα αίματος δεν είναι εναλλάξιμα."),
    verify: t("Confirm plasma, serum or red-cell method, percentage versus concentration, current seafood intake and supplements. Do not calculate an Omega-3 Index by adding arbitrary EPA and DHA results.", "Επιβεβαιώστε τη μέθοδο πλάσματος, ορού ή ερυθρών, ποσοστό έναντι συγκέντρωσης, κατανάλωση θαλασσινών και συμπληρώματα. Μην υπολογίζετε Δείκτη Ω-3 αθροίζοντας αυθαίρετα αποτελέσματα EPA και DHA."),
    diet: t("For adults when suitable, discuss one or two non-fried seafood meals weekly as a general dietary option, not a laboratory correction dose. Pregnancy, allergies and individual restrictions need separate advice; no fish-oil dose is calculated.", "Για ενήλικες, όπου είναι κατάλληλο, συζητήστε ένα ή δύο γεύματα μη τηγανητών θαλασσινών την εβδομάδα ως γενική διατροφική επιλογή, όχι ως δόση διόρθωσης εργαστηριακών τιμών. Εγκυμοσύνη, αλλεργίες και ατομικοί περιορισμοί χρειάζονται ξεχωριστές οδηγίες· δεν υπολογίζεται δόση ιχθυελαίου."),
    foodOptions: [
      { label: t("Replace a processed-meat meal with baked salmon, sardines or trout when fish is suitable.", "Αντικαταστήστε ένα γεύμα επεξεργασμένου κρέατος με ψητό σολομό, σαρδέλες ή πέστροφα, εφόσον το ψάρι είναι κατάλληλο."), incompatiblePatterns: ["vegetarian", "vegan"], contains: ["fish"] },
      { label: t("If seafood is excluded, discuss labelled EPA/DHA-fortified foods with a dietitian; plant ALA is not an equivalent replacement for EPA/DHA.", "Αν αποκλείονται τα θαλασσινά, συζητήστε με διαιτολόγο τρόφιμα με επισήμανση εμπλουτισμού EPA/DHA· το φυτικό ALA δεν αποτελεί ισοδύναμο υποκατάστατο των EPA/DHA.") },
    ],
    sources: [{ label: "AHA · 2018", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC6903778/" }, { label: "NIH ODS · Omega-3", url: "https://ods.od.nih.gov/factsheets/Omega3FattyAcids-HealthProfessional/" }],
  },
  {
    id: "oxalate-citrate", title: t("Oxalate high + citrate low", "Υψηλό οξαλικό + χαμηλό κιτρικό"), requires: [["oxalate", "high"], ["citrate", "low"]],
    meaning: t("If confirmed in appropriate urine testing, these findings can be relevant to calcium-oxalate stone prevention. They do not diagnose a stone or impaired Krebs-cycle function.", "Αν επιβεβαιωθούν με κατάλληλη εξέταση ούρων, αυτά τα ευρήματα μπορεί να σχετίζονται με πρόληψη λίθων οξαλικού ασβεστίου. Δεν διαγιγνώσκουν λίθο ούτε δυσλειτουργία του κύκλου του Krebs."),
    evidence: t("EAU clinical guidance concerns stone formers and a dedicated urinary work-up. A spot organic-acid panel or blood result cannot substitute for that assessment; this app has not verified stone disease.", "Οι κλινικές οδηγίες της EAU αφορούν ασθενείς με λιθίαση και ειδικό έλεγχο ούρων. Μια ανάλυση οργανικών οξέων σε τυχαίο δείγμα ή αποτέλεσμα αίματος δεν υποκαθιστά αυτή την αξιολόγηση· η εφαρμογή δεν έχει επιβεβαιώσει λιθίαση."),
    verify: t("Ask about stone history/composition, kidney function and a dedicated 24-hour urine evaluation including volume, calcium, oxalate, citrate, sodium and pH. Collection completeness and repeat sampling matter.", "Ελέγξτε ιστορικό και σύσταση λίθων, νεφρική λειτουργία και ειδική εξέταση ούρων 24ώρου με όγκο, ασβέστιο, οξαλικό, κιτρικό, νάτριο και pH. Η πληρότητα συλλογής και οι επαναλήψεις έχουν σημασία."),
    diet: t("Only after stone-risk review: discuss normal food calcium with meals, less salty processed food and avoiding excessive oxalate intake when confirmed. Do not eliminate calcium, start a blanket low-oxalate diet, prescribe fluids or take citrate supplements from this panel; kidney/heart disease can change the advice.", "Μόνο μετά από αξιολόγηση κινδύνου λιθίασης: συζητήστε φυσιολογική πρόσληψη ασβεστίου από τροφές με τα γεύματα, λιγότερα αλμυρά επεξεργασμένα τρόφιμα και αποφυγή υπερβολικής πρόσληψης οξαλικών όπου επιβεβαιώνεται. Μην αποκλείετε το ασβέστιο, αρχίζετε γενική δίαιτα χαμηλών οξαλικών, καθορίζετε υγρά ή λαμβάνετε κιτρικά συμπληρώματα βάσει αυτής της ανάλυσης· νεφρική ή καρδιακή νόσος μπορεί να αλλάζει τις οδηγίες."),
    foodOptions: [], sources: [{ label: "EAU · Urolithiasis", url: "https://uroweb.org/guidelines/urolithiasis/chapter/metabolic-evaluation-and-recurrence-prevention" }],
  },
  {
    id: "lactate-pyruvate", title: t("Lactate high + pyruvate high", "Υψηλό γαλακτικό + υψηλό πυροσταφυλικό"), requires: [["lactate", "high"], ["pyruvate", "high"]],
    meaning: t("Clinical and collection review is needed. Exercise, illness and sample handling can affect these results. This pair does not identify an enzyme defect or a nutrient deficiency.", "Χρειάζεται κλινικός έλεγχος και έλεγχος συλλογής. Άσκηση, ασθένεια και χειρισμός δείγματος μπορεί να επηρεάζουν τα αποτελέσματα. Αυτό το ζεύγος δεν αναγνωρίζει ενζυμικό ελάττωμα ή ανεπάρκεια θρεπτικού συστατικού."),
    evidence: t("Mitochondrial Medicine Society consensus (2015) describes specialist investigation, not a nutritional classifier. Blood/CSF lactate–pyruvate interpretation cannot be transferred to urine organic acids. No ratio is calculated here.", "Η συναίνεση της Mitochondrial Medicine Society (2015) περιγράφει εξειδικευμένη διερεύνηση, όχι διατροφικό ταξινομητή. Η ερμηνεία γαλακτικού–πυροσταφυλικού σε αίμα/ΕΝΥ δεν μεταφέρεται στα οργανικά οξέα ούρων. Εδώ δεν υπολογίζεται λόγος."),
    verify: t("Review specimen, collection/processing, recent exertion, illness and medicines with the ordering clinician; repeat or specialist tests depend on symptoms. A laboratory critical-result alert or acute severe illness requires immediate clinical care, not waiting for the next visit.", "Ελέγξτε δείγμα, συλλογή/επεξεργασία, πρόσφατη άσκηση, ασθένεια και φάρμακα με τον θεράποντα· επανάληψη ή ειδικές εξετάσεις εξαρτώνται από τα συμπτώματα. Ειδοποίηση κρίσιμου αποτελέσματος από το εργαστήριο ή οξεία σοβαρή ασθένεια απαιτεί άμεση ιατρική φροντίδα, όχι αναμονή μέχρι την επόμενη επίσκεψη."),
    diet: t("No specific diet is supported by this pair alone. Do not start fasting, a ketogenic diet or high-dose B vitamins to correct it. Continue the clinician's plan pending review.", "Το ζεύγος μόνο του δεν υποστηρίζει συγκεκριμένη δίαιτα. Μην αρχίζετε νηστεία, κετογονική δίαιτα ή υψηλές δόσεις βιταμινών Β για διόρθωσή του. Συνεχίστε το πλάνο του γιατρού μέχρι την αξιολόγηση."),
    foodOptions: [], sources: [{ label: "Parikh et al. · 2015", url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC5000852/" }],
  },
  {
    id: "mma-folate", title: t("Methylmalonate high + 5-MTHF low", "Υψηλό μεθυλομαλονικό + χαμηλό 5-MTHF"), requires: [["methylmalonate", "high"], ["5-mthf", "low"]],
    meaning: t("Review B12 and folate together before self-treating folate. This is a safety prompt from two separate findings, not a validated combined test for deficiency or a methylation disorder.", "Αξιολογήστε μαζί Β12 και φυλλικό πριν από αυτοθεραπεία με φυλλικό. Πρόκειται για υπενθύμιση ασφάλειας από δύο ξεχωριστά ευρήματα, όχι επικυρωμένη συνδυαστική εξέταση ανεπάρκειας ή διαταραχής μεθυλίωσης."),
    evidence: t("NICE B12 guidance (2024) uses clinical assessment and appropriate B12/MMA testing. NIH describes renal effects on MMA and the risk of high supplemental folate obscuring B12-related anemia. Neither validates this panel's MMA + 5-MTHF combination.", "Οι οδηγίες Β12 του NICE (2024) χρησιμοποιούν κλινική αξιολόγηση και κατάλληλες εξετάσεις Β12/MMA. Το NIH περιγράφει νεφρική επίδραση στο MMA και κίνδυνο υψηλών δόσεων συμπληρωματικού φυλλικού να αποκρύπτουν αναιμία σχετιζόμενη με Β12. Καμία πηγή δεν επικυρώνει τον συνδυασμό MMA + 5-MTHF αυτής της ανάλυσης."),
    verify: t("Discuss serum total/active B12, kidney function, blood count, an appropriate folate assessment, symptoms and absorption/medicine history. Urinary MMA and a specialised 5-MTHF assay are not interchangeable with guideline blood tests.", "Συζητήστε ολική/ενεργό Β12 ορού, νεφρική λειτουργία, γενική αίματος, κατάλληλο έλεγχο φυλλικού, συμπτώματα και ιστορικό απορρόφησης/φαρμάκων. Το MMA ούρων και μια ειδική ανάλυση 5-MTHF δεν είναι εναλλάξιμα με τις αιματολογικές εξετάσεις των οδηγιών."),
    diet: t("Discuss B12-containing or B12-fortified foods and folate-rich vegetables/legumes after reviewing suitability. Food alone may not treat malabsorption or confirmed deficiency. Do not start high-dose folate alone; new numbness, balance problems or anemia need prompt clinical review.", "Συζητήστε τροφές που περιέχουν Β12 ή είναι εμπλουτισμένες με Β12 και λαχανικά/όσπρια πλούσια σε φυλλικό μετά από έλεγχο καταλληλότητας. Η τροφή μόνη της μπορεί να μην αντιμετωπίζει δυσαπορρόφηση ή επιβεβαιωμένη ανεπάρκεια. Μην αρχίζετε μόνο υψηλές δόσεις φυλλικού· νέο μούδιασμα, προβλήματα ισορροπίας ή αναιμία χρειάζονται έγκαιρη κλινική αξιολόγηση."),
    foodOptions: [], sources: [
      { label: "NICE NG239 · 2024", url: "https://www.nice.org.uk/guidance/ng239/chapter/recommendations" },
      { label: "NIH ODS · B12", url: "https://ods.od.nih.gov/factsheets/VitaminB12-HealthProfessional/" },
      { label: "NIH ODS · Folate", url: "https://ods.od.nih.gov/factsheets/Folate-HealthProfessional/" },
    ],
  },
];

export function hasOmega3FoodContext(dataset: DatasetPayload) {
  const sample = dataset.sampleContext;
  return ["blood", "serum", "plasma", "whole blood", "red blood cells"].includes(sample?.specimenType?.trim().toLowerCase() ?? "") && Boolean(sample?.laboratoryMethod?.trim());
}

export function buildMarkerCombinationGuide(dataset: DatasetPayload) {
  return MARKER_COMBINATION_RULES.map(rule => {
    const observations = rule.requires.map(([id, expected]) => {
      const m = dataset.measurements[id];
      const bounds = [m?.low ?? "", m?.high ?? ""];
      const low = parseLocalizedNumber(bounds[0]);
      const high = parseLocalizedNumber(bounds[1]);
      const valid = Boolean(m?.unit?.trim()) && bounds.some(s => s.trim()) &&
        (expected === "low" ? low !== null : high !== null) &&
        bounds.every(s => !s.trim() || parseLocalizedNumber(s) !== null) &&
        !(low !== null && high !== null && low > high);
      const status = valid ? measurementStatus(m, "lab") : "unscored";
      const scored = ["high", "low", "normal"].includes(status);
      return { id, expected, name: METABOLITES.find(d => d.id === id)!.name,
        status: scored ? status : "unscored", value: scored ? `${m.value} ${m.unit}` : "",
        range: scored ? `${bounds[0] || "—"} – ${bounds[1] || "—"}` : "" };
    });
    const state: "incomplete" | "matched" | "absent" = observations.some(o => o.status === "unscored") ? "incomplete" :
      observations.every(o => o.status === o.expected) ? "matched" : "absent";
    const bloodContext = hasOmega3FoodContext(dataset);
    return { ...rule, state, observations, tier: "food-options" as const,
      foodOptions: state === "matched" && bloodContext ? rule.foodOptions : [],
      foodWithheld: state === "matched" && rule.foodOptions.length > 0 && !bloodContext };
  });
}
