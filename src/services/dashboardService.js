import api from "./api";

export async function listarMadrinhas() {
  const { data } = await api.get("/madrinhas");
  return Array.isArray(data) ? data : [];
}

export async function buscarRegistrosMadrinha(id) {
  const { data } = await api.get(`/madrinhas/${id}/registros`);
  return data;
}

export async function cadastrarMadrinha(madrinha) {
  const { data } = await api.post("/madrinhas", madrinha);
  return data;
}

export async function atualizarMadrinha(id, madrinha) {
  const { data } = await api.put(`/madrinhas/${id}`, madrinha);
  return data;
}

export async function removerMadrinha(id) {
  await api.delete(`/madrinhas/${id}`);
}

export async function atualizarEntregaKit(id, entrega) {
  const { data } = await api.patch(`/kits/${id}/entrega`, entrega);
  return data;
}

export async function removerKit(id) {
  await api.delete(`/kits/${id}`);
}

export async function listarKits() {
  const { data } = await api.get("/kits", { timeout: 30000 });
  return Array.isArray(data) ? data : data?.content ?? [];
}

/**
 * listarPacientes(page, size, options)
 * - Mantém comportamento padrão existente: sem options, inclui statusSolicitacao: "CONCLUIDA"
 * - Para solicitar todos os status, chame com options = { includeAllStatuses: true }
 * - Para passar filtros adicionais, use options.filters = { chave: valor }
 */
export async function listarPacientes(page = 0, size = 20, options = {}) {
  const { includeAllStatuses = false, filters = {} } = options;
  const baseParams = { page, size };
  const statusParam = includeAllStatuses ? {} : { statusSolicitacao: "CONCLUIDA" };
  const params = { ...baseParams, ...statusParam, ...filters };
  const { data } = await api.get("/pacientes", {
    params,
    timeout: 30000,
  });
  return data;
}

/**
 * listarTodosPacientes(size = 100, options)
 * - Percorre todas as páginas retornadas por listarPacientes
 * - Aceita options que serão repassadas a listarPacientes (por exemplo includeAllStatuses)
 */
export async function listarTodosPacientes(size = 100, options = {}) {
  const primeiraPagina = await listarPacientes(0, size, options);
  const totalPaginas = primeiraPagina.totalPages ?? 1;
  const paginasRestantes = await Promise.all(
    Array.from({ length: Math.max(0, totalPaginas - 1) }, (_, indice) =>
      listarPacientes(indice + 1, size, options),
    ),
  );

  return [primeiraPagina, ...paginasRestantes]
    .flatMap((pagina) => pagina.content ?? []);
}
