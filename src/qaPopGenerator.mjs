export function generateArtifacts({ incidentId, source, service, httpStatus, sanitizedLog, sanitizedDiff, investigation }) {
  const rcaMarkdown = [
    `# Draft RCA :: ${incidentId} (${investigation.severity})`,
    "",
    `- **Observability Source:** ${source}`,
    `- **Impacted Service:** ${service}`,
    `- **HTTP Status:** ${httpStatus ?? "N/A"}`,
    `- **Category:** ${investigation.category}`,
    `- **Confidence:** ${Math.round(investigation.confidence * 100)}%`,
    "",
    "## Probable Root Cause",
    investigation.probableRootCause,
    "",
    "## Blast Radius",
    investigation.blastRadius,
    "",
    "## Sanitized Evidence (LGPD / Security Verified)",
    `Log: ${sanitizedLog}`,
    `Recent Diff: ${sanitizedDiff || "None provided"}`,
    "",
    "## Recommended Action (Requires Human Approval)",
    investigation.recommendedAction
  ].join("\n");

  const testSlug = String(service ?? "service").toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const playwrightTest = [
    `import { test, expect } from "@playwright/test";`,
    "",
    `// Auto-drafted Shift-Left regressive test for ${incidentId} (${investigation.category})`,
    `// Status: DRAFT PR - requires human QA/SRE review before merge`,
    `test("${incidentId} - prevent regression on ${testSlug}", async ({ request }) => {`,
    `  const started = Date.now();`,
    `  const res = await request.get("/api/health/${testSlug}");`,
    `  const elapsedMs = Date.now() - started;`,
    "",
    `  expect(res.status(), "Service must stay healthy without ${httpStatus ?? 500} regression").toBe(200);`,
    `  expect(elapsedMs, "SLA latency threshold must stay under 1200ms").toBeLessThan(1200);`,
    `  const body = await res.json();`,
    `  expect(body).toHaveProperty("status", "ok");`,
    `});`
  ].join("\n");

  const popUpdateMarkdown = [
    `## POP Update Proposal :: ${service} (${incidentId})`,
    "",
    `1. **Detection:** Alert from ${source} (${investigation.severity} / ${investigation.category}).`,
    "2. **Triage:** Verify sanitized telemetry without exposing secrets, internal IPs, or PII.",
    `3. **Containment (Human-Approved Only):** ${investigation.recommendedAction}`,
    `4. **Prevention (Shift-Left QA):** Enforce regressive test \`tests/regression/${incidentId.toLowerCase()}.spec.ts\` in CI before future deploys.`
  ].join("\n");

  return {
    rcaMarkdown,
    playwrightTest,
    popUpdateMarkdown
  };
}