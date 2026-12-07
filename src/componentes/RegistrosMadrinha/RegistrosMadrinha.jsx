import { useEffect, useState } from "react";
import { buscarRegistrosMadrinha } from "../../services/dashboardService";
import "../CadastroMadrinha/CadastroMadrinha.css";
import "./RegistrosMadrinha.css";

function horarioLocal(valor) {
    return new Date(valor).toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

function RegistrosMadrinha({ madrinha, fechar }) {
    const [registros, setRegistros] = useState(null);
    const [erro, setErro] = useState("");

    useEffect(() => {
        let ativo = true;
        buscarRegistrosMadrinha(madrinha.id)
            .then((dados) => { if (ativo) setRegistros(dados); })
            .catch((error_) => { if (ativo) setErro(error_.response?.data?.erro ?? "Não foi possível carregar os registros."); });
        return () => { ativo = false; };
    }, [madrinha.id]);

    return (
        <div className="fundoModal">
            <div className="modal modalRegistros" role="dialog" aria-label="Pontos e atividades">
                <button type="button" className="fechar" onClick={fechar}>×</button>
                <h1>Pontos e atividades</h1>
                <p>{madrinha.nomeCompleto}</p>
                {erro && <p className="erroCadastro" role="alert">{erro}</p>}
                {!registros && !erro && <p>Carregando...</p>}
                {registros && <>
                    <h2>Entradas e saídas</h2>
                    {registros.pontos.length === 0 ? <p>Nenhum ponto registrado.</p> : (
                        <table>
                            <thead><tr><th>Data e hora</th><th>Tipo</th></tr></thead>
                            <tbody>{registros.pontos.map((ponto, indice) => (
                                <tr key={`${ponto.dataHora}-${indice}`}>
                                    <td>{horarioLocal(ponto.dataHora)}</td>
                                    <td className={ponto.tipo === "IN" ? "entrada" : "saida"}>{ponto.tipo === "IN" ? "Entrada" : "Saída"}</td>
                                </tr>
                            ))}</tbody>
                        </table>
                    )}
                    <h2>Atividades</h2>
                    {registros.atividades.length === 0 ? <p>Nenhuma atividade registrada.</p> : (
                        <table>
                            <thead><tr><th>Data e hora</th><th>Atividade</th></tr></thead>
                            <tbody>{registros.atividades.map((atividade, indice) => (
                                <tr key={`${atividade.dataHora}-${indice}`}>
                                    <td>{horarioLocal(atividade.dataHora)}</td>
                                    <td>{atividade.texto}</td>
                                </tr>
                            ))}</tbody>
                        </table>
                    )}
                </>}
            </div>
        </div>
    );
}

export default RegistrosMadrinha;
