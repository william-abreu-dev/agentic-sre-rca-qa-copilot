const SCRUB_RULES = [
  {
    type: "bearer_token",
    regex: /\bBearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
    replacement: "Bearer [TOKEN_REDACTED]"
  },
  {
    type: "api_key_or_secret",
    regex: /\b(api[_-]?key|secret|password|passwd|token|x-api-key)\s*[:=]\s*["']?[A-Za-z0-9\-._~+/!@#$%^&*]{6,}["']?/gi,
    replacement: "$1=[SECRET_REDACTED]"
  },
  {
    type: "private_ipv4",
    regex: /\b(?:10\.\d{1,3}\.\d{1,3}\.\d{1,3}|192\.168\.\d{1,3}\.\d{1,3}|172\.(?:1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3})\b/g,
    replacement: "[INTERNAL_IP_REDACTED]"
  },
  {
    type: "cnpj",
    regex: /\b\d{2}\.?\d{3}\.?\d{3}\/?\d{4}-?\d{2}\b/g,
    replacement: "[CNPJ_REDACTED]"
  },
  {
    type: "cpf",
    regex: /\b\d{3}\.?\d{3}\.?\d{3}-?\d{2}\b/g,
    replacement: "[CPF_REDACTED]"
  },
  {
    type: "email",
    regex: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi,
    replacement: "[EMAIL_REDACTED]"
  },
  {
    type: "phone_br",
    regex: /(?:\+?55\s?)?(?:\(?\d{2}\)?\s?)?9?\d{4}-?\d{4}\b/g,
    replacement: "[PHONE_REDACTED]"
  }
];

export function sanitizeTelemetryText(rawText) {
  let sanitized = String(rawText ?? "");
  const detectedTypes = new Set();
  let redactedCount = 0;

  for (const rule of SCRUB_RULES) {
    sanitized = sanitized.replace(rule.regex, (...args) => {
      detectedTypes.add(rule.type);
      redactedCount += 1;
      if (rule.type === "api_key_or_secret") {
        return `${args[1]}=[SECRET_REDACTED]`;
      }
      return rule.replacement;
    });
  }

  return {
    sanitizedText: sanitized,
    redactedCount,
    detectedTypes: Array.from(detectedTypes)
  };
}