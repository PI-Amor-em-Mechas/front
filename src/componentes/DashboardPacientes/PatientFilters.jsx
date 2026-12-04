import { FAIXAS_ETARIAS } from "../../services/dashboardHelpers";
import "./PatientFilters.css";

function PatientFilters({
  busca, onBuscaChange,
  faixaSelecionada, onFaixaChange,
  tratamentos, tratamentoSelecionado, onTratamentoChange,
  statusOptions, statusSelecionado, onStatusChange,
  onLimpar,
}) {
  return (
    <div className="patient-filters" role="region" aria-label="Filtros de pacientes">
      <div className="filtros-interno">
        <input type="search" placeholder="Buscar por nome, e-mail ou ID..." value={busca} onChange={(e) => onBuscaChange(e.target.value)} />
        <select value={faixaSelecionada ?? ""} onChange={(e) => onFaixaChange(e.target.value)}>
          <option value="">Faixa Etária</option>
          {FAIXAS_ETARIAS.map((f) => <option key={f.key} value={f.key}>{f.label}</option>)}
        </select>
        <select value={tratamentoSelecionado ?? ""} onChange={(e) => onTratamentoChange(e.target.value)}>
          <option value="">Tipo de Tratamento</option>
          {tratamentos.map((t) => <option key={t} value={t}>{t}</option>)}
        </select>
        <select value={statusSelecionado ?? ""} onChange={(e) => onStatusChange(e.target.value)}>
          <option value="">Todos os Status</option>
          {statusOptions.map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        <button type="button" onClick={onLimpar}>Limpar</button>
      </div>
    </div>
  );
}

export default PatientFilters;
