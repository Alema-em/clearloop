import rawRules from "./rules.json";
import type { ServiceCategory } from "./types";

export type TimeUnit = "hours" | "days";
export type RuleKind = "clock" | "informational" | "modifier";
export type WhenStartMissing = "cannot_verify" | "not_applicable";
export type EvidenceLevel = "corroborated" | "single_source" | "unknown";

export type Rule = {
  id: string;
  description: string;
  amount: number | null;
  unit: TimeUnit;
  clockStart: string;
  clockEnd: string;
  clockEndAny?: string[];
  appliesTo: ServiceCategory[];
  source: string;
  verified: boolean;
  evidenceLevel: EvidenceLevel;
  sources: string[];
  value?: "unknown";
  kind: RuleKind;
  whenStartMissing?: WhenStartMissing;
  affectedByUnansweredInfoRequest?: boolean;
};

const CATEGORIES = new Set<ServiceCategory>([
  "elective_outpatient",
  "elective_inpatient",
  "emergency",
]);

const UNITS = new Set<TimeUnit>(["hours", "days"]);
const KINDS = new Set<RuleKind>(["clock", "informational", "modifier"]);
const EVIDENCE_LEVELS = new Set<EvidenceLevel>(["corroborated", "single_source", "unknown"]);

function fail(id: string, message: string): never {
  throw new Error(`invalid rule ${id}: ${message}`);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function validateRules(input: unknown): Rule[] {
  if (!Array.isArray(input)) {
    throw new Error("rules must be an array");
  }
  const seen = new Set<string>();
  const rules: Rule[] = [];
  for (const entry of input) {
    if (!isRecord(entry)) {
      throw new Error("each rule must be an object");
    }
    const id = entry.id;
    if (typeof id !== "string" || id.trim() === "") {
      throw new Error("each rule needs a non-empty id");
    }
    if (seen.has(id)) fail(id, "duplicate id");
    seen.add(id);
    if (typeof entry.description !== "string" || entry.description.trim() === "") {
      fail(id, "description must be a non-empty string");
    }
    if (typeof entry.unit !== "string" || !UNITS.has(entry.unit as TimeUnit)) {
      fail(id, "unit must be hours or days");
    }
    if (typeof entry.clockStart !== "string" || entry.clockStart.trim() === "") {
      fail(id, "clockStart must be a non-empty string");
    }
    if (typeof entry.clockEnd !== "string" || entry.clockEnd.trim() === "") {
      fail(id, "clockEnd must be a non-empty string");
    }
    if (!Array.isArray(entry.appliesTo) || entry.appliesTo.length === 0) {
      fail(id, "appliesTo must be a non-empty array");
    }
    for (const category of entry.appliesTo) {
      if (typeof category !== "string" || !CATEGORIES.has(category as ServiceCategory)) {
        fail(id, "appliesTo has an unknown category");
      }
    }
    if (typeof entry.source !== "string" || entry.source.trim() === "") {
      fail(id, "source must be a non-empty string");
    }
    if (typeof entry.verified !== "boolean") {
      fail(id, "verified must be a boolean");
    }
    if (typeof entry.evidenceLevel !== "string" || !EVIDENCE_LEVELS.has(entry.evidenceLevel as EvidenceLevel)) {
      fail(id, "evidenceLevel must be corroborated, single_source, or unknown");
    }
    if (!Array.isArray(entry.sources)) {
      fail(id, "sources must be an array");
    }
    for (const sourceName of entry.sources) {
      if (typeof sourceName !== "string" || sourceName.trim() === "") {
        fail(id, "each source must be a non-empty string");
      }
    }
    if (typeof entry.kind !== "string" || !KINDS.has(entry.kind as RuleKind)) {
      fail(id, "kind must be clock, informational, or modifier");
    }
    const kind = entry.kind as RuleKind;
    let amount: number | null;
    if (entry.amount === null) {
      amount = null;
    } else if (typeof entry.amount === "number" && Number.isFinite(entry.amount) && entry.amount >= 0) {
      amount = entry.amount;
    } else {
      fail(id, "amount must be a non-negative number or null");
    }
    if (kind === "modifier") {
      if (entry.value !== "unknown") fail(id, "a modifier rule needs value unknown");
      if (amount !== null) fail(id, "a modifier rule has no numeric amount");
    } else if (amount === null) {
      fail(id, "amount is required");
    }
    if (entry.value !== undefined && entry.value !== "unknown") {
      fail(id, "value must be unknown when present");
    }
    let clockEndAny: string[] | undefined;
    if (entry.clockEndAny !== undefined) {
      if (!Array.isArray(entry.clockEndAny) || entry.clockEndAny.length === 0) {
        fail(id, "clockEndAny must be a non-empty array");
      }
      for (const endType of entry.clockEndAny) {
        if (typeof endType !== "string" || endType.trim() === "") {
          fail(id, "clockEndAny entries must be non-empty strings");
        }
      }
      clockEndAny = entry.clockEndAny as string[];
    }
    let whenStartMissing: WhenStartMissing | undefined;
    if (entry.whenStartMissing !== undefined) {
      if (entry.whenStartMissing !== "cannot_verify" && entry.whenStartMissing !== "not_applicable") {
        fail(id, "whenStartMissing is invalid");
      }
      whenStartMissing = entry.whenStartMissing;
    }
    if (kind === "clock" && whenStartMissing === undefined) {
      fail(id, "a clock rule needs whenStartMissing");
    }
    rules.push({
      id,
      description: entry.description,
      amount,
      unit: entry.unit as TimeUnit,
      clockStart: entry.clockStart,
      clockEnd: entry.clockEnd,
      clockEndAny: clockEndAny ? [...clockEndAny] : undefined,
      appliesTo: [...(entry.appliesTo as ServiceCategory[])],
      source: entry.source,
      verified: entry.verified,
      evidenceLevel: entry.evidenceLevel as EvidenceLevel,
      sources: [...(entry.sources as string[])],
      value: entry.value === "unknown" ? "unknown" : undefined,
      kind,
      whenStartMissing,
      affectedByUnansweredInfoRequest: entry.affectedByUnansweredInfoRequest === true,
    });
  }
  if (!rules.some((rule) => rule.id === "info_request_pauses_insurer_clock" && rule.value === "unknown")) {
    throw new Error("info_request_pauses_insurer_clock with value unknown is required");
  }
  return rules;
}

function cloneRule(rule: Rule): Rule {
  return {
    ...rule,
    appliesTo: [...rule.appliesTo],
    clockEndAny: rule.clockEndAny ? [...rule.clockEndAny] : undefined,
    sources: [...rule.sources],
  };
}

const loadedRules = validateRules(rawRules);

export function getRules(): Rule[] {
  return loadedRules.map(cloneRule);
}

export function getRule(id: string): Rule {
  const rule = loadedRules.find((item) => item.id === id);
  if (!rule) {
    throw new Error(`unknown rule: ${id}`);
  }
  return cloneRule(rule);
}

export function evidenceLevelWords(rule: Pick<Rule, "evidenceLevel" | "sources">): string {
  if (rule.evidenceLevel === "corroborated") {
    return `Reported by ${rule.sources.length} independent sources, not yet checked against the directive text`;
  }
  if (rule.evidenceLevel === "single_source") {
    return "Reported by 1 source, not yet checked against the directive text";
  }
  return "Not stated in the sources checked, not yet checked against the directive text";
}

export const UNCHECKED_LIMIT_LINE = "This limit has not been checked against the directive text.";
