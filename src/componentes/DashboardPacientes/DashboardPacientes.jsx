import { useEffect, useRef, useState } from "react";
import Navbar from "../Navbar/Navbar";
import Header from "../Header/Header";
import { listarPacientes, listarKits, listarTodosPacientes } from "../../services/dashboardService";
import PatientsKPIs from "./PatientsKPIs";
import PatientFilters from "./PatientFilters";
import { calcularIdade, agruparPorFaixas, FAIXAS_ETARIAS } from "../../services/dashboardHelpers";
import "../DashboardMadrinhas/DashboardMadrinhas.css";
import "../Tabela/Tabela.css";
import "./DashboardPacientes.css";

const TAMANHO_PAGINA = 20;

// Quem não tem câncer é identificado pelo motivo da solicitação
function tratamentoDe(paciente) {
    const { tipoCancer, motivo } = paciente.dadosMedicos ?? {};
    return (tipoCancer && tipoCancer !== "Não se aplica" ? tipoCancer : motivo) ?? null;
}

function DashboardPacientes({ irParaFormulario, irParaMadrinhas, irParaEnvios, irParaDocumentos, irParaSolicitacoes, sair }) {
    const [pagina, setPagina] = useState(0);
    const [resultado, setResultado] = useState({ content: [], totalPages: 0, totalElements: 0 });
    const [carregando, setCarregando] = useState(true);
    const [erro, setErro] = useState("");

    // KPIs e filtros
    const [kitsKPIs, setKitsKPIs] = useState(null);
    const [kpiFaixa, setKpiFaixa] = useState(null);
    const [kpiTratamento, setKpiTratamento] = useState(null);
    const [filtroBusca, setFiltroBusca] = useState("");
    const [filtroFaixa, setFiltroFaixa] = useState("");
    const [filtroTratamento, setFiltroTratamento] = useState("");
    const [filtroStatus, setFiltroStatus] = useState("");
    const [tratamentosDisponiveis, setTratamentosDisponiveis] = useState([]);
    const [statusDisponiveis, setStatusDisponiveis] = useState([]);
    const [modoClientSide, setModoClientSide] = useState(false);
    const pacientesTodosRef = useRef(null);

    useEffect(() => {
        let ativo = true;
        async function carregarPaginaServerSide() {
            setCarregando(true);
            try {
                // comportamento padrão mantido: listarPacientes sem options aplica filtro CONCLUIDA
                const dados = await listarPacientes(pagina, TAMANHO_PAGINA);
                if (!ativo) return;
                setResultado({
                    content: dados.content ?? [],
                    totalPages: dados.totalPages ?? 0,
                    totalElements: dados.totalElements ?? 0,
                });
            } catch (error_) {
                if (ativo) setErro(error_.response?.data?.mensagem ?? "Não foi possível carregar os pacientes.");
            } finally {
                if (ativo) setCarregando(false);
            }
        }

        if (!modoClientSide) carregarPaginaServerSide(); else setCarregando(false);
        return () => { ativo = false; };
    }, [pagina, modoClientSide]);

    // KPIs: carregamento inicial
    useEffect(() => {
        let ativo = true;
        async function carregarKPIs() {
            try {
                const kits = await listarKits();
                if (!ativo) return;
                const nomesEntrega = ["dataEntrega", "entregaData", "data_entrega", "deliveredAt", "entregueEm"];
                const temCampoEntrega = kits.some((kit) =>
                    nomesEntrega.some((nome) => (kit && Object.prototype.hasOwnProperty.call(kit, nome) && kit[nome])));
                if (temCampoEntrega) {
                    const hoje = new Date();
                    const inicioAtual = new Date(hoje);
                    inicioAtual.setDate(hoje.getDate() - 29);
                    const fimAtual = new Date(hoje);
                    fimAtual.setHours(23, 59, 59, 999);
                    const inicioAnterior = new Date(inicioAtual);
                    inicioAnterior.setDate(inicioAtual.getDate() - 30);
                    const extrairDataEntrega = (kit) => {
                        for (const nome of nomesEntrega) {
                            const c = kit?.[nome];
                            if (!c) continue;
                            const s = String(c);
                            const d = /^\d{4}-\d{2}-\d{2}$/.test(s) ? new Date(`${s}T00:00:00`) : new Date(s);
                            if (!Number.isNaN(d.getTime())) return d;
                        }
                        return null;
                    };
                    const contar = (inicio, fim) => kits.filter((kit) => {
                        const data = extrairDataEntrega(kit);
                        if (!data) return false;
                        return data >= inicio && data <= fim;
                    }).length;
                    const totalAtual = contar(inicioAtual, fimAtual);
                    const totalAnterior = contar(inicioAnterior, new Date(inicioAtual.getTime() - 1));
                    const percentual = totalAnterior ? Math.round(((totalAtual - totalAnterior) / totalAnterior) * 100) : null;
                    const periodoLabel = `${inicioAtual.toLocaleDateString()} – ${fimAtual.toLocaleDateString()}`;
                    setKitsKPIs({ totalUltimoPeriodo: totalAtual, periodoLabel, comparacaoPercent: percentual, disponivel: true });
                } else {
                    setKitsKPIs({ disponivel: false });
                }

                // buscar TODOS os pacientes para KPIs (todos os status)
                const todasPaginas = await listarTodosPacientes(200, { includeAllStatuses: true });
                if (!ativo) return;
                pacientesTodosRef.current = todasPaginas || [];

                const agrupamento = agruparPorFaixas(pacientesTodosRef.current);
                const dominante = agrupamento.dominante;
                setKpiFaixa({ label: dominante ? `${dominante.faixa.label}` : null, descricao: dominante ? `${dominante.total} solicitações` : null });

                const contadorTratamentos = {};
                for (const p of pacientesTodosRef.current) {
                    const t = tratamentoDe(p);
                    if (!t) continue;
                    const chave = String(t).trim();
                    contadorTratamentos[chave] = (contadorTratamentos[chave] ?? 0) + 1;
                }
                const entries = Object.entries(contadorTratamentos).map(([k, v]) => ({ k, v })).sort((a, b) => b.v - a.v);
                if (entries.length) {
                    const top = entries[0];
                    const totalConsiderados = pacientesTodosRef.current.filter((p) => (tratamentoDe(p))).length || 1;
                    const percentualTrat = Math.round((top.v / totalConsiderados) * 100);
                    setKpiTratamento({ label: top.k, percentual: percentualTrat });
                } else {
                    setKpiTratamento({ label: null, percentual: null });
                }

                const tratamentos = [...new Set(pacientesTodosRef.current.map((p) => tratamentoDe(p)).filter(Boolean))].sort();
                setTratamentosDisponiveis(tratamentos);
                const statusSet = [...new Set(pacientesTodosRef.current.map((p) => p.statusSolicitacao ?? p.status ?? "").filter(Boolean))].sort();
                setStatusDisponiveis(statusSet);
            } catch (err) {
                console.error("Erro ao carregar KPIs:", err);
            }
        }
        carregarKPIs();
        return () => { ativo = false; };
    }, []);

    // Aplicar filtros (modo client-side quando filtros ativados)
    useEffect(() => {
        const filtrosAtivos = Boolean(filtroBusca || filtroFaixa || filtroTratamento || filtroStatus);
        async function aplicarFiltrosClientSide() {
            setModoClientSide(true);
            setCarregando(true);
            try {
                const todos = pacientesTodosRef.current?.length ? pacientesTodosRef.current : await listarTodosPacientes(200, { includeAllStatuses: true });
                pacientesTodosRef.current = todos;
                let filtrados = todos;
                if (filtroBusca) {
                    const b = filtroBusca.toLowerCase();
                    filtrados = filtrados.filter((p) => `${p.id} ${p.nomeCompleto ?? ""} ${p.email ?? ""}`.toLowerCase().includes(b));
                }
                if (filtroFaixa) {
                    const faixa = FAIXAS_ETARIAS.find((f) => f.key === filtroFaixa);
                    if (faixa) filtrados = filtrados.filter((p) => {
                        const idade = calcularIdade(p.dtNasc);
                        return idade != null && idade >= faixa.min && idade <= faixa.max;
                    });
                }
                if (filtroTratamento) {
                    filtrados = filtrados.filter((p) => (tratamentoDe(p)) === filtroTratamento);
                }
                if (filtroStatus) {
                    filtrados = filtrados.filter((p) => (p.statusSolicitacao ?? p.status) === filtroStatus);
                }
                const totalElements = filtrados.length;
                const totalPages = Math.max(1, Math.ceil(totalElements / TAMANHO_PAGINA));
                const page = Math.max(0, Math.min(pagina, totalPages - 1));
                const content = filtrados.slice(page * TAMANHO_PAGINA, (page + 1) * TAMANHO_PAGINA);
                setResultado({ content, totalPages, totalElements });
            } catch (err) {
                setErro("Erro ao aplicar filtros localmente.");
            } finally {
                setCarregando(false);
            }
        }

        if (filtrosAtivos) aplicarFiltrosClientSide(); else { pacientesTodosRef.current = pacientesTodosRef.current ?? null; setModoClientSide(false); }
    }, [filtroBusca, filtroFaixa, filtroTratamento, filtroStatus, pagina]);

    const pacientes = resultado.content;

    function mudarPagina(proxima) {
        setCarregando(true);
        setErro("");
        setPagina(proxima);
    }

    return (
        <div className="app">
            <Navbar
                irParaFormulario={irParaFormulario}
                irParaMadrinhas={irParaMadrinhas}
                irParaEnvios={irParaEnvios}
                irParaDocumentos={irParaDocumentos}
                irParaSolicitacoes={irParaSolicitacoes}
                pagina="pacientes"
                sair={sair}
            />
            <main className="conteudo">
                <Header titulo="Pacientes" descricao="Solicitações registradas no sistema" mostrarBotao={false} />
                <PatientsKPIs kpiKits={kitsKPIs} kpiFaixa={kpiFaixa} kpiTratamento={kpiTratamento} />
                <PatientFilters
                  busca={filtroBusca}
                  onBuscaChange={(v) => { setFiltroBusca(v); setPagina(0); }}
                  faixaSelecionada={filtroFaixa}
                  onFaixaChange={(v) => { setFiltroFaixa(v); setPagina(0); }}
                  tratamentos={tratamentosDisponiveis}
                  tratamentoSelecionado={filtroTratamento}
                  onTratamentoChange={(v) => { setFiltroTratamento(v); setPagina(0); }}
                  statusOptions={statusDisponiveis}
                  statusSelecionado={filtroStatus}
                  onStatusChange={(v) => { setFiltroStatus(v); setPagina(0); }}
                  onLimpar={() => { setFiltroBusca(""); setFiltroFaixa(""); setFiltroTratamento(""); setFiltroStatus(""); setPagina(0); }}
                />
                <section className="resumoPacientes">
                    <strong>{resultado.totalElements} pacientes</strong>
                </section>
                {erro && <p role="alert">{erro}</p>}
                <div className="containerTabela">
                    <div className="tabela">
                        <table>
                            <thead>
                                <tr>
                                    <th>ID</th>
                                    <th>Paciente</th>
                                    <th>Data da solicitação</th>
                                    <th>Tratamento</th>
                                    <th>Localidade</th>
                                </tr>
                            </thead>
                            <tbody>
                                {pacientes.map((paciente) => (
                                    <tr key={paciente.id}>
                                        <td>#{paciente.id}</td>
                                        <td><strong>{paciente.nomeCompleto ?? "Sem nome"}</strong><br /><span>{paciente.email ?? "-"}</span></td>
                                        <td>{paciente.dtPedido ? new Date(`${paciente.dtPedido}T00:00:00`).toLocaleDateString("pt-BR") : "-"}</td>
                                        <td>{tratamentoDe(paciente) ?? "-"}</td>
                                        <td>{[paciente.endereco?.cidade, paciente.endereco?.estado].filter(Boolean).join(" / ") || "-"}</td>
                                    </tr>
                                ))}
                                {!carregando && pacientes.length === 0 && <tr><td colSpan="5">Nenhum paciente encontrado.</td></tr>}
                            </tbody>
                        </table>
                        {carregando && <p className="estadoTabela">Carregando pacientes...</p>}
                    </div>
                </div>
                <div className="paginacaoPacientes">
                    <button type="button" disabled={pagina === 0 || carregando} onClick={() => mudarPagina(pagina - 1)}>Anterior</button>
                    <span>Página {resultado.totalPages === 0 ? 0 : pagina + 1} de {resultado.totalPages}</span>
                    <button type="button" disabled={carregando || pagina + 1 >= resultado.totalPages} onClick={() => mudarPagina(pagina + 1)}>Próxima</button>
                </div>
            </main>
        </div>
    );
}

export default DashboardPacientes;
