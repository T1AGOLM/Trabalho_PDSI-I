import React, { useState, useEffect } from 'react'
import { db, sincronizar } from '../../data'
import { fmtDate } from '../../utils'
import { EmptyState } from '../../ui'
import { useNav, useMeuId } from '../../shell'
import { Icon } from '../../icons'

const TIPO_META: Record<string, { icon: string; label: string }> = {
  'vacina': { icon: 'vaccine', label: 'Vacina' },
  'atendimento': { icon: 'stethoscope', label: 'Atendimento' },
  'banho': { icon: 'bath', label: 'Banho/Tosa' },
  'observação': { icon: 'note', label: 'Observação' },
}

export default function CliHistorico() {
  const nav = useNav()
  const meuId = useMeuId()
  const meusPets = db.pets.filter(p => p.clienteId === meuId)
  const [petId, setPetId] = useState(meusPets[0]?.id ?? 0)
  const pet = meusPets.find(p => p.id === petId)

  const [registros, setRegistros] = useState([...db.registrosSaude])
  const [erroConsulta, setErroConsulta] = useState('')
  useEffect(() => {
    let atual = true
    void sincronizar('registrosSaude').then(ok => {
      if (!atual) return
      if (ok) setRegistros([...db.registrosSaude])
      else setErroConsulta('Não foi possível atualizar o histórico. Recarregue a página para tentar novamente.')
    })
    return () => { atual = false }
  }, [])

  const regs = registros.filter(r => r.petId === petId).sort((a, b) => b.data.localeCompare(a.data))

  const proximaVacina = regs.find(r => r.tipo === 'vacina')

  return (
    <div>
      {erroConsulta && <div role="alert" className="alert danger">{erroConsulta}</div>}
      <div className="page-head">
        <div>
          <h1>Histórico de Saúde</h1>
          <div className="sub">Acompanhe online a linha do tempo de cuidados</div>
        </div>
      </div>

      <div className="filter-bar">
        {meusPets.map(p => (
          <button key={p.id} className={`btn ${petId === p.id ? 'btn-primary' : 'btn-outline'}`} onClick={() => setPetId(p.id)}>
            {p.nome}
          </button>
        ))}
      </div>

      {!pet ? <div className="card"><EmptyState icon="paw" title="Nenhum pet cadastrado" sub="Cadastre um pet para acompanhar o histórico de saúde." /></div> : (
      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card card-pad">
          <div className="flex mb-16" style={{ gap: 14 }}>
            <div className="stat-icon bg-teal" style={{ width: 54, height: 54 }}><Icon name="paw" size={26} /></div>
            <div>
              <div className="bold" style={{ fontSize: 16 }}>{pet.nome}</div>
              <div className="small muted">{pet.especie} · {pet.raca} · {pet.porte} · {pet.idade} ano(s)</div>
            </div>
          </div>
          <div className="alert info" style={{ marginBottom: 0 }}>
            <Icon name="vaccine" size={17} /> <span>Última vacina registrada: {proximaVacina ? `${fmtDate(proximaVacina.data)} — ${proximaVacina.descricao}` : 'nenhuma'}</span>
          </div>
          <div className="divider" />
          <div className="alert warn" style={{ marginBottom: 0 }}>
            <Icon name="alert" size={17} /> <span><b>Observações:</b> {pet.observacoesSaude || 'Nenhuma.'}</span>
          </div>
        </div>

        <div className="card card-pad">
          {regs.length === 0 ? <EmptyState icon="clipboard" title="Nenhum registro" /> : (
            <div className="timeline">
              {regs.map(r => (
                <div className="tl-item" key={r.id}>
                  <div className={`tl-dot ${r.tipo}`} />
                  <div className="tl-date">{fmtDate(r.data)} · {TIPO_META[r.tipo].label}</div>
                  <div className="tl-title" style={{ display: 'flex', alignItems: 'center', gap: 6 }}><Icon name={TIPO_META[r.tipo].icon} size={14} /> {TIPO_META[r.tipo].label}</div>
                  <div className="tl-desc">{r.descricao}</div>
                </div>
              ))}
            </div>
          )}
          <div className="alert info mt-16" style={{ marginBottom: 0 }}>Dúvidas sobre algum registro? Fale com a equipe pelo petshop ou agende uma consulta.</div>
          <button className="btn btn-outline btn-block mt-12" onClick={() => nav('cli-agendar')}>Agendar consulta</button>
        </div>
      </div>
      )}
    </div>
  )
}
