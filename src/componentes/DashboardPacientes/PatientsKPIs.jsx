import CardInfo from "../CardInfo/CardInfo";
import "./PatientsKPIs.css";

function PatientsKPIs({ kpiKits, kpiFaixa, kpiTratamento }) {
  // kpiKits: { totalUltimoPeriodo, periodoLabel, comparacaoPercent, disponivel: boolean }
  return (
    <div className="patients-kpis">
      <div className="cards">
        <CardInfo
          titulo="Kits doados no último mês"
          valor={kpiKits?.disponivel ? (kpiKits.totalUltimoPeriodo ?? "-") : "-"}
          descricao={kpiKits?.disponivel ? (kpiKits.periodoLabel ?? "") : "Data de entrega não disponível na API"}
        />
        <CardInfo titulo="Faixa etária de mais solicitações" valor={kpiFaixa?.label ?? "-"}
          descricao={kpiFaixa?.descricao ?? "—"} />
        <CardInfo titulo="Tipo de tratamento mais recorrente" valor={kpiTratamento?.label ?? "-"}
          descricao={kpiTratamento?.percentual ? `${kpiTratamento.percentual}% dos solicitantes` : ""} />
      </div>
    </div>
  );
}

export default PatientsKPIs;
