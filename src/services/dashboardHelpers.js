// Helpers para cálculo de idade e agrupamento por faixas etárias
export const FAIXAS_ETARIAS = [
  { key: "1-17", label: "1–17", min: 1, max: 17 },
  { key: "18-29", label: "18–29", min: 18, max: 29 },
  { key: "30-44", label: "30–44", min: 30, max: 44 },
  { key: "45-58", label: "45–58", min: 45, max: 58 },
  { key: "59+", label: "59+", min: 59, max: Infinity },
];

export function calcularIdade(dtNasc) {
  if (!dtNasc) return null;
  const texto = String(dtNasc);
  const nascimento = /^\d{4}-\d{2}-\d{2}$/.test(texto)
    ? new Date(`${texto}T00:00:00`)
    : new Date(texto);
  if (Number.isNaN(nascimento.getTime())) return null;
  const hoje = new Date();
  let idade = hoje.getFullYear() - nascimento.getFullYear();
  const mesDiff = hoje.getMonth() - nascimento.getMonth();
  if (mesDiff < 0 || (mesDiff === 0 && hoje.getDate() < nascimento.getDate())) idade--;
  return idade;
}

export function agruparPorFaixas(pacientes = [], faixas = FAIXAS_ETARIAS) {
  const contagens = faixas.reduce((acc, faixa) => ({ ...acc, [faixa.key]: 0 }), {});
  for (const paciente of pacientes) {
    const idade = calcularIdade(paciente.dtNasc);
    if (idade == null) continue; // ignorar sem dtNasc válido
    const faixa = faixas.find((f) => idade >= f.min && idade <= f.max);
    if (faixa) contagens[faixa.key] = (contagens[faixa.key] ?? 0) + 1;
  }
  const lista = faixas.map((f) => ({ faixa: f, total: contagens[f.key] ?? 0 }));
  const dominante = lista.reduce((best, cur) => (cur.total > (best?.total ?? -1) ? cur : best), null);
  return { contagens, lista, dominante };
}
