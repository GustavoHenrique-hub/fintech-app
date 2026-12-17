export type DataISO = string; // yyyy-MM-dd
export type DataHoraISO = string; // ISO-8601 timestamp
export type IndicadorSN = "S" | "N";

export interface CompositeKey {
  id: number;
  code: string;
}
