import crypto from "node:crypto";
import { sanitizeTelemetryText } from "./securitySanitizer.mjs";
import { investigateIncident } from "./rcaInvestigator.mjs";
import { generateArtifacts } from "./qaPopGenerator.mjs";

export class AgenticSreCopilot {
  constructor() {
    this.pullRequestQueue = new Map();
    this.auditLog = [];
  }

  ingestAlertWebhook(alert) {
    if (!alert || !String(alert.rawLog ?? "").trim()) {
      throw new Error("Alert webhook must contain a non-empty rawLog.");
    }

    const incidentId = alert.incidentId ?? `INC-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
    const source = alert.source ?? "Grafana";
    const service = alert.service ?? "core-api";
    const httpStatus = alert.httpStatus ?? 500;

    // 1. Deterministic Security & LGPD Log Sanitizer
    const logScrub = sanitizeTelemetryText(alert.rawLog);
    const diffScrub = sanitizeTelemetryText(alert.recentDiff ?? "");
    const totalRedactions = logScrub.redactedCount + diffScrub.redactedCount;
    const redactedTypes = Array.from(new Set([...logScrub.detectedTypes, ...diffScrub.detectedTypes]));

    // 2. Agentic Investigator (strictly over sanitized telemetry)
    const investigation = investigateIncident({
      source,
      service,
      httpStatus,
      sanitizedLog: logScrub.sanitizedText,
      sanitizedDiff: diffScrub.sanitizedText
    });

    // 3. QA & POP Artifact Generator Agent
    const artifacts = generateArtifacts({
      incidentId,
      source,
      service,
      httpStatus,
      sanitizedLog: logScrub.sanitizedText,
      sanitizedDiff: diffScrub.sanitizedText,
      investigation
    });

    // 4. Mandatory Human-in-the-Loop Gate (Draft PR only; zero autonomous prod mutations)
    const prId = `PR-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
    const draftPr = {
      prId,
      incidentId,
      severity: investigation.severity,
      service,
      state: "draft_pending_human_review",
      autoRollbackExecuted: false,
      autoMergedToProd: false,
      files: [
        `docs/rca/${incidentId.toLowerCase()}.md`,
        `tests/regression/${incidentId.toLowerCase()}.spec.ts`,
        `docs/pop/${service.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-runbook.md`
      ],
      artifacts,
      createdAt: new Date().toISOString()
    };

    this.pullRequestQueue.set(prId, draftPr);
    this.auditLog.push({
      step: "alert_investigated_pr_drafted",
      incidentId,
      prId,
      severity: investigation.severity,
      totalRedactions,
      redactedTypes,
      autoRollbackExecuted: false,
      autoMergedToProd: false,
      at: draftPr.createdAt
    });

    return {
      status: "draft_pending_human_review",
      autoRollbackExecuted: false,
      autoMergedToProd: false,
      incidentId,
      sanitization: {
        sanitizedLog: logScrub.sanitizedText,
        sanitizedDiff: diffScrub.sanitizedText,
        totalRedactions,
        redactedTypes
      },
      investigation,
      draftPr
    };
  }

  reviewDraftPr(prId, { decision, reviewer, note = "" }) {
    const pr = this.pullRequestQueue.get(prId);
    if (!pr) {
      throw new Error(`Draft PR not found: ${prId}`);
    }
    if (!reviewer || !String(reviewer).trim()) {
      throw new Error("Human reviewer identifier is required for audit trail.");
    }
    if (!["approve_pr", "approve_rollback_plan", "reject"].includes(decision)) {
      throw new Error("Decision must be 'approve_pr', 'approve_rollback_plan', or 'reject'.");
    }

    pr.state = decision;
    pr.reviewer = reviewer;
    pr.reviewNote = note;
    pr.reviewedAt = new Date().toISOString();
    pr.approvedForMerge = decision === "approve_pr" || decision === "approve_rollback_plan";
    pr.rollbackAuthorizedByHuman = decision === "approve_rollback_plan";

    this.auditLog.push({
      step: `hitl_${decision}`,
      prId,
      incidentId: pr.incidentId,
      reviewer,
      rollbackAuthorizedByHuman: pr.rollbackAuthorizedByHuman,
      at: pr.reviewedAt
    });

    return pr;
  }
}