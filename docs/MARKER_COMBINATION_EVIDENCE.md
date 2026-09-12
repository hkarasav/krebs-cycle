# Marker-combination registry v1

Reviewed: 11 September 2026. Implementation: `lib/marker-combinations.ts`.

## Scope

Targeted source review for the app's existing 53-marker panel, focusing on guidance and research published within 2006–2026 and current official clinical guidance. This was not a systematic literature review, diagnostic validation or independent clinician approval. Sources were inspected through official publisher, professional-society, NICE and NIH pages. No patient records were sent to research services.

The observed pair means only that two recorded values have the specified directions relative to their own laboratory ranges in one examination. No source establishes sensitivity, specificity, predictive value or a dietary treatment effect for this app's pair-matching rules. We deliberately do not display a confidence percentage or label any match a confirmed deficiency.

## Sources and implementation decisions

| Review | Source | Supported use and limitation |
| --- | --- | --- |
| Low EPA + low DHA | [AHA advisory, 2018](https://pmc.ncbi.nlm.nih.gov/articles/PMC6903778/); [NIH omega-3](https://ods.od.nih.gov/factsheets/Omega3FattyAcids-HealthProfessional/) | General seafood food-pattern discussion; not a laboratory normalisation regimen. Methods and blood compartments differ; no universal threshold or computed Omega-3 Index. |
| High oxalate + low citrate | [EAU metabolic evaluation/prevention guidance](https://uroweb.org/guidelines/urolithiasis/chapter/metabolic-evaluation-and-recurrence-prevention) | Stone-former work-up and conditional dietary discussion. Dedicated urine evaluation, clinical history and stone composition are not replaced by a spot organic-acid panel. No fluid, calcium or citrate prescription. |
| High lactate + high pyruvate | [Parikh et al., 2015 consensus](https://pmc.ncbi.nlm.nih.gov/articles/PMC5000852/) | Specimen/collection and clinical review. Blood/CSF specialist interpretation cannot be transferred to urine. No ratio, enzyme diagnosis, vitamin dose or ketogenic-diet recommendation. |
| High MMA + low 5-MTHF | [NICE NG239, 2024](https://www.nice.org.uk/guidance/ng239/chapter/recommendations); [NIH B12](https://ods.od.nih.gov/factsheets/VitaminB12-HealthProfessional/); [NIH folate](https://ods.od.nih.gov/factsheets/Folate-HealthProfessional/) | Safety review of related but separate findings. These sources do not validate this combination. Appropriate B12/folate blood testing, kidney function and symptoms remain necessary. Avoid suggesting high-dose folate alone. |

## Deliberately not implemented

- Inferring intracellular Krebs-cycle flux/efficiency, mitochondrial disease, a specific enzyme block or supplement requirements from urinary cycle intermediates.
- Homocysteine/B12, glucose/ketone or calcium/PTH algorithms: requisite structured measurements and clinical context are not present in this registry.
- Omega-6/omega-3 ratios as an inflammation diagnosis, or restriction of omega-6 foods based on such a diagnosis.
- Claiming a follow-up change proves an intervention worked. Treatment adherence, collection, disease, medicines, timing and regression to the mean can confound observations.

## Guards and maintenance

Only measured numeric results with units and usable, non-inverted laboratory bounds are scored. Doctor targets are not diagnostic thresholds. Missing/censored values are incomplete, never normal. No values are pooled across examinations. Food examples for EPA/DHA require documented blood specimen and method and use existing food-fit filters; clinical suitability is still not established. The dataset has examination-level, not analyte-level specimen metadata, so mixed-specimen reports need manual verification.

Review source changes, exact assay applicability, translation, report output and safety tests before extending the registry. A clinically validated prescriptive feature would require a materially different validation/governance process and clinical oversight; this educational release does not provide that.
