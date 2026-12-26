# Security, Secrets & LGPD Governance Policy

1. **Zero Secret Leakage:** Production logs frequently contain accidental Authorization headers, API keys, connection passwords, and internal network topology (RFC1918 IPs). All are scrubbed deterministically before any LLM or agentic analysis.
2. **LGPD Minimization:** Customer identifiers (CPF, CNPJ, email, phone) present in stack traces or error payloads are redacted prior to RCA generation.
3. **No Autonomous Production Mutations:** The copilot has read/draft capability only. Rollbacks, config edits, and test merges require explicit human approval with reviewer attribution.