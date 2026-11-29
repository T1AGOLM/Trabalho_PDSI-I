import React from 'react'
import { useNav } from '../shell'
import { Icon } from '../icons'

const SECOES = [
  {
    titulo: '1. Quem é o controlador dos dados',
    texto:
      'O PetPlus é operado pelo petshop em que você mantém seu cadastro. O petshop é o controlador dos dados pessoais e de saúde dos animais, nos termos da Lei nº 13.709/2018 (LGPD). O contato do responsável pode ser obtido na unidade ou pelo e-mail de contato informado nas configurações do sistema.',
  },
  {
    titulo: '2. Quais dados são tratados',
    texto:
      'Dados de identificação e contato do tutor (nome, e-mail, telefone e endereço), dados dos pets (nome, espécie, raça, porte, idade e observações de saúde), registros de atendimentos, agendamentos, compras e movimentações de fidelidade. Senhas são armazenadas apenas como hash bcrypt com salt, nunca em texto puro.',
  },
  {
    titulo: '3. Para que os dados são usados',
    texto:
      'Prestação dos serviços contratados, gestão da agenda e do histórico de saúde do pet, emissão de comprovantes, controle de estoque, contato sobre agendamentos e avisos de retorno ou vacina. O consentimento para uso dos dados é solicitado no cadastro e registrado com data e hora.',
  },
  {
    titulo: '4. Compartilhamento',
    texto:
      'Os dados não são vendidos. O acesso é restrito aos profissionais do petshop conforme o perfil de cada usuário (gestor, colaborador ou tutor). Provedores de infraestrutura e de envio de e-mail podem tratar dados estritamente necessários à operação, sob obrigações de confidencialidade.',
  },
  {
    titulo: '5. Retenção e eliminação',
    texto:
      'Os dados são mantidos enquanto durar a relação com o petshop e pelos prazos exigidos por obrigações legais, fiscais e de defesa em processos. Encerrada a finalidade, os dados são eliminados ou anonimizados, ressalvadas as hipóteses legais de conservação.',
  },
  {
    titulo: '6. Direitos do titular',
    texto:
      'Você pode solicitar confirmação de tratamento, acesso, correção, anonimização, portabilidade, eliminação de dados desnecessários e informações sobre compartilhamento. O cadastro pode ser inativado pelo petshop, preservando o histórico exigido por lei. Solicitações podem ser feitas diretamente à unidade.',
  },
  {
    titulo: '7. Segurança',
    texto:
      'O sistema usa conexão HTTPS em produção, cookies de sessão httpOnly, senhas com hash e salt, controle de acesso por perfil, isolamento lógico por petshop (multi-tenant), registro de operações críticas para auditoria e limites de tentativas de login. Nenhum sistema é totalmente imune a incidentes; caso ocorra um incidente relevante, o petshop comunicará os titulares e a ANPD conforme a lei.',
  },
  {
    titulo: '8. Cookies',
    texto:
      'São utilizados apenas cookies essenciais de sessão (httpOnly), necessários para manter você autenticado. Não há cookies de publicidade ou de rastreamento de terceiros.',
  },
]

export default function Privacidade() {
  const nav = useNav()
  return (
    <div style={{ background: 'var(--bg)', minHeight: '100vh' }}>
      <nav className="landing-nav" style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)' }}>
        <div className="flex" style={{ gap: 10 }}>
          <div className="avatar" style={{ background: 'var(--primary)', borderRadius: 11 }}>
            <Icon name="paw" size={20} />
          </div>
          <div>
            <div className="bold" style={{ fontSize: 17 }}>PetPlus</div>
            <div className="tiny" style={{ color: 'var(--text-3)' }}>Sistema de Gestão para Petshop</div>
          </div>
        </div>
        <button className="btn btn-outline" onClick={() => nav('landing')}>Voltar ao início</button>
      </nav>

      <main style={{ maxWidth: 860, margin: '0 auto', padding: '42px 22px 70px' }}>
        <div className="page-head">
          <div>
            <h1>Política de Privacidade</h1>
            <div className="sub">Tratamento de dados pessoais e de saúde dos pets — LGPD</div>
          </div>
        </div>

        <div className="card card-pad">
          <div className="alert info">
            <Icon name="shield" size={18} />
            <span>
              Este documento informa, de forma clara, quais dados o PetPlus trata, com qual finalidade
              e como exercer seus direitos. O consentimento é solicitado no cadastro e fica registrado
              com data e hora.
            </span>
          </div>

          {SECOES.map(secao => (
            <section key={secao.titulo} style={{ marginTop: 22 }}>
              <h3 style={{ fontSize: 15, marginBottom: 6 }}>{secao.titulo}</h3>
              <p className="small" style={{ color: 'var(--text-2)', lineHeight: 1.65, fontSize: 13.5 }}>
                {secao.texto}
              </p>
            </section>
          ))}

          <div className="divider" />
          <p className="tiny muted">
            Última atualização: novembro de 2026. Em caso de dúvidas sobre seus dados, procure a unidade
            do petshop em que você está cadastrado ou o encarregado de proteção de dados indicado por ela.
          </p>
        </div>
      </main>
    </div>
  )
}
