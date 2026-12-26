# Agentic SRE, RCA & Shift-Left QA Copilot

**Independent Engineering Lab by William Abreu**

Practical multi-stage agentic workflow for 24x7 production sustainment and War Room operations: ingests observability alerts (Dynatrace, Grafana, Zabbix), deterministically scrubs **secrets, internal IPs, and LGPD PII**, investigates probable root cause against deploy diffs, drafts an **RCA + Playwright regressive test + POP/Runbook update**, and enforces a strict **Human-in-the-Loop (HITL) Draft PR gate** with zero autonomous production rollbacks.

- **Interactive War Room Simulator (GitHub Pages):** https://william-abreu-dev.github.io/agentic-sre-rca-qa-copilot/
- **Observability Alert Payloads:** `webhooks/alert-samples.json`
- **Supply Chain Hygiene:** Zero external npm dependencies (`0 vulnerabilities`).

---

## Architecture Flow

```mermaid
flowchart LR
    A[Observability Alert Webhook] --> B[Agent 1: Secrets, Internal IP & LGPD Scrub]
    B --> C[Agent 2: RCA Investigator + Deploy Diff]
    C --> D[Agent 3: Draft RCA + Playwright Test + POP]
    D --> E[Stage 4: Draft PR & Human-in-the-Loop Gate]
    E -->|Human Approves PR| F[Merge RCA, Regressive Test & POP]
    E -->|Human Authorizes Rollback| G[Controlled Human-Approved Rollback]
    E -->|Rejected| H[Hold for Further APM Evidence]
```

---

## Verified Engineering Guardrails

| Guardrail | Implementation | Verified By |
|---|---|---|
| **Secrets & LGPD Scrub** | Redacts Bearer tokens, API keys, passwords, RFC1918 private IPs, CPF, CNPJ, emails, and phones from raw logs before investigation. | `tests/sre-guardrails.test.mjs` |
| **Root Cause Correlation** | Correlates sanitized logs, HTTP status, and recent deploy diffs into `P1`/`P2`/`P3` severity and containment guidance. | `tests/sre-guardrails.test.mjs` |
| **Shift-Left QA & POP** | Generates Draft RCA Markdown, Playwright regressive test, and POP update inside a single auditable Draft PR. | `tests/sre-guardrails.test.mjs` |
| **Zero Autonomous Prod Actions** | `autoRollbackExecuted` and `autoMergedToProd` stay `false` until explicit human review with reviewer identity is logged. | `tests/sre-guardrails.test.mjs` |

---

## Quick Start (Local)

```bash
npm test
npm run build:pages
```

---

## Documentation
- [Architecture & Right-Sized Complexity](docs/architecture.md)
- [Security, Secrets & LGPD Policy](docs/lgpd-security-policy.md)
- [War Room & Shift-Left Closure Runbook](docs/war-room-runbook.md)