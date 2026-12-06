import type { Case, Event, RequirementItem, RequirementRow } from "./types";

export type ReadinessItem = {
  itemId: string;
  label: string;
  heldBy: RequirementItem["heldBy"];
  status: "present" | "missing";
  evidenceRef: string | null;
};

export type Readiness = {
  complete: boolean;
  items: ReadinessItem[];
  missingByParty: {
    patient: ReadinessItem[];
    clinic: ReadinessItem[];
  };
};

export type RequirementProposal = {
  insurer: string;
  service: string;
  newItem: {
    itemId: string;
    label: string;
    heldBy: RequirementItem["heldBy"];
  };
  evidenceRef: string | null;
  status: "needs_human_review";
};

function providedDocument(caseData: Case, itemId: string): Event | undefined {
  return caseData.events.find(
    (event) => event.type === "document_provided" && event.detail?.itemId === itemId,
  );
}

export function readinessCheck(caseData: Case, requirements: RequirementRow[]): Readiness {
  const row = requirements.find(
    (item) => item.insurerLabel === caseData.insurerLabel && item.serviceCode === caseData.service.code,
  );
  const items: ReadinessItem[] = (row?.items ?? []).map((required) => {
    const provided = providedDocument(caseData, required.itemId);
    if (provided) {
      return {
        itemId: required.itemId,
        label: required.label,
        heldBy: required.heldBy,
        status: "present",
        evidenceRef: provided.evidenceRef,
      };
    }
    return {
      itemId: required.itemId,
      label: required.label,
      heldBy: required.heldBy,
      status: "missing",
      evidenceRef: null,
    };
  });
  const missing = items.filter((item) => item.status === "missing");
  return {
    complete: row !== undefined && missing.length === 0,
    items,
    missingByParty: {
      patient: missing.filter((item) => item.heldBy === "patient"),
      clinic: missing.filter((item) => item.heldBy === "clinic"),
    },
  };
}

export function hasSubmitOverride(caseData: Case): boolean {
  return caseData.events.some((event) => event.type === "human_approved" && event.detail?.override === true);
}

export function canSubmit(readiness: Readiness, humanOverride: boolean): boolean {
  return readiness.complete || humanOverride === true;
}

export function proposeRequirementUpdate(
  caseData: Case,
  infoRequestEvent: Event,
  requirements: RequirementRow[],
): RequirementProposal | null {
  const itemId = infoRequestEvent.detail?.itemId;
  if (!itemId) return null;
  const row = requirements.find(
    (item) => item.insurerLabel === caseData.insurerLabel && item.serviceCode === caseData.service.code,
  );
  if (row?.items.some((item) => item.itemId === itemId)) return null;
  const heldBy = infoRequestEvent.detail?.heldBy === "patient" ? "patient" : "clinic";
  return {
    insurer: caseData.insurerLabel,
    service: caseData.service.code,
    newItem: {
      itemId,
      label: infoRequestEvent.detail?.label ?? itemId,
      heldBy,
    },
    evidenceRef: infoRequestEvent.evidenceRef,
    status: "needs_human_review",
  };
}
