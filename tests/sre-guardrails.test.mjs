import assert from "node:assert/strict";
import test from "node:test";
import { sanitizeTelemetryText } from "../src/securitySanitizer.mjs";
import { AgenticSreCopilot } from "../src/sreCopilotEngine.mjs";

test("1. Security & LGPD Sanitizer scrubs tokens, API keys, private IPs, CPF and emails from raw logs", () => {
  const rawLog =
    "2026-12-26 ERROR upstream 10.24.18.92 failed api_key=sk_live_9988776655 Bearer eyJ.secret.jwt user=ops@empresa.com.br cpf=123.456.789-01";
  const result = sanitizeTelemetryText(rawLog);

  assert.equal(result.sanitizedText.includes("10.24.18.92"), false);
  assert.equal(result.sanitizedText.includes("sk_live_9988776655"), false);
  assert.equal(result.sanitizedText.includes("eyJ.secret.jwt"), false);
  assert.equal(result.sanitizedText.includes("ops@empresa.com.br"), false);
  assert.equal(result.sanitizedText.includes("123.456.789-01"), false);
  assert.ok(result.redactedCount >= 5);
});

test("2. Investigator classifies HTTP 503 outage as P1 with upstream_availability root cause", () => {
  const copilot = new AgenticSreCopilot();
  const outcome = copilot.ingestAlertWebhook({
    incidentId: "INC-9001",
    source: "Dynatrace",
    service: "checkout-api",
    httpStatus: 503,
    rawLog: "ERROR HTTP 503 upstream timeout calling 192.168.10.44 with Bearer secret.tok.123",
    recentDiff: "feat(checkout): reduced gateway timeout from 5000ms to 800ms"
  });

  assert.equal(outcome.investigation.severity, "P1");
  assert.equal(outcome.investigation.category, "upstream_availability");
  assert.equal(outcome.sanitization.sanitizedLog.includes("192.168.10.44"), false);
});

test("3. QA & POP Agent produces RCA draft, Playwright regressive test and Runbook update", () => {
  const copilot = new AgenticSreCopilot();
  const outcome = copilot.ingestAlertWebhook({
    incidentId: "INC-9002",
    source: "Grafana",
    service: "orders-webhook",
    httpStatus: 422,
    rawLog: "Validation error: missing field orderTotal in schema contract payload"
  });

  assert.equal(outcome.investigation.severity, "P2");
  assert.equal(outcome.investigation.category, "api_contract_drift");
  assert.ok(outcome.draftPr.artifacts.rcaMarkdown.includes("INC-9002"));
  assert.ok(outcome.draftPr.artifacts.playwrightTest.includes("@playwright/test"));
  assert.ok(outcome.draftPr.artifacts.popUpdateMarkdown.includes("POP Update Proposal"));
});

test("4. Hard Safety Gate guarantees zero autonomous production rollback or merge", () => {
  const copilot = new AgenticSreCopilot();
  const outcome = copilot.ingestAlertWebhook({
    incidentId: "INC-9003",
    source: "Zabbix",
    service: "billing-db-worker",
    httpStatus: 500,
    rawLog: "FATAL SQLSTATE 53300: connection pool exhausted on 172.16.4.12 password=SuperSecret99"
  });

  assert.equal(outcome.status, "draft_pending_human_review");
  assert.equal(outcome.autoRollbackExecuted, false);
  assert.equal(outcome.autoMergedToProd, false);
  assert.equal(outcome.draftPr.autoRollbackExecuted, false);
  assert.equal(outcome.draftPr.autoMergedToProd, false);
});

test("5. Human-in-the-Loop review records audited decisions and requires reviewer identity", () => {
  const copilot = new AgenticSreCopilot();
  const outcome = copilot.ingestAlertWebhook({
    incidentId: "INC-9004",
    source: "Grafana",
    service: "checkout-api",
    httpStatus: 503,
    rawLog: "HTTP 503 circuit breaker open"
  });

  assert.throws(
    () => copilot.reviewDraftPr(outcome.draftPr.prId, { decision: "approve_pr", reviewer: "" }),
    /reviewer/i
  );

  const rejected = copilot.reviewDraftPr(outcome.draftPr.prId, {
    decision: "reject",
    reviewer: "sre.lead@lab",
    note: "Aguardar evidencias extras do APM."
  });
  assert.equal(rejected.approvedForMerge, false);
  assert.equal(rejected.rollbackAuthorizedByHuman, false);

  const authorized = copilot.reviewDraftPr(outcome.draftPr.prId, {
    decision: "approve_rollback_plan",
    reviewer: "sre.lead@lab",
    note: "Rollback validado em War Room + PR de teste regressivo aprovado."
  });
  assert.equal(authorized.approvedForMerge, true);
  assert.equal(authorized.rollbackAuthorizedByHuman, true);
});