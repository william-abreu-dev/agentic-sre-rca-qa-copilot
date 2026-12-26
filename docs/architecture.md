# Architecture & Right-Sized Complexity (SRE, RCA & Shift-Left QA)

## The War Room Problem
During P1/P2 incidents, engineers lose critical MTTR minutes manually correlating APM alerts, logs, and deploy diffs. After mitigation, teams often skip converting the root cause into an automated regressive test and an updated POP, allowing the same incident to return weeks later.

## Multi-Stage Agentic Pipeline (With Hard Boundaries)

| Stage | Component | Responsibility & Safety Boundary |
|---|---|---|
| **Stage 1** | `securitySanitizer.mjs` | Deterministically strips Bearer tokens, API keys, passwords, private RFC1918 IPs, CPF, CNPJ, emails, and phone numbers before AI inspection. |
| **Stage 2** | `rcaInvestigator.mjs` | Correlates sanitized telemetry + HTTP status + recent deploy diff into severity (`P1`-`P3`), probable root cause, and containment guidance. |
| **Stage 3** | `qaPopGenerator.mjs` | Drafts three ready-to-review artifacts: RCA Markdown, Playwright regressive test, and updated POP/Runbook. |
| **Stage 4** | `sreCopilotEngine.mjs` | Opens everything strictly as a Draft PR (`autoRollbackExecuted: false`, `autoMergedToProd: false`) until an engineer signs off. |