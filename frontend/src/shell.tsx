import React, { createContext, useContext, useEffect, useRef, useState } from 'react'
import { db, sincronizar } from './data'
import { api } from './api'
import { initials, perfilLabel } from './utils'
import { Icon } from './icons'
import { Modal, Field, useToast } from './ui'

export type Perfil = 'GESTOR' | 'COLABORADOR' | 'CLIENTE'
export type Route = { name: string; params: Record<string, any> }
export type Nav = (name: string, params?: Record<string, any>) => void

/**
 * Sessão da aplicação — vem de GET /auth/eu, nunca do navegador.
 * O `id` é o que as telas do tutor usam para filtrar o que é dele (RN10).
 */
export interface Session {
  id: number
  perfil: Perfil
  nome: string
  email: string
}

export const SessionCtx = React.createContext<Session | null>(null)
export const useSession = () => useContext(SessionCtx)

/** Encerra a sessão no servidor e volta ao login. */
export const SairCtx = React.createContext<() => Promise<void>>(async () => {})
export const useSair = () => useContext(SairCtx)

/** Id do usuário logado, já garantido não-nulo pelas telas internas. */
export const useMeuId = () => useSession()?.id ?? 0

export const NavCtx = React.createContext<Nav>(() => {})
export const useNav = () => useContext(NavCtx)

export function makeRoute(name: string, params: Record<string, any> = {}): Route {
  return { name, params }
}

export function routeKey(r: Route) {
  return r.name + (r.params && Object.keys(r.params).length ? ':' + JSON.stringify(r.params) : '')
}

// ===== Sino de notificações =====
//
// As notificações são do banco (RF13/RF19): o sino lê o que já foi gerado e
// "marcar como lida" é uma escrita real — o contador cai para todos os
// aparelhos do mesmo usuário, não só para esta aba.
export function NotifBell() {
  const [open, setOpen] = useState(false)
  const [items, setItems] = useState([...db.notificacoes])
  const ref = useRef<HTMLDivElement>(null)
  const unread = items.filter(i => !i.lida).length

  // Reflete a carga feita pelo App (e qualquer sincronização posterior).
  useEffect(() => { setItems([...db.notificacoes]) }, [db.notificacoes])

  useEffect(() => {
    const h = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', h)
    return () => document.removeEventListener('mousedown', h)
  }, [])

  const marcarTodas = async () => {
    setItems(prev => prev.map(i => ({ ...i, lida: true }))) // otimista
    try {
      await api.notificacoes.marcarTodasLidas()
    } finally {
      await sincronizar('notificacoes')
      setItems([...db.notificacoes])
    }
  }

  const canalIcon = (c: string) => (c === 'push' ? 'phone' : 'mail')

  return (
    <div style={{ position: 'relative' }} ref={ref}>
      <button className="icon-btn" onClick={() => setOpen(o => !o)} aria-label="Notificações">
        <Icon name="bell" size={19} />
        {unread > 0 && <span className="dot">{unread}</span>}
      </button>
      {open && (
        <div className="notif-panel">
          <div className="notif-head">
            <span>Notificações</span>
            <button className="btn btn-ghost btn-sm" onClick={marcarTodas} disabled={unread === 0}>
              Marcar todas como lidas
            </button>
          </div>
          <div style={{ maxHeight: 380, overflowY: 'auto' }}>
            {items.length === 0 && <div className="notif-item muted small">Nenhuma notificação por aqui.</div>}
            {items.map(n => (
              <div key={n.id} className={`notif-item ${n.lida ? '' : 'unread'}`}>
                <div className="n-ico"><Icon name={canalIcon(n.canal)} size={16} /></div>
                <div>
                  <div className="n-msg">{n.mensagem}</div>
                  <div className="n-time">{n.canal === 'push' ? 'Push' : 'E-mail'} · {n.destinatario}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ===== Topbar =====
export function Topbar({ title, subtitle }: { title: string; subtitle?: string }) {
  const session = useSession()
  const nav = useNav()
  const sair = useSair()
  const [menuOpen, setMenuOpen] = useState(false)
  const [senhaOpen, setSenhaOpen] = useState(false)
  return (
    <div className="topbar">
      <div className="topbar-left">
        <div>
          <div className="topbar-title">{title}</div>
          {subtitle && <div className="topbar-sub">{subtitle}</div>}
        </div>
      </div>
      <div className="topbar-right">
        <NotifBell />
        <div style={{ position: 'relative' }}>
          <div className="user-chip" onClick={() => setMenuOpen(o => !o)}>
            <div className="avatar">{initials(session?.nome ?? 'U')}</div>
            <div>
              <div className="name">{session?.nome}</div>
              <div className="role">{perfilLabel[session?.perfil ?? ''] ?? ''}</div>
            </div>
            <span style={{ fontSize: 10, color: 'var(--text-3)' }}>▾</span>
          </div>
          {menuOpen && (
            <div className="notif-panel" style={{ width: 230, top: 46 }}>
              <div style={{ padding: '6px 0' }}>
                {session?.perfil === 'GESTOR' && (
                  <button className="nav-item" style={{ color: 'var(--text)' }} onClick={() => { setMenuOpen(false); nav('configuracoes') }}>
                    <Icon name="settings" size={17} /> Configurações
                  </button>
                )}
                <button className="nav-item" style={{ color: 'var(--text)' }} onClick={() => { setMenuOpen(false); setSenhaOpen(true) }}>
                  <Icon name="key" size={17} /> Alterar senha
                </button>
                <button className="nav-item" style={{ color: 'var(--text)' }} onClick={() => { setMenuOpen(false); void sair() }}>
                  <Icon name="logout" size={17} /> Sair da conta
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {senhaOpen && <AlterarSenhaModal onClose={() => setSenhaOpen(false)} />}
    </div>
  )
}

/** Troca de senha do usuário logado (RF18/RNF02); revoga todas as sessões. */
function AlterarSenhaModal({ onClose }: { onClose: () => void }) {
  const toast = useToast()
  const sair = useSair()
  const [atual, setAtual] = useState('')
  const [nova, setNova] = useState('')
  const [conf, setConf] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  const salvar = async () => {
    if (!atual) return setErro('Informe a senha atual.')
    if (nova.length < 8 || nova.length > 72 || !/[A-Za-zÀ-ÿ]/.test(nova) || !/\d/.test(nova)) {
      return setErro('A nova senha deve ter de 8 a 72 caracteres, com letra e número.')
    }
    if (nova !== conf) return setErro('A confirmação da nova senha não confere.')
    setErro('')
    setEnviando(true)
    try {
      await api.auth.trocarSenha(atual, nova)
      toast('Senha alterada. Entre novamente com a nova senha.', 'ok')
      onClose()
      await sair()
    } catch (err) {
      setErro(err instanceof Error ? err.message : 'Não foi possível alterar a senha.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <Modal title="Alterar senha" onClose={() => { if (!enviando) onClose() }} size="narrow"
      footer={
        <>
          <button className="btn btn-outline" disabled={enviando} onClick={onClose}>Cancelar</button>
          <button className="btn btn-primary" disabled={enviando} onClick={salvar}>{enviando ? 'Salvando…' : 'Alterar senha'}</button>
        </>
      }>
      {erro && <div className="alert danger" role="alert">{erro}</div>}
      <Field label="Senha atual" required full>
        <input type="password" autoComplete="current-password" value={atual} onChange={e => setAtual(e.target.value)} />
      </Field>
      <Field label="Nova senha" required full>
        <input type="password" autoComplete="new-password" maxLength={72} value={nova} onChange={e => setNova(e.target.value)} />
      </Field>
      <Field label="Confirmar nova senha" required full>
        <input type="password" autoComplete="new-password" maxLength={72} value={conf} onChange={e => setConf(e.target.value)} />
      </Field>
      <div className="alert info mt-12" style={{ marginBottom: 0 }}>Todas as sessões serão encerradas após a troca.</div>
    </Modal>
  )
}

// ===== Sidebar =====
export interface NavItem {
  key: string
  icon: string
  label: string
  badge?: number
}

export const GESTOR_NAV: NavItem[] = [
  { key: 'dashboard', icon: 'chart', label: 'Dashboard' },
  { key: 'agenda', icon: 'calendar', label: 'Agenda', badge: 4 },
  { key: 'clientes', icon: 'users', label: 'Clientes' },
  { key: 'colaboradores', icon: 'user', label: 'Colaboradores' },
  { key: 'estoque', icon: 'box', label: 'Estoque', badge: 3 },
  { key: 'fornecedores', icon: 'truck', label: 'Fornecedores' },
  { key: 'pdv', icon: 'receipt', label: 'PDV — Vendas' },
  { key: 'vendas', icon: 'card', label: 'Histórico de Vendas' },
  { key: 'relatorios', icon: 'file', label: 'Relatórios' },
  { key: 'pacotes', icon: 'ticket', label: 'Pacotes' },
  { key: 'avaliacoes', icon: 'star', label: 'Avaliações' },
  { key: 'configuracoes', icon: 'settings', label: 'Configurações' },
]

export const COLAB_NAV: NavItem[] = [
  { key: 'colab-agenda', icon: 'calendar', label: 'Minha Agenda' },
  { key: 'colab-atendimentos', icon: 'paw', label: 'Atendimentos' },
  { key: 'colab-historico', icon: 'clipboard', label: 'Histórico do Pet' },
  { key: 'colab-clientes', icon: 'users', label: 'Clientes & Pets' },
  { key: 'colab-estoque', icon: 'box', label: 'Estoque' },
  { key: 'colab-bloqueios', icon: 'ban', label: 'Bloqueios de Agenda' },
]

export const CLIENTE_NAV: NavItem[] = [
  { key: 'cli-inicio', icon: 'home', label: 'Início' },
  { key: 'cli-agendar', icon: 'plus', label: 'Agendar Serviço' },
  { key: 'cli-agendamentos', icon: 'calendar', label: 'Meus Agendamentos' },
  { key: 'cli-pets', icon: 'paw', label: 'Meus Pets' },
  { key: 'cli-historico', icon: 'stethoscope', label: 'Histórico de Saúde' },
  { key: 'cli-fidelidade', icon: 'star', label: 'Fidelidade' },
  { key: 'cli-perfil', icon: 'user', label: 'Meu Perfil' },
]

/**
 * Contadores do menu, vindos do banco: quantos atendimentos há hoje e
 * quantos produtos estão no mínimo (RN05). Um número ao lado do item mostra
 * onde há trabalho — e desaparece quando não há.
 */
function contarPendencias() {
  const hoje = new Date().toISOString().slice(0, 10)
  return {
    agenda: db.agendamentos.filter(a => a.status === 'confirmado' && a.dataHora.startsWith(hoje)).length,
    estoque: db.produtos.filter(p => p.quantidadeEstoque <= p.estoqueMinimo).length,
    avaliacoes: db.avaliacoes.length,
  }
}

export function Sidebar({ items }: { items: NavItem[] }) {
  const route = useRoute()
  const nav = useNav()
  const pendencias = contarPendencias()
  return (
    <aside className="sidebar">
      <div className="sidebar-brand" onClick={() => nav(items[0].key)}>
        <div className="logo"><Icon name="paw" size={21} /></div>
        <div>
          <div className="t1">PetPlus</div>
          <div className="t2">Gestão para Petshop</div>
        </div>
      </div>
      {items.map(it => {
        const badge = (pendencias as Record<string, number>)[it.key] ?? 0
        return (
          <button key={it.key} className={`nav-item ${route.name === it.key ? 'active' : ''}`} onClick={() => nav(it.key)}>
            <span className="ico"><Icon name={it.icon} size={17} /></span>
            <span>{it.label}</span>
            {badge > 0 && <span className="badge-count">{badge}</span>}
          </button>
        )
      })}
      <div className="sidebar-foot">
        <span className="proto-tag">API + POSTGRESQL</span>
        <div>Dados reais · sessão por cookie httpOnly</div>
      </div>
    </aside>
  )
}

// Mobile bottom nav
import { useRoute } from './router'
export function MobileNav({ items }: { items: NavItem[] }) {
  const route = useRoute()
  const nav = useNav()
  return (
    <nav className="mobile-nav">
      {items.slice(0, 5).map(it => (
        <button key={it.key} className={route.name === it.key ? 'active' : ''} onClick={() => nav(it.key)}>
          <span className="mi"><Icon name={it.icon} size={18} /></span>
          {it.label.split(' ')[0]}
        </button>
      ))}
    </nav>
  )
}
