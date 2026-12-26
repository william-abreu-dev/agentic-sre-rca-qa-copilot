export function investigateIncident({ source, service, httpStatus, sanitizedLog, sanitizedDiff }) {
  const combined = `${service ?? ""} ${sanitizedLog ?? ""} ${sanitizedDiff ?? ""}`.toLowerCase();

  if (httpStatus === 503 || /(503|upstream timeout|circuit breaker|gateway timeout|econnrefused)/i.test(combined)) {
    return {
      severity: "P1",
      category: "upstream_availability",
      confidence: 0.94,
      probableRootCause:
        "Timeout ou indisponibilidade do servico upstream apos alteracao recente de timeout/retry ou falha de gateway.",
      blastRadius: `Alto impacto no servico ${service} com falhas HTTP 503 em requisicoes de clientes.`,
      recommendedAction:
        "Validar healthcheck do upstream, comparar timeout do ultimo commit e preparar rollback controlado (aguardando aprovacao humana)."
    };
  }

  if (/(pool exhausted|too many connections|deadlock|pg_stat|connection pool|sqlstate)/i.test(combined)) {
    return {
      severity: "P1",
      category: "database_saturation",
      confidence: 0.92,
      probableRootCause:
        "Exaustao do pool de conexoes do banco de dados causada por query sem indice, transacao aberta ou aumento de concorrencia.",
      blastRadius: `Degradacao severa em ${service} com filas de requisicoes travadas aguardando conexao.`,
      recommendedAction:
        "Inspecionar queries lentas (pg_stat_activity), validar limite de pool e revisar PR de otimizacao antes de qualquer intervencao em prod."
    };
  }

  if (httpStatus === 422 || /(schema|validation error|missing field|cannot read properties|contract|payload)/i.test(combined)) {
    return {
      severity: "P2",
      category: "api_contract_drift",
      confidence: 0.91,
      probableRootCause:
        "Quebra de contrato JSON/schema entre produtor e consumidor apos deploy sem validacao regressiva de contrato.",
      blastRadius: `Rejeicao parcial (HTTP 422) em fluxos integrados de ${service}; dados preservados sem corrupcao.`,
      recommendedAction:
        "Reverter ou versionar o contrato afetado em homologacao e incorporar teste de contrato no pipeline de CI."
    };
  }

  return {
    severity: "P3",
    category: "latency_or_degradation",
    confidence: 0.84,
    probableRootCause:
      "Aumento de latencia ou cache miss acima do baseline monitorado pela observabilidade.",
    blastRadius: `Impacto localizado no tempo de resposta de ${service}, sem indisponibilidade total.`,
    recommendedAction:
      "Avaliar taxa de hit de cache, metricas P95/P99 no Grafana/Dynatrace e ajustar alerta/teste de SLA."
  };
}