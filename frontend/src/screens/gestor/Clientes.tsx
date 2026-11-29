import React, { useState } from 'react'
import { db, sincronizar } from '../../data'
import { api, ApiError } from '../../api'
import { fmtDate, getPet, petLabel } from '../../utils'
import { Modal, ConfirmDialog, useToast, EmptyState, Field } from '../../ui'
import type { Cliente, Pet } from '../../types'
import { Icon } from '../../icons'

type Tab = 'tutores' | 'pets'

export default function Clientes() {
  const toast = useToast()
  const [tab, setTab] = useState<Tab>('tutores')
  const [busca, setBusca] = useState('')
  const [clientes, setClientes] = useState<Cliente[]>([...db.clientes])
  const [pets, setPets] = useState<Pet[]>([...db.pets])
  const [novoOpen, setNovoOpen] = useState(false)
  const [editCli, setEditCli] = useState<Cliente | null>(null)
  const [editPet, setEditPet] = useState<Pet | null>(null)
  const [inativar, setInativar] = useState<{ tipo: 'cli' | 'pet'; item: Cliente | Pet; reativar?: boolean } | null>(null)
  const [alterandoStatus, setAlterandoStatus] = useState(false)
  const operacaoStatus = React.useRef(false)
  const [detalhe, setDetalhe] = useState<Cliente | null>(null)

  /** Relê tutores e pets do banco depois de qualquer escrita. */
  const recarregar = async () => {
    await sincronizar('clientes', 'pets')
    setClientes([...db.clientes])
    setPets([...db.pets])
  }

  const filtra = (texto: string | null | undefined) => (texto ?? '').toLowerCase().includes(busca.toLowerCase())

  const clientesFiltrados = clientes.filter(c => filtra(c.nome) || filtra(c.email) || filtra(c.telefone))
  const petsFiltrados = pets.filter(p => filtra(p.nome) || filtra(p.raca) || filtra(clienteNomeSafe(p.clienteId)))

  function clienteNomeSafe(id: number) {
    return clientes.find(c => c.id === id)?.nome ?? ''
  }

  const petsDoCliente = (cid: number) => pets.filter(p => p.clienteId === cid)

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Clientes & Pets</h1>
          <div className="sub">Cadastro de tutores e animais</div>
        </div>
        <button className="btn btn-primary" onClick={() => setNovoOpen(true)}>Novo cliente + pet</button>
      </div>

      <div className="tabs">
        <button className={`tab ${tab === 'tutores' ? 'active' : ''}`} onClick={() => setTab('tutores')}>Tutores ({clientes.length})</button>
        <button className={`tab ${tab === 'pets' ? 'active' : ''}`} onClick={() => setTab('pets')}>Pets ({pets.length})</button>
      </div>

      <div className="filter-bar">
        <div className="search-box">
          <span className="s-ico"><Icon name="search" size={15} /></span>
          <input placeholder={tab === 'tutores' ? 'Buscar por nome, e-mail ou telefone...' : 'Buscar por pet, raça ou tutor...'} value={busca} onChange={e => setBusca(e.target.value)} />
        </div>
      </div>

      {tab === 'tutores' && (
        <div className="card">
          <div className="table-wrap">
            {clientesFiltrados.length === 0 ? <EmptyState icon="search" title="Nenhum cliente encontrado" /> : (
              <table className="tbl">
                <thead><tr><th>Cliente</th><th>Contato</th><th>Pets</th><th>Fidelidade</th><th>Status</th><th className="right">Ações</th></tr></thead>
                <tbody>
                  {clientesFiltrados.map(c => (
                    <tr key={c.id} className={c.ativo ? '' : 'row-inactive'}>
                      <td>
                        <div className="bold">{c.nome}</div>
                        <div className="tiny muted">{c.email}</div>
                      </td>
                      <td>{c.telefone}<div className="tiny muted">{c.endereco?.split('—')[1] ?? (c.endereco || '—')}</div></td>
                      <td>{petsDoCliente(c.id).map(p => p.nome).join(', ') || '—'}</td>
                      <td><span className="badge badge-teal">{c.pontosFidelidade} pts</span></td>
                      <td><span className={`badge ${c.ativo ? 'badge-green' : 'badge-gray'}`}>{c.ativo ? 'Ativo' : 'Inativo'}</span></td>
                      <td>
                        <div className="actions">
                          <button className="btn btn-ghost btn-sm" onClick={() => setDetalhe(c)}>Ver</button>
                          <button className="btn btn-outline btn-sm" onClick={() => setEditCli(c)}>Editar</button>
                          <button className="btn btn-outline btn-sm" onClick={() => setInativar({ tipo: 'cli', item: c, reativar: !c.ativo })}>{c.ativo ? 'Inativar' : 'Reativar'}</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {tab === 'pets' && (
        <div className="card">
          <div className="table-wrap">
            {petsFiltrados.length === 0 ? <EmptyState icon="search" title="Nenhum pet encontrado" /> : (
              <table className="tbl">
                <thead><tr><th>Pet</th><th>Espécie / Raça</th><th>Porte / Idade</th><th>Tutor</th><th>Saúde</th><th>Status</th><th className="right">Ações</th></tr></thead>
                <tbody>
                  {petsFiltrados.map(p => (
                    <tr key={p.id} className={p.ativo ? '' : 'row-inactive'}>
                      <td className="bold">{p.nome}</td>
                      <td>{p.especie}<div className="tiny muted">{p.raca}</div></td>
                      <td>{p.porte}<div className="tiny muted">{p.idade} ano(s)</div></td>
                      <td>{clienteNomeSafe(p.clienteId)}</td>
                      <td style={{ maxWidth: 220 }}><span className="tiny muted">{p.observacoesSaude || '—'}</span></td>
                      <td>{p.ativo ? 'Ativo' : 'Inativo'}</td>
                      <td>
                        <div className="actions">
                          <button className="btn btn-outline btn-sm" onClick={() => setEditPet(p)}>Editar</button>
                          <button className="btn btn-outline btn-sm" onClick={() => setInativar({ tipo: 'pet', item: p, reativar: !p.ativo })}>{p.ativo ? 'Inativar' : 'Reativar'}</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Novo cliente + pet */}
      {novoOpen && <NovoClienteModal onClose={() => setNovoOpen(false)} onCriar={async (dados) => {
        try {
          // Tutor e primeiro pet numa única transação do banco (RF01/RF02).
          await api.clientes.criar({ ...dados.cliente, pet: dados.pet })
          await recarregar()
          setNovoOpen(false)
          toast(`Cliente ${dados.cliente.nome} e pet ${dados.pet.nome} cadastrados no banco!`, 'ok')
        } catch (err) {
          toast(err instanceof ApiError ? err.mensagem : 'Não foi possível cadastrar.', 'err')
          throw err
        }
      }} />}

      {/* Editar cliente */}
      {editCli && (
        <Modal title={`Editar — ${editCli.nome}`} onClose={() => setEditCli(null)}
          footer={
            <>
              <button className="btn btn-outline" onClick={() => setEditCli(null)}>Cancelar</button>
              <button className="btn btn-primary" onClick={async () => {
                try {
                  await api.clientes.atualizar(editCli.id, {
                    nome: editCli.nome, email: editCli.email,
                    telefone: editCli.telefone || undefined, endereco: editCli.endereco ?? '',
                  })
                  await recarregar()
                  setEditCli(null)
                  toast('Dados do cliente atualizados.', 'ok')
                } catch (err) {
                  toast(err instanceof ApiError ? err.mensagem : 'Não foi possível salvar.', 'err')
                }
              }}>Salvar</button>
            </>
          }>
          <div className="form-grid">
            <Field label="Nome" required><input value={editCli.nome} onChange={e => setEditCli({ ...editCli, nome: e.target.value })} /></Field>
            <Field label="E-mail" required><input value={editCli.email} onChange={e => setEditCli({ ...editCli, email: e.target.value })} /></Field>
            <Field label="Telefone"><input value={editCli.telefone ?? ''} onChange={e => setEditCli({ ...editCli, telefone: e.target.value })} /></Field>
            <Field label="Pontos de fidelidade"><input type="number" value={editCli.pontosFidelidade} onChange={e => setEditCli({ ...editCli, pontosFidelidade: Number(e.target.value) })} /></Field>
            <Field label="Endereço" full><input value={editCli.endereco ?? ''} onChange={e => setEditCli({ ...editCli, endereco: e.target.value })} /></Field>
          </div>
        </Modal>
      )}

      {/* Editar pet */}
      {editPet && (
        <Modal title={`Editar pet — ${editPet.nome}`} onClose={() => setEditPet(null)}
          footer={
            <>
              <button className="btn btn-outline" onClick={() => setEditPet(null)}>Cancelar</button>
              <button className="btn btn-primary" onClick={async () => {
                try {
                  await api.pets.atualizar(editPet.id, {
                    nome: editPet.nome, especie: editPet.especie, raca: editPet.raca,
                    porte: editPet.porte, idade: editPet.idade,
                    observacoesSaude: editPet.observacoesSaude,
                  })
                  await recarregar()
                  setEditPet(null)
                  toast('Dados do pet atualizados.', 'ok')
                } catch (err) {
                  toast(err instanceof ApiError ? err.mensagem : 'Não foi possível salvar.', 'err')
                }
              }}>Salvar</button>
            </>
          }>
          <div className="form-grid">
            <Field label="Nome" required><input value={editPet.nome} onChange={e => setEditPet({ ...editPet, nome: e.target.value })} /></Field>
            <Field label="Espécie">
              <select value={editPet.especie} onChange={e => setEditPet({ ...editPet, especie: e.target.value })}>
                {['Cachorro', 'Gato', 'Ave', 'Coelho', 'Roedor', 'Réptil', 'Outra'].map(x => <option key={x}>{x}</option>)}
              </select>
            </Field>
            <Field label="Raça"><input value={editPet.raca} onChange={e => setEditPet({ ...editPet, raca: e.target.value })} /></Field>
            <Field label="Porte">
              <select value={editPet.porte} onChange={e => setEditPet({ ...editPet, porte: e.target.value })}>
                {['Pequeno', 'Médio', 'Grande'].map(x => <option key={x}>{x}</option>)}
              </select>
            </Field>
            <Field label="Idade (anos)"><input type="number" value={editPet.idade} onChange={e => setEditPet({ ...editPet, idade: Number(e.target.value) })} /></Field>
            <Field label="Observações de saúde" full><textarea value={editPet.observacoesSaude} onChange={e => setEditPet({ ...editPet, observacoesSaude: e.target.value })} /></Field>
          </div>
        </Modal>
      )}

      {/* Detalhe cliente */}
      {detalhe && (
        <Modal title={`Ficha do cliente — ${detalhe.nome}`} onClose={() => setDetalhe(null)} size="wide"
          footer={<button className="btn btn-primary" onClick={() => setDetalhe(null)}>Fechar</button>}>
          <div className="grid-2">
            <div>
              <h3 className="mb-12" style={{ fontSize: 14 }}>Dados cadastrais</h3>
              <div className="kv"><span className="k">Nome</span><span className="v">{detalhe.nome}</span></div>
              <div className="kv"><span className="k">E-mail</span><span className="v">{detalhe.email}</span></div>
              <div className="kv"><span className="k">Telefone</span><span className="v">{detalhe.telefone}</span></div>
              <div className="kv"><span className="k">Endereço</span><span className="v">{detalhe.endereco}</span></div>
              <div className="kv"><span className="k">Fidelidade</span><span className="v">{detalhe.pontosFidelidade} pts</span></div>
              <div className="kv"><span className="k">Status</span><span className="v">{detalhe.ativo ? 'Ativo' : 'Inativo'}</span></div>
            </div>
            <div>
              <h3 className="mb-12" style={{ fontSize: 14 }}>Pets vinculados</h3>
              {petsDoCliente(detalhe.id).map(p => (
                <div key={p.id} className="card card-pad mb-12" style={{ padding: 14 }}>
                  <div className="flex-between">
                    <b>{p.nome}</b><span className="badge badge-teal">{p.especie}</span>
                  </div>
                  <div className="tiny muted mt-8">{p.raca} · {p.porte} · {p.idade} ano(s)</div>
                  <div className="tiny muted">Saúde: {p.observacoesSaude || '—'}</div>
                </div>
              ))}
              {petsDoCliente(detalhe.id).length === 0 && <div className="small muted">Nenhum pet vinculado.</div>}
            </div>
          </div>
        </Modal>
      )}

      {/* Inativação (exclusão lógica) */}
      {inativar && (
        <ConfirmDialog danger={!inativar.reativar} title={inativar.reativar ? 'Reativar cadastro?' : 'Inativar cadastro?'}
          message={inativar.reativar
            ? `Reativar ${inativar.item.nome}?${inativar.tipo === 'cli' ? ' Os pets do tutor devem ser reativados individualmente, na aba Pets.' : ''}`
            : `Inativar ${inativar.item.nome}? O histórico será preservado.${inativar.tipo === 'cli' ? ' O acesso do cliente será bloqueado e seus pets também serão inativados.' : ''}`}
          confirmLabel={alterandoStatus ? 'Salvando…' : inativar.reativar ? 'Reativar' : 'Inativar'}
          onCancel={() => { if (!operacaoStatus.current) setInativar(null) }}
          onConfirm={async () => {
            if (operacaoStatus.current) return
            operacaoStatus.current = true; setAlterandoStatus(true)
            try {
              const recurso = inativar.tipo === 'cli' ? api.clientes : api.pets
              if (inativar.reativar) await recurso.reativar(inativar.item.id)
              else await recurso.inativar(inativar.item.id)
              await recarregar()
              setInativar(null)
              toast(inativar.reativar ? 'Cadastro reativado.' : 'Cadastro inativado. Histórico preservado.', 'ok')
            } catch (err) {
              toast(err instanceof ApiError ? err.mensagem : 'Não foi possível alterar o status.', 'err')
            } finally { operacaoStatus.current = false; setAlterandoStatus(false) }
          }} />
      )}
    </div>
  )
}

function NovoClienteModal({ onClose, onCriar }: {
  onClose: () => void
  onCriar: (dados: {
    cliente: { nome: string; email: string; telefone: string; endereco?: string; senha: string }
    pet: { nome: string; especie: string; raca: string; porte: string; idade: number; observacoesSaude?: string }
  }) => Promise<void>
}) {
  const [enviando, setEnviando] = useState(false)
  const envioPendente = React.useRef(false)
  const [senha, setSenha] = useState('')
  const [confirmacaoSenha, setConfirmacaoSenha] = useState('')
  const senhaValida = senha.length >= 8 && senha.length <= 72 && /[A-Za-zÀ-ÿ]/.test(senha) && /\d/.test(senha)
  const validarSenha = () => {
    if (!senhaValida) return 'A senha deve ter de 8 a 72 caracteres, com ao menos uma letra e um número.'
    if (senha !== confirmacaoSenha) return 'A confirmação da senha não confere.'
    return ''
  }
  const [etapa, setEtapa] = useState(1)
  const [nome, setNome] = useState(''); const [email, setEmail] = useState(''); const [telefone, setTelefone] = useState(''); const [endereco, setEndereco] = useState('')
  const [petNome, setPetNome] = useState(''); const [especie, setEspecie] = useState('Cachorro'); const [raca, setRaca] = useState(''); const [porte, setPorte] = useState('Pequeno'); const [idade, setIdade] = useState('1'); const [obs, setObs] = useState('')
  const [erro, setErro] = useState('')

  return (
    <Modal title="Novo cliente + pet" onClose={() => { if (!envioPendente.current) onClose() }} size="wide"
      footer={
        etapa === 1
          ? <>
            <button className="btn btn-outline" onClick={onClose}>Cancelar</button>
            <button className="btn btn-primary" onClick={() => {
              if (!nome || !email.includes('@') || !telefone) { setErro('Preencha nome, e-mail e telefone.'); return }
              const erroSenha = validarSenha()
              if (erroSenha) { setErro(erroSenha); return }
              setErro(''); setEtapa(2)
            }}>Continuar para o pet</button>
          </>
          : <>
            <button className="btn btn-outline" disabled={enviando} onClick={() => setEtapa(1)}>Voltar</button>
            <button className="btn btn-primary" disabled={enviando} onClick={async () => {
              if (envioPendente.current) return
              if (!petNome.trim()) { setErro('Informe o nome do pet.'); return }
              const erroSenha = validarSenha()
              if (erroSenha) { setErro(erroSenha); setEtapa(1); return }
              setErro('')
              envioPendente.current = true
              setEnviando(true)
              try {
                await onCriar({
                  cliente: { nome, email, telefone, senha, ...(endereco ? { endereco } : {}) },
                  pet: {
                    nome: petNome, especie, raca: raca || 'SRD', porte,
                    idade: Number(idade) || 0, ...(obs ? { observacoesSaude: obs } : {}),
                  },
                })
              } catch (err) {
                setErro(err instanceof ApiError ? err.mensagem : 'Não foi possível cadastrar. Verifique a conexão e tente novamente.')
              } finally {
                envioPendente.current = false
                setEnviando(false)
              }
            }}>Cadastrar cliente e pet</button>
          </>
      }>
      {erro && <div role="alert" className="alert danger">{erro}</div>}
      {etapa === 1 ? (
        <>
          <h3 className="mb-12" style={{ fontSize: 14 }}>Dados do tutor</h3>
          <div className="form-grid">
            <Field label="Nome completo" required><input value={nome} onChange={e => setNome(e.target.value)} /></Field>
            <Field label="E-mail" required><input value={email} onChange={e => setEmail(e.target.value)} /></Field>
            <Field label="Telefone" required><input value={telefone} onChange={e => setTelefone(e.target.value)} /></Field>
            <Field label="Endereço"><input value={endereco} onChange={e => setEndereco(e.target.value)} /></Field>
            <Field label="Senha de acesso" required>
              <input aria-label="Senha de acesso do cliente" type="password" autoComplete="new-password" maxLength={72} value={senha} onChange={e => setSenha(e.target.value)} />
            </Field>
            <Field label="Confirmar senha" required>
              <input aria-label="Confirmar senha do cliente" type="password" autoComplete="new-password" maxLength={72} value={confirmacaoSenha} onChange={e => setConfirmacaoSenha(e.target.value)} />
            </Field>
          </div>
          <div className="alert info mt-12">O cliente poderá entrar com este e-mail e a senha definida aqui. Use de 8 a 72 caracteres, com ao menos uma letra e um número.</div>
        </>
      ) : (
        <>
          <h3 className="mb-12" style={{ fontSize: 14 }}>Primeiro pet de {nome}</h3>
          <div className="form-grid">
            <Field label="Nome do pet" required><input value={petNome} onChange={e => setPetNome(e.target.value)} /></Field>
            <Field label="Espécie">
              <select value={especie} onChange={e => setEspecie(e.target.value)}>
                {['Cachorro', 'Gato', 'Ave', 'Coelho', 'Roedor', 'Réptil', 'Outra'].map(x => <option key={x}>{x}</option>)}
              </select>
            </Field>
            <Field label="Raça"><input value={raca} onChange={e => setRaca(e.target.value)} /></Field>
            <Field label="Porte">
              <select value={porte} onChange={e => setPorte(e.target.value)}>
                {['Pequeno', 'Médio', 'Grande'].map(x => <option key={x}>{x}</option>)}
              </select>
            </Field>
            <Field label="Idade (anos)"><input type="number" value={idade} onChange={e => setIdade(e.target.value)} /></Field>
            <Field label="Observações de saúde" full><textarea value={obs} onChange={e => setObs(e.target.value)} /></Field>
          </div>
        </>
      )}
    </Modal>
  )
}
