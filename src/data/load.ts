import casesJson from "./cases.json";
import directoryJson from "./insurers.json";
import requirementsJson from "./requirements.json";
import type { Case, EventType, Party, RequirementRow, ServiceCategory } from "../domain/types";

const EVENT_TYPES = new Set<EventType>([
  "order_created",
  "requirement_requested",
  "document_provided",
  "preauth_submitted",
  "insurer_received",
  "info_requested",
  "decision_approved",
  "decision_denied",
  "claim_submitted",
  "claim_rejected",
  "resubmitted",
  "payment_made",
  "escalation_sent",
  "human_approved",
  "human_rejected",
]);

const PARTIES = new Set<Party>(["patient", "clinic", "insurer", "regulator"]);
const CATEGORIES = new Set<ServiceCategory>(["elective_outpatient", "elective_inpatient", "emergency"]);
const SERVICE_CODES = ["MRI", "CT", "KNEE", "DRUG"];
const ITEM_SOURCE =
  "illustrative, modelled on publicly published pre-approval guidelines, not verified";

export type PartyRecord = {
  id: string;
  label: string;
};

export type Directory = {
  provenance: "synthetic";
  insurers: PartyRecord[];
  clinics: PartyRecord[];
  patients: PartyRecord[];
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function fail(message: string): never {
  throw new Error(message);
}

function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T;
}

function requireString(value: unknown, path: string): string {
  if (typeof value !== "string" || value.trim() === "") fail(`${path} must be a non-empty string`);
  return value;
}

export function validateDirectory(input: unknown): Directory {
  if (!isRecord(input)) fail("directory must be an object");
  if (input.provenance !== "synthetic") fail("directory provenance must be synthetic");
  const insurers = readPartyList(input.insurers, "insurers", true);
  const clinics = readPartyList(input.clinics, "clinics", true);
  const patients = readPartyList(input.patients, "patients", false);
  if (insurers.length !== 5) fail("directory needs five insurers");
  if (clinics.length !== 5) fail("directory needs five clinics");
  if (patients.length < 5) fail("directory needs at least five patient labels");
  return { provenance: "synthetic", insurers, clinics, patients };
}

function readPartyList(value: unknown, path: string, fictional: boolean): PartyRecord[] {
  if (!Array.isArray(value)) fail(`${path} must be an array`);
  const seen = new Set<string>();
  return value.map((entry, index) => {
    if (!isRecord(entry)) fail(`${path}[${index}] must be an object`);
    const id = requireString(entry.id, `${path}[${index}].id`);
    const label = requireString(entry.label, `${path}[${index}].label`);
    if (seen.has(id)) fail(`${path} duplicate id ${id}`);
    seen.add(id);
    if (fictional && !label.includes("(fictional)")) {
      fail(`${path}[${index}].label must include (fictional)`);
    }
    return { id, label };
  });
}

export function validateRequirements(input: unknown): RequirementRow[] {
  if (!isRecord(input)) fail("requirements must be an object");
  if (input.provenance !== "synthetic") fail("requirements provenance must be synthetic");
  if (!Array.isArray(input.rows)) fail("requirements.rows must be an array");
  const seen = new Set<string>();
  const rows: RequirementRow[] = input.rows.map((entry, index) => {
    if (!isRecord(entry)) fail(`requirements.rows[${index}] must be an object`);
    const insurerLabel = requireString(entry.insurerLabel, `requirements.rows[${index}].insurerLabel`);
    const serviceCode = requireString(entry.serviceCode, `requirements.rows[${index}].serviceCode`);
    const serviceName = requireString(entry.serviceName, `requirements.rows[${index}].serviceName`);
    const serviceCategory = entry.serviceCategory;
    if (typeof serviceCategory !== "string" || !CATEGORIES.has(serviceCategory as ServiceCategory)) {
      fail(`requirements.rows[${index}].serviceCategory is invalid`);
    }
    if (!Array.isArray(entry.items) || entry.items.length === 0) {
      fail(`requirements.rows[${index}].items must be a non-empty array`);
    }
    const key = `${insurerLabel}::${serviceCode}`;
    if (seen.has(key)) fail(`duplicate requirements row ${key}`);
    seen.add(key);
    const items = entry.items.map((item, itemIndex) => {
      if (!isRecord(item)) fail(`requirements.rows[${index}].items[${itemIndex}] must be an object`);
      const itemId = requireString(item.itemId, `item ${itemIndex} itemId`);
      const label = requireString(item.label, `item ${itemIndex} label`);
      if (item.heldBy !== "patient" && item.heldBy !== "clinic") {
        fail(`${key} item ${itemId} heldBy must be patient or clinic`);
      }
      const heldBy: "patient" | "clinic" = item.heldBy;
      if (item.source !== ITEM_SOURCE) fail(`${key} item ${itemId} source note is wrong`);
      if (item.verified !== false) fail(`${key} item ${itemId} must have verified false`);
      return {
        itemId,
        label,
        heldBy,
        source: ITEM_SOURCE,
        verified: false as const,
      };
    });
    return {
      insurerLabel,
      serviceCode,
      serviceName,
      serviceCategory: serviceCategory as ServiceCategory,
      items,
    };
  });
  return rows;
}

export function validateCases(input: unknown): Case[] {
  if (!Array.isArray(input)) fail("cases must be an array");
  if (input.length !== 25) fail(`expected 25 cases, found ${input.length}`);
  const caseIds = new Set<string>();
  const eventIds = new Set<string>();
  const cases: Case[] = input.map((entry, index) => {
    if (!isRecord(entry)) fail(`cases[${index}] must be an object`);
    const id = requireString(entry.id, `cases[${index}].id`);
    if (caseIds.has(id)) fail(`duplicate case id ${id}`);
    caseIds.add(id);
    const service = entry.service;
    if (!isRecord(service)) fail(`${id} service must be an object`);
    const serviceCategory = entry.serviceCategory;
    if (typeof serviceCategory !== "string" || !CATEGORIES.has(serviceCategory as ServiceCategory)) {
      fail(`${id} serviceCategory is invalid`);
    }
    if (!Array.isArray(entry.events)) fail(`${id} events must be an array`);
    const events = entry.events.map((event, eventIndex) => {
      if (!isRecord(event)) fail(`${id} events[${eventIndex}] must be an object`);
      const eventId = requireString(event.id, `${id} event id`);
      if (eventIds.has(eventId)) fail(`duplicate event id ${eventId}`);
      eventIds.add(eventId);
      if (event.caseId !== id) fail(`${eventId} caseId must be ${id}`);
      if (typeof event.type !== "string" || !EVENT_TYPES.has(event.type as EventType)) {
        fail(`${eventId} has an unknown type`);
      }
      if (typeof event.actor !== "string" || !PARTIES.has(event.actor as Party)) {
        fail(`${eventId} has an unknown actor`);
      }
      if (event.at !== null && (typeof event.at !== "string" || event.at.trim() === "")) {
        fail(`${eventId} at must be an ISO string or null`);
      }
      if (event.provenance !== "synthetic") fail(`${eventId} provenance must be synthetic`);
      if (event.evidenceRef !== null && typeof event.evidenceRef !== "string") {
        fail(`${eventId} evidenceRef must be a string or null`);
      }
      requireString(event.source, `${eventId} source`);
      const built = {
        id: eventId,
        caseId: id,
        type: event.type as EventType,
        actor: event.actor as Party,
        at: event.at as string | null,
        source: event.source as string,
        evidenceRef: event.evidenceRef as string | null,
        provenance: "synthetic" as const,
      };
      if (event.detail !== undefined) {
        if (!isRecord(event.detail)) fail(`${eventId} detail must be an object`);
        return { ...built, detail: clone(event.detail) };
      }
      return built;
    });
    const caseData: Case = {
      id,
      patientLabel: requireString(entry.patientLabel, `${id} patientLabel`),
      clinicLabel: requireString(entry.clinicLabel, `${id} clinicLabel`),
      insurerLabel: requireString(entry.insurerLabel, `${id} insurerLabel`),
      service: {
        code: requireString(service.code, `${id} service.code`),
        name: requireString(service.name, `${id} service.name`),
      },
      serviceCategory: serviceCategory as ServiceCategory,
      events,
    };
    if (entry.scenario !== undefined) {
      caseData.scenario = requireString(entry.scenario, `${id} scenario`);
    }
    return caseData;
  });
  if (!caseIds.has("DX-1042")) fail("DX-1042 is missing");
  return cases;
}

export function loadDirectory(): Directory {
  return validateDirectory(clone(directoryJson));
}

export function loadRequirements(): RequirementRow[] {
  return validateRequirements(clone(requirementsJson));
}

export function loadCases(): Case[] {
  return validateCases(clone(casesJson));
}

export { SERVICE_CODES, ITEM_SOURCE };
