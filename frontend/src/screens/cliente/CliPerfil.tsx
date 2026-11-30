import React, { useState } from 'react'
import { db, sincronizar } from '../../data'
import { api, ApiError } from '../../api'
import { useToast, Field } from '../../ui'
import { useNav } from '../../shell'

export default function CliPerfil() {
  const toast = useToast()
  const nav = useNav()
  // A ficha do próprio tutor vem de GET /clientes/:id (o servidor libera o
  // tutor para ler o próprio cadastro — RN10) e é carregada com o perfil.
  const cliente = db.clienteAtual
  const [nome, setNome] = useState(cliente?.nome ?? '')
  const [email, setEmail] = useState(cliente?.email ?? '')
  const [telefone, setTelefone] = useState(cliente?.telefone ?? '')
  const [endereco, setEndereco] = useState(cliente?.endereco ?? '')
  const [salvando, setSalvando] = useState(false)
  const [baixando, setBaixando] = useState(false)

  const salvar = async () => {
    if (!cliente) return
    setSalvando(true)
    try {
      await api.clientes.atualizar(cliente.id, { nome, email, telefone, endereco })
      await sincronizar('fidelidade') // recarrega ficha + pontos numa passada
      toast('Perfil atualizado no banco.', 'ok')
    } catch (err) {
      toast(err instanceof ApiError ? err.mensagem : 'Não foi possível salvar o perfil.', 'err')
    } finally {
      setSalvando(false)
    }
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Meu Perfil</h1>
          <div className="sub">Seus dados de acesso e preferências</div>
        </div>
      </div>

      <div className="grid-2" style={{ alignItems: 'start' }}>
        <div className="card card-pad">
          <h3 className="mb-16" style={{ fontSize: 15 }}>Dados pessoais</h3>
          <div className="form-grid">
            <Field label="Nome completo" required full><input value={nome} onChange={e => setNome(e.target.value)} /></Field>
            <Field label="E-mail" required><input value={email} onChange={e => setEmail(e.target.value)} /></Field>
            <Field label="Telefone"><input value={telefone} onChange={e => setTelefone(e.target.value)} /></Field>
            <Field label="Endereço" full><input value={endereco} onChange={e => setEndereco(e.target.value)} /></Field>
          </div>
          <div className="form-actions">
            <button className="btn btn-primary" disabled={salvando || !cliente} onClick={salvar}>
              {salvando ? 'Salvando…' : 'Salvar alterações'}
            </button>
          </div>
        </div>

        <div>
          <div className="card card-pad mb-16">
            <h3 className="mb-12" style={{ fontSize: 15 }}>Notificações</h3>
            <p className="small muted" style={{ marginBottom: 0 }}>
              Os lembretes de agendamento são enviados por e-mail 24h antes do horário confirmado.
              Os avisos de retorno e de vacina usam o mesmo e-mail cadastrado acima.
            </p>
          </div>

          <div className="card card-pad">
            <h3 className="mb-12" style={{ fontSize: 15 }}>Privacidade (LGPD)</h3>
            <div className="kv"><span className="k">Consentimento de uso de dados</span><span className="v"><span className="badge badge-green">concedido</span></span></div>
            <div className="flex mt-12" style={{ flexWrap: 'wrap' }}>
              <button className="btn btn-outline btn-sm" onClick={() => nav('privacidade')}>Ver política</button>
              <button className="btn btn-outline btn-sm" disabled={baixando} onClick={async () => {
                setBaixando(true)
                try {
                  const dados = await api.privacidade.meusDados()
                  const blob = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' })
                  const url = URL.createObjectURL(blob)
                  const link = document.createElement('a')
                  link.href = url
                  link.download = `petplus-meus-dados-${new Date().toISOString().slice(0, 10)}.json`
                  document.body.appendChild(link)
                  link.click()
                  link.remove()
                  setTimeout(() => URL.revokeObjectURL(url), 1000)
                  toast('Download dos seus dados solicitado.', 'ok')
                } catch (err) {
                  toast(err instanceof ApiError ? err.mensagem : 'Não foi possível exportar os dados.', 'err')
                } finally {
                  setBaixando(false)
                }
              }}>{baixando ? 'Preparando…' : 'Baixar meus dados'}</button>
            </div>
            <p className="tiny muted mt-12" style={{ marginBottom: 0 }}>
              Para correção, inativação da conta ou outras solicitações, procure a equipe da unidade.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
