# War Room & Shift-Left Closure Runbook

1. **T+0 min (Alert Triggered):** Observability tool (Dynatrace, Grafana, Zabbix) posts alert payload to the intake webhook.
2. **T+1 min (Sanitized Investigation):** SRE opens the drafted RCA and validates probable root cause against live APM dashboards.
3. **T+5 min (Human-Approved Containment):** Only after human confirmation in the War Room is a rollback or hotfix executed.
4. **Post-Incident (Shift-Left Closure):** Reviewer approves or refines the drafted Playwright regressive test and POP update PR so the defect cannot recur undetected.