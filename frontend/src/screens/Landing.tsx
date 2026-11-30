import React from 'react'
import { useNav } from '../shell'
import { Icon } from '../icons'

export default function Landing() {
  const nav = useNav()

  return (
    <div style={{ background: 'var(--bg)' }}>
      <nav className="landing-nav">
        <div className="flex" style={{ gap: 10 }}>
          <div className="avatar" style={{ background: 'var(--primary)', borderRadius: 11 }}>
            <Icon name="paw" size={20} />
          </div>
          <div>
            <div className="bold" style={{ fontSize: 17 }}>PetPlus</div>
            <div className="tiny" style={{ color: 'var(--text-3)' }}>Sistema de Gestão para Petshop</div>
          </div>
        </div>
        <div className="flex">
          <button className="btn btn-ghost" onClick={() => nav('login')}>Entrar</button>
          <button className="btn btn-primary" onClick={() => nav('cadastro')}>Criar conta</button>
        </div>
      </nav>

      <header className="landing-hero">
        <div className="paws-bg"><Icon name="paw" size={420} /></div>
        <div className="landing-hero-inner">
          <div style={{ flex: 1.1 }}>
            <div className="mb-16" style={{ display: 'inline-block', background: 'rgba(127,214,203,.14)', border: '1px solid rgba(127,214,203,.4)', color: '#7fd6cb', padding: '5px 14px', borderRadius: 20, fontSize: 12, fontWeight: 700, letterSpacing: '.05em' }}>
              GESTÃO COMPLETA PARA PETSHOPS
            </div>
            <h1>Gerencie seu petshop <span className="hl">sem planilhas</span>, no lugar certo.</h1>
            <p className="lead">
              Clientes, pets, agenda de banho e tosa, veterinária, estoque, PDV e notificações automáticas
              em um só sistema — pensado para petshops de pequeno e médio porte.
            </p>
            <div className="hero-cta">
              <button className="btn btn-lg" style={{ background: '#7fd6cb', color: '#0d3a35' }} onClick={() => nav('login')}>
                Entrar no sistema
              </button>
              <button className="btn btn-lg btn-outline" style={{ background: 'transparent', color: '#fff', borderColor: 'rgba(255,255,255,.35)' }} onClick={() => nav('cadastro')}>
                Criar conta de cliente
              </button>
            </div>
            <div className="hero-stats">
              <div className="hero-stat"><div className="v">R$ 68 bi</div><div className="l">mercado pet BR (2023)</div></div>
              <div className="hero-stat"><div className="v">45%</div><div className="l">dos petshops ainda usam caderno</div></div>
              <div className="hero-stat"><div className="v">3 passos</div><div className="l">para agendar um serviço</div></div>
            </div>
          </div>

          <div style={{ flex: 0.9 }}>
            <div className="card card-pad" style={{ borderRadius: 18, boxShadow: 'var(--shadow-lg)' }}>
              <div className="flex-between mb-16">
                <b>O que você resolve no PetPlus</b>
                <span className="badge badge-teal">visão do dia</span>
              </div>
              {[
                { i: 'bath', t: 'Agenda de banho e tosa', s: 'Conflito de horário validado pelo sistema', b: 'Agenda', c: 'badge-green' },
                { i: 'stethoscope', t: 'Atendimentos e histórico', s: 'Saúde do pet em uma linha do tempo', b: 'Histórico', c: 'badge-green' },
                { i: 'receipt', t: 'Vendas no PDV', s: 'Dinheiro, cartão e PIX, inclusive combinados', b: 'PDV', c: 'badge-blue' },
                { i: 'box', t: 'Estoque sob controle', s: 'Alerta de mínimo e de validade', b: 'Estoque', c: 'badge-amber' },
              ].map((r, i) => (
                <div key={i} className="flex-between" style={{ padding: '10px 0', borderBottom: '1px dashed var(--border)' }}>
                  <div className="flex" style={{ gap: 10 }}>
                    <div className={`stat-icon ${i === 3 ? 'bg-orange' : 'bg-teal'}`} style={{ width: 38, height: 38 }}>
                      <Icon name={r.i} size={18} />
                    </div>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 13 }}>{r.t}</div>
                      <div className="tiny" style={{ color: 'var(--text-3)' }}>{r.s}</div>
                    </div>
                  </div>
                  <span className={`badge ${r.c}`}>{r.b}</span>
                </div>
              ))}
              <button className="btn btn-outline btn-block mt-16" onClick={() => nav('login')}>Acessar o sistema</button>
            </div>
          </div>
        </div>
      </header>

      <section className="landing-section">
        <h2>Tudo o que o seu petshop precisa</h2>
        <p className="sec-sub">Módulos integrados que eliminam retrabalho, evitam conflito de horários e dão visão gerencial do negócio.</p>
        <div className="landing-cards">
          {[
            { i: 'calendar', t: 'Agenda inteligente', d: 'Agendamentos com validação automática de conflito de horário por profissional.' },
            { i: 'box', t: 'Estoque integrado', d: 'Baixa automática por venda ou uso em serviço, alertas de mínimo e de validade.' },
            { i: 'receipt', t: 'PDV completo', d: 'Dinheiro, débito, crédito e PIX — inclusive pagamento combinado e estorno pelo gestor.' },
            { i: 'stethoscope', t: 'Histórico do pet', d: 'Linha do tempo com vacinas, atendimentos, banhos e observações veterinárias.' },
            { i: 'mail', t: 'Notificações', d: 'Lembrete por e-mail 24h antes, avisos de retorno e de vacina.' },
            { i: 'chart', t: 'Painel gerencial', d: 'Faturamento dia/semana/mês, serviços mais vendidos e ocupação da agenda.' },
          ].map((c, i) => (
            <div className="l-card" key={i}>
              <div className="ic"><Icon name={c.i} size={23} /></div>
              <h3>{c.t}</h3>
              <p>{c.d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="landing-section" style={{ paddingTop: 0 }}>
        <h2>Quem usa o PetPlus?</h2>
        <p className="sec-sub">Três perfis de acesso, permissões diferentes. Entre com a conta da sua unidade.</p>
        <div className="landing-profiles">
          <button className="p-card p-gestor" onClick={() => nav('login')}>
            <h3>Gestor</h3>
            <p>Dashboard, relatórios exportáveis, estorno de vendas, fornecedores e gestão da equipe.</p>
            <span className="p-cta">Entrar como Gestor</span>
          </button>
          <button className="p-card p-colab" onClick={() => nav('login')}>
            <h3>Colaborador</h3>
            <p>Minha agenda, atendimentos do dia, histórico de saúde dos pets e bloqueios de agenda.</p>
            <span className="p-cta">Entrar como Colaborador</span>
          </button>
          <button className="p-card p-cliente" onClick={() => nav('login')}>
            <h3>Cliente (tutor)</h3>
            <p>Agendar online, acompanhar histórico de saúde, fidelidade e avaliar os serviços.</p>
            <span className="p-cta">Entrar como Cliente</span>
          </button>
        </div>
      </section>

      <footer className="landing-foot">
        <div className="mb-8 bold">PetPlus — Sistema de Gestão para Petshop</div>
        <div>Projeto acadêmico — Projeto e Desenvolvimento de Sistema de Informação I</div>
        <div className="mt-12">Jordann · Marcos Ruan · Tiago · Vinicius — 2026</div>
        <div className="mt-12">
          <a href="#/privacidade" onClick={() => nav('privacidade')}>Política de Privacidade</a>
        </div>
      </footer>
    </div>
  )
}
