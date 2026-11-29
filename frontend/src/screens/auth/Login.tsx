import React, { useState, useRef } from 'react'
import { useNav } from '../../shell'
import { Icon } from '../../icons'

/**
 * Login (UC01 / RF18).
 *
 * A autenticação é feita no servidor: a senha vai uma única vez por HTTPS e
 * é comparada contra o hash bcrypt no PostgreSQL. O navegador recebe apenas
 * cookies `httpOnly`; nada de token em `localStorage`.
 */
export default function Login({
  onLogin,
  erroExterno = '',
}: {
  onLogin: (email: string, senha: string, lembrarMe: boolean) => void | Promise<void>
  erroExterno?: string
}) {
  const nav = useNav()
  const campoEmail = useRef<HTMLInputElement>(null)
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [lembrarMe, setLembrarMe] = useState(true)
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  // Erro vindo da API (App.tsx) tem precedência sobre o erro local.
  const mensagemErro = erroExterno || erro

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email || !senha) {
      setErro('Informe e-mail e senha para entrar.')
      return
    }
    setErro('')
    setEnviando(true)
    try {
      await onLogin(email, senha, lembrarMe)
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="auth-split">
      <div className="auth-left">
        <div className="paws"><Icon name="paw" size={220} /></div>
        <div className="auth-logo">
          <div className="logo"><Icon name="paw" size={28} /></div>
          <div>
            <div className="t1">PetPlus</div>
            <div className="t2">SISTEMA DE GESTÃO PARA PETSHOP</div>
          </div>
        </div>
        <h1>Seu petshop organizado<br />em um só lugar.</h1>
        <p className="lead">
          Agenda sem conflitos, estoque sob controle e clientes informados automaticamente.
        </p>
        {[
          { i: 'calendar', t: 'Agendamentos com validação de conflito de horário' },
          { i: 'box', t: 'Estoque com alerta de mínimo e validade' },
          { i: 'mail', t: 'Lembretes automáticos por e-mail' },
        ].map((f, i) => (
          <div className="auth-feat" key={i}>
            <div className="f-ico"><Icon name={f.i} size={18} /></div>
            <span>{f.t}</span>
          </div>
        ))}
        <div className="mt-20 tiny" style={{ color: '#7fa8a3' }}>
          Sessão protegida por cookie httpOnly e senha armazenada com hash bcrypt.
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-card">
          <div className="card card-pad">
            <h2>Entrar no sistema</h2>
            <div className="sub">Acesse com o e-mail e a senha da sua conta.</div>
            {mensagemErro && <div className="alert danger" role="alert">{mensagemErro}</div>}
            <form onSubmit={submit}>
              <div className="field mb-16">
                <label>E-mail <span className="req">*</span></label>
                <input
                  ref={campoEmail}
                  type="email"
                  autoComplete="username"
                  placeholder="voce@email.com"
                  value={email}
                  onChange={e => { setEmail(e.target.value); setErro('') }}
                />
              </div>
              <div className="field mb-16">
                <label>Senha <span className="req">*</span></label>
                <input
                  type="password"
                  autoComplete="current-password"
                  placeholder="Sua senha"
                  value={senha}
                  onChange={e => { setSenha(e.target.value); setErro('') }}
                />
              </div>
              <div className="flex-between mb-16">
                <label className="checkbox-row" style={{ cursor: 'pointer' }}>
                  <input type="checkbox" checked={lembrarMe} onChange={e => setLembrarMe(e.target.checked)} />
                  <span>Manter sessão neste dispositivo</span>
                </label>
                <a href="#/recuperar-senha" onClick={() => nav('recuperar-senha')}>Esqueci minha senha</a>
              </div>
              <button type="submit" className="btn btn-primary btn-lg btn-block" disabled={enviando}>
                {enviando ? 'Entrando…' : 'Entrar'}
              </button>
            </form>

            <div className="mt-16 center small" style={{ color: 'var(--text-2)' }}>
              É novo por aqui? <a href="#/cadastro" onClick={() => nav('cadastro')}>Criar conta de cliente</a>
            </div>
            <div className="mt-12 center tiny muted">
              <a href="#/privacidade" onClick={() => nav('privacidade')}>Política de Privacidade</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
