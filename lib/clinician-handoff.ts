import { metaboliteChanges } from "./longitudinal";
import { type DatasetPayload, type Measurement, type RangeBasis } from "./metabolism";

export function reportedRange(measurement: Measurement, basis: RangeBasis) {
  const low = basis === "lab" ? measurement.low : measurement.doctorLow;
  const high = basis === "lab" ? measurement.high : measurement.doctorHigh;
  if (low && high) return `${low} to ${high}`;
  if (low) return `at least ${low}`;
  if (high) return `at most ${high}`;
  return "Not recorded";
}

export function handoffMeasurementLines(earlier: DatasetPayload | undefined, later: DatasetPayload | undefined, basis: RangeBasis) {
  return [
    `Range basis: ${basis === "lab" ? "Laboratory range" : "Doctor target"}`,
    ...metaboliteChanges(earlier, later, basis).map((item) => {
      const a = earlier!.measurements[item.id];
      const b = later!.measurements[item.id];
      const classification = item.classification === "improved" ? "Moved into range" : item.classification.replace("new", "newly outside").replace("range-needed", "Range needed for classification");
      return `${item.name}: ${a.value} ${a.unit} (range ${reportedRange(a, basis)} ${a.unit}; ${item.earlierStatus}) → ${b.value} ${b.unit} (range ${reportedRange(b, basis)} ${b.unit}; ${item.laterStatus}) · ${classification}`;
    }),
  ];
}
