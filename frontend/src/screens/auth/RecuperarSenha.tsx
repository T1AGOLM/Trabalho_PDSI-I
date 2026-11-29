import React, { useState } from 'react'
import { useNav } from '../../shell'
import { useToast } from '../../ui'
import { api, ApiError } from '../../api'
import { Icon } from '../../icons'

/**
 * Recuperação de senha (UC02 / RF24).
 *
 * A resposta é sempre a mesma, exista ou não o e-mail: isso impede a
 * enumeração de contas. Quando o e-mail existe, a API grava um token de uso
 * único (validade de 60 minutos) e enfileira a mensagem para o provedor de
 * e-mail configurado no servidor.
 */
export default function RecuperarSenha() {
  const nav = useNav()
  const toast = useToast()
  const [email, setEmail] = useState('')
  const [enviado, setEnviado] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState('')

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!email.includes('@')) {
      toast('Informe um e-mail válido.', 'err')
      return
    }
    setErro('')
    setEnviando(true)
    try {
      await api.auth.recuperarSenha(email)
      setEnviado(true)
    } catch (err) {
      setErro(err instanceof ApiError ? err.mensagem : 'Não foi possível solicitar a recuperação. Tente novamente.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <div className="auth-split">
      <div className="auth-left" style={{ display: 'none' }} />
      <div className="auth-right" style={{ flex: 1 }}>
        <div className="auth-card">
          <div className="card card-pad">
            {!enviado ? (
              <>
                <div className="mb-16" style={{ color: 'var(--primary)' }}><Icon name="key" size={32} /></div>
                <h2>Recuperar senha</h2>
                <div className="sub">Informe seu e-mail cadastrado para solicitar a redefinição.</div>
                {erro && <div className="alert danger" role="alert">{erro}</div>}
                <form onSubmit={submit}>
                  <div className="field mb-16">
                    <label>E-mail <span className="req">*</span></label>
                    <input
                      type="email"
                      autoComplete="email"
                      placeholder="voce@email.com"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <button className="btn btn-primary btn-lg btn-block" type="submit" disabled={enviando}>
                    {enviando ? 'Solicitando…' : 'Solicitar redefinição'}
                  </button>
                </form>
              </>
            ) : (
              <>
                <div className="mb-16" style={{ color: 'var(--primary)' }}><Icon name="mail" size={34} /></div>
                <h2>Verifique seu e-mail</h2>
                <div className="sub">
                  Se o e-mail informado estiver cadastrado, enviaremos um link de redefinição válido por
                  60 minutos. Confira também a caixa de spam.
                </div>
                <div className="alert info">
                  Por segurança, não informamos se um e-mail está ou não cadastrado.
                </div>
              </>
            )}
            <div className="mt-16 center small">
              <a href="#/login" onClick={() => nav('login')}>Voltar para o login</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
