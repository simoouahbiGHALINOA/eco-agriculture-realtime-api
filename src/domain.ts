export const observationKinds = ["soil-moisture", "pest", "disease", "growth-stage", "weather"] as const;
export type ObservationKind = (typeof observationKinds)[number];

export interface FieldObservation {
  id: string;
  fieldId: string;
  observedAt: string;
  kind: ObservationKind;
  severity: number;
  notes: string;
  measurement?: number;
  unit?: string;
}

export function validateObservation(input: unknown): FieldObservation {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    throw new Error("observation must be an object");
  }
  const value = input as Record<string, unknown>;
  const id = requiredString(value.id, "id");
  const fieldId = requiredString(value.fieldId, "fieldId");
  const observedAt = requiredString(value.observedAt, "observedAt");
  if (!Number.isFinite(Date.parse(observedAt))) throw new Error("observedAt must be a valid timestamp");
  if (typeof value.kind !== "string" || !observationKinds.includes(value.kind as ObservationKind)) {
    throw new Error(`kind must be one of: ${observationKinds.join(", ")}`);
  }
  const severity = value.severity;
  if (typeof severity !== "number" || !Number.isInteger(severity) || severity < 0 || severity > 5) {
    throw new Error("severity must be an integer from 0 to 5");
  }
  const notes = value.notes === undefined ? "" : value.notes;
  if (typeof notes !== "string" || notes.length > 2000) throw new Error("notes must be a string of at most 2000 characters");
  const result: FieldObservation = {
    id,
    fieldId,
    observedAt: new Date(observedAt).toISOString(),
    kind: value.kind as ObservationKind,
    severity,
    notes: notes.trim(),
  };
  if (value.measurement !== undefined) {
    if (typeof value.measurement !== "number" || !Number.isFinite(value.measurement)) {
      throw new Error("measurement must be a finite number");
    }
    result.measurement = value.measurement;
  }
  if (value.unit !== undefined) result.unit = requiredString(value.unit, "unit");
  return result;
}

function requiredString(value: unknown, name: string): string {
  if (typeof value !== "string" || value.trim().length === 0) throw new Error(`${name} is required`);
  return value.trim();
}
