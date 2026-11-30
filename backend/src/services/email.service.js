import { mkdir, writeFile } from 'node:fs/promises'
import path from 'node:path'
import crypto from 'node:crypto'
import nodemailer from 'nodemailer'
import { config } from '../config/env.js'
import { logger } from '../observability/logger.js'
import { query, withTransaction } from '../db/pool.js'

/**
 * E-mail e fila de envio (RF12 / RF13 / RF22 / RF24).
 *
 * Dois princípios:
 *
 *  1. **Nenhuma requisição espera um provedor de e-mail.** O fluxo HTTP só
 *     grava a linha em `notificacao` (a fila). Quem envia é o agendador.
 *     Assim o cadastro responde em milissegundos e um provedor fora do ar
 *     não derruba a venda de ninguém.
 *  2. **O transporte é um detalhe substituível.** `smtp` entrega de verdade
 *     (produção, com as credenciais do provedor transacional); `console` e
 *     `arquivo` ficam para desenvolvimento local. Nada mais muda, nem as
 *     chamadas, nem o banco.
 */

// ---------------------------------------------------------------------
// Modelos de mensagem
// ---------------------------------------------------------------------

const ASSINATURA = '\n\n—\nPetPlus · Gestão para Petshop\nEste é um aviso automático; não responda esta mensagem.'

// ---------------------------------------------------------------------
// Conteúdo sensível da fila (link de recuperação)
// ---------------------------------------------------------------------

/**
 * A fila fica no banco e não deve guardar o token de redefinição em claro.
 * O texto é cifrado com AES-256-GCM, usando uma chave derivada do segredo da
 * aplicação; só o processo que envia consegue abrir.
 */
const chaveDaFila = () => crypto.createHash('sha256').update(`fila:${config.auth.jwtSecret}`).digest()

export function cifrarConteudo(texto) {
  const iv = crypto.randomBytes(12)
  const cipher = crypto.createCipheriv('aes-256-gcm', chaveDaFila(), iv)
  const dados = Buffer.concat([cipher.update(String(texto), 'utf8'), cipher.final()])
  return `enc:v1:${iv.toString('base64url')}:${cipher.getAuthTag().toString('base64url')}:${dados.toString('base64url')}`
}

export function decifrarConteudo(texto) {
  const valor = String(texto)
  if (!valor.startsWith('enc:v1:')) return valor
  const [, , iv, tag, dados] = valor.split(':')
  const decipher = crypto.createDecipheriv('aes-256-gcm', chaveDaFila(), Buffer.from(iv, 'base64url'))
  decipher.setAuthTag(Buffer.from(tag, 'base64url'))
  return Buffer.concat([decipher.update(Buffer.from(dados, 'base64url')), decipher.final()]).toString('utf8')
}

/** Defesa para mensagens antigas ainda presentes na fila antes da correção. */
export function ocultarLinkRecuperacao(texto) {
  return String(texto).replace(/https?:\/\/[^\s<>"']*(?:redefinir-senha|[?&]token=)[^\s<>"']*/gi, '[LINK DE RECUPERAÇÃO OMITIDO]')
}

export const modelos = {
  lembreteAgendamento: ({ tutor, pet, servico, profissional, quando }) => ({
    assunto: `Lembrete: ${pet} tem ${servico} em 24h`,
    texto:
      `Olá, ${tutor}!\n\n` +
      `Passando para lembrar do atendimento de ${pet}:\n\n` +
      `  Serviço:      ${servico}\n` +
      `  Profissional: ${profissional}\n` +
      `  Quando:       ${quando}\n\n` +
      `Se precisar remarcar, faça pelo aplicativo ou entre em contato com a unidade.` +
      ASSINATURA,
  }),

  retornoBanhoTosa: ({ tutor, pet, quando }) => ({
    assunto: `Está na hora do banho de ${pet}!`,
    texto:
      `Olá, ${tutor}!\n\n` +
      `Já se passaram alguns dias desde o último banho e tosa de ${pet} (${quando}). ` +
      `Que tal agendar a manutenção?` +
      ASSINATURA,
  }),

  vacinaAVencer: ({ tutor, pet, vacina, vencimento, dias }) => ({
    assunto: `Vacina de ${pet} vence em ${dias} dia(s)`,
    texto:
      `Olá, ${tutor}!\n\n` +
      `A vacina de ${pet} está próxima do vencimento:\n\n` +
      `  Vacina:     ${vacina}\n` +
      `  Vencimento: ${vencimento}\n\n` +
      `Agende a dose de reforço para manter a proteção em dia.` +
      ASSINATURA,
  }),

  estoqueMinimo: ({ produtos }) => ({
    assunto: `Alerta de estoque mínimo (${produtos.length} produto(s))`,
    texto:
      `Os produtos abaixo atingiram o estoque mínimo cadastrado (RN05):\n\n` +
      produtos.map((p) => `  • ${p.nome} — ${p.quantidade ?? p.quantidade_estoque} un.`).join('\n') +
      '\n\nRecomenda-se programar a reposição.' +
      ASSINATURA,
  }),

  recuperacaoSenha: ({ nome, link, validadeMinutos }) => ({
    assunto: 'Redefinição de senha — PetPlus',
    texto:
      `Olá, ${nome}!\n\n` +
      `Recebemos um pedido de redefinição de senha da sua conta PetPlus.\n` +
      `Abra o link abaixo para definir uma nova senha (válido por ${validadeMinutos} minutos):\n\n` +
      `${link}\n\n` +
      `Se não foi você quem pediu, ignore este e-mail: nada muda na sua conta.` +
      ASSINATURA,
  }),
}

// ---------------------------------------------------------------------
// Transporte
// ---------------------------------------------------------------------

/** Caixa de saída local, útil para demonstrar o fluxo sem provedor. */
async function gravarEmArquivo({ para, assunto, texto, enviadoEm }) {
  const dir = path.resolve(process.cwd(), config.email.outboxDir)
  await mkdir(dir, { recursive: true })
  const arquivo = path.join(
    dir,
    `${enviadoEm.replace(/[:.]/g, '-')}-${para.replace(/[^\w.@-]/g, '_')}.txt`,
  )
  await writeFile(arquivo, `Para: ${para}\nDe: ${config.email.from}\nAssunto: ${assunto}\nData: ${enviadoEm}\n\n${texto}\n`, 'utf8')
  return arquivo
}

// ---------------------------------------------------------------------
// Transporte SMTP (provedor transacional)
// ---------------------------------------------------------------------

let transportador = null

/**
 * Um único transportador por processo (pool de conexões do nodemailer).
 * Os dados vêm de variáveis de ambiente; nenhuma credencial fica no código.
 */
function obterTransportador() {
  const smtp = config.email.smtp
  if (!smtp.host) {
    throw new Error('SMTP_HOST não configurado: não é possível enviar e-mails.')
  }
  transportador ??= nodemailer.createTransport({
    host: smtp.host,
    port: smtp.port,
    secure: smtp.secure,
    ...(smtp.user ? { auth: { user: smtp.user, pass: smtp.password ?? '' } } : {}),
    pool: true,
    maxConnections: 3,
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
  })
  return transportador
}

/**
 * Entrega uma mensagem. Devolve `{ destino }` quando deu certo.
 * Lançar aqui é o que faz a fila registrar a falha e tentar de novo.
 */
export async function enviar({ para, assunto, texto }) {
  const enviadoEm = new Date().toISOString()

  if (config.email.transport === 'smtp') {
    const info = await obterTransportador().sendMail({
      from: config.email.from,
      to: para,
      subject: assunto,
      text: texto,
    })
    logger.info({ para, assunto, messageId: info.messageId }, 'e-mail entregue ao provedor SMTP')
    return { destino: info.messageId ?? 'smtp' }
  }

  // Transportes locais nunca armazenam links de recuperação.
  const textoSeguro = ocultarLinkRecuperacao(texto)

  if (config.email.transport === 'arquivo') {
    const arquivo = await gravarEmArquivo({ para, assunto, texto: textoSeguro, enviadoEm })
    logger.info({ para, assunto, arquivo }, 'e-mail gravado na caixa de saída local')
    return { destino: arquivo }
  }

  logger.info({ para, assunto, texto: textoSeguro }, 'e-mail (transporte local, sem provedor)')
  return { destino: 'console' }
}

// ---------------------------------------------------------------------
// Fila (outbox)
// ---------------------------------------------------------------------

const MAX_TENTATIVAS = 5

/**
 * Processa a fila de UM tenant.
 *
 * Lê e grava em transações curtas: a entrega (que é I/O de rede e pode
 * demorar) acontece **fora** de qualquer transação, para não segurar uma
 * conexão do pool durante um provedor lento.
 */
export async function processarFilaDoTenant(tenantId, { limite = 50 } = {}) {
  const pendentes = await withTransaction({ tenantId }, async (db) => {
    const { rows } = await db.query(
      `SELECT id, canal::text AS canal, destinatario, mensagem, tipo, tentativas
         FROM notificacao
        WHERE petshop_id = $1
          AND enviado_em IS NULL
          AND canal = 'e-mail'
          AND agendado_para <= now()
          AND tentativas < $2
        ORDER BY agendado_para
        LIMIT $3`,
      [tenantId, MAX_TENTATIVAS, limite],
    )
    return rows
  })

  let enviados = 0
  let falhas = 0

  for (const aviso of pendentes) {
    try {
      const conteudo = aviso.tipo === 'recuperacao_senha'
        ? decifrarConteudo(aviso.mensagem)
        : aviso.mensagem
      await enviar({ para: aviso.destinatario, assunto: `PetPlus · ${aviso.tipo.replace(/_/g, ' ')}`, texto: conteudo })
      // Depois da entrega, o conteúdo de recuperação é apagado da fila:
      // o link dá acesso à conta e não precisa ficar retido no histórico.
      await withTransaction({ tenantId }, (db) =>
        db.query(
          `UPDATE notificacao
              SET enviado_em = now(), tentativas = tentativas + 1, erro_envio = NULL,
                  mensagem = CASE WHEN tipo = 'recuperacao_senha'
                                  THEN 'Link de recuperação entregue por e-mail.'
                                  ELSE mensagem END
            WHERE id = $1`,
          [aviso.id],
        ))
      enviados++
    } catch (err) {
      falhas++
      // A falha fica registrada na própria linha: a fila é auditável sem log.
      await withTransaction({ tenantId }, (db) =>
        db.query(
          `UPDATE notificacao
              SET tentativas = tentativas + 1, erro_envio = $2
            WHERE id = $1`,
          [aviso.id, String(err.message).slice(0, 500)],
        )).catch(() => {})
      logger.error({ err, notificacaoId: aviso.id }, 'falha ao enviar notificação')
    }
  }

  return { pendentes: pendentes.length, enviados, falhas }
}

/**
 * Processa a fila de todos os tenants ativos.
 * Roda no agendador (jobs/agendador.js), nunca no caminho da requisição.
 */
export async function processarFila() {
  const { rows: tenants } = await query('SELECT id FROM petplus_petshops_ativos()')
  const totais = { pendentes: 0, enviados: 0, falhas: 0 }
  for (const tenant of tenants) {
    const r = await processarFilaDoTenant(tenant.id)
    totais.pendentes += r.pendentes
    totais.enviados += r.enviados
    totais.falhas += r.falhas
  }
  return totais
}

/** Quantos avisos estão pendentes (usado no health/metrics). */
export const contarPendentes = (tenantId) =>
  withTransaction({ tenantId }, async (db) => {
    const { rows } = await db.query(
      'SELECT count(*)::int AS total FROM notificacao WHERE enviado_em IS NULL AND tentativas < $2',
      [tenantId, MAX_TENTATIVAS],
    )
    return rows[0].total
  })
