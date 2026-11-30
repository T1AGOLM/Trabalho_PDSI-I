#!/usr/bin/env node
/**
 * Cria o primeiro gestor de uma instalação nova (bootstrap de produção).
 *
 * Uso:
 *   npm run criar-gestor -- --email=gestor@dominio.com --nome="Nome" --senha="SenhaForte1"
 *
 * Se ainda não existir petshop, informe também:
 *   --petshop="Nome da unidade" --cnpj=12345678000199 --petshop-email=contato@dominio.com
 *
 * A senha é pedida interativamente quando omitida e nunca aparece no histórico
 * do shell. Não execute o seed de demonstração em produção.
 */
import readline from 'node:readline/promises'
import { stdin, stdout } from 'node:process'
import bcrypt from 'bcryptjs'
import pg from 'pg'
import { config } from '../src/config/env.js'

const args = Object.fromEntries(
  process.argv.slice(2).map((arg) => {
    const [chave, ...resto] = arg.replace(/^--/, '').split('=')
    return [chave, resto.join('=')]
  }),
)

/** Lê a senha sem eco no terminal; em pipe usa readline normal. */
function lerSenha() {
  if (!stdin.isTTY) {
    const rl = readline.createInterface({ input: stdin, output: stdout })
    return rl.question('Senha: ').finally(() => rl.close())
  }
  return new Promise((resolve) => {
    let valor = ''
    stdout.write('Senha (não será exibida): ')
    stdin.setRawMode(true)
    stdin.resume()
    stdin.setEncoding('utf8')
    const aoDigitar = (tecla) => {
      if (tecla === '\u0003') {
        stdin.setRawMode(false)
        stdin.pause()
        stdout.write('\n')
        process.exit(130)
      }
      if (tecla === '\r' || tecla === '\n') {
        stdin.setRawMode(false)
        stdin.pause()
        stdin.off('data', aoDigitar)
        stdout.write('\n')
        resolve(valor)
        return
      }
      if (tecla === '\u007f' || tecla === '\b') {
        valor = valor.slice(0, -1)
        return
      }
      valor += tecla
    }
    stdin.on('data', aoDigitar)
  })
}

function validarSenha(senha) {
  if (senha.length < 8 || senha.length > 72) return 'A senha deve ter de 8 a 72 caracteres.'
  if (!/[A-Za-zÀ-ÿ]/.test(senha) || !/\d/.test(senha)) return 'A senha deve conter ao menos uma letra e um número.'
  return null
}

async function main() {
  let email = args.email || process.env.GESTOR_EMAIL
  let nome = args.nome || process.env.GESTOR_NOME
  let senha = args.senha || process.env.GESTOR_SENHA

  const perguntar = readline.createInterface({ input: stdin, output: stdout })
  try {
    if (!email) email = await perguntar.question('E-mail do gestor: ')
    if (!nome) nome = await perguntar.question('Nome do gestor: ')
  } finally {
    perguntar.close()
  }
  if (!senha) senha = await lerSenha()

  email = String(email || '').trim().toLowerCase()
  nome = String(nome || '').trim()
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error('E-mail inválido.')
  if (!nome) throw new Error('Nome é obrigatório.')
  const erroSenha = validarSenha(String(senha || ''))
  if (erroSenha) throw new Error(erroSenha)

  const client = new pg.Client({
    host: config.db.host,
    port: config.db.port,
    database: config.db.database,
    user: config.db.adminUser,
    password: config.db.adminPassword,
  })
  await client.connect()
  try {
    await client.query('BEGIN')
    const { rows: petshops } = await client.query('SELECT id, nome FROM petshop ORDER BY id LIMIT 1')
    let petshop = petshops[0]
    if (!petshop) {
      const nomeUnidade = args.petshop || process.env.PETSHOP_NOME
      const cnpj = (args.cnpj || process.env.PETSHOP_CNPJ || '').replace(/\D/g, '')
      const emailUnidade = args['petshop-email'] || process.env.PETSHOP_EMAIL
      if (!nomeUnidade || cnpj.length !== 14 || !emailUnidade) {
        throw new Error('Nenhuma unidade cadastrada. Informe --petshop, --cnpj (14 dígitos) e --petshop-email.')
      }
      const { rows } = await client.query(
        'INSERT INTO petshop (nome, cnpj, email) VALUES ($1, $2, $3) RETURNING id, nome',
        [nomeUnidade.trim(), cnpj, emailUnidade.trim().toLowerCase()],
      )
      petshop = rows[0]
    }

    const { rowCount } = await client.query('SELECT 1 FROM usuario WHERE email = $1', [email])
    if (rowCount) throw new Error('Já existe uma conta com este e-mail.')

    const hash = await bcrypt.hash(String(senha), config.auth.bcryptRounds)
    const { rows: usuarios } = await client.query(
      `INSERT INTO usuario (petshop_id, perfil, nome, email, senha_hash, ativo, consent_lgpd, consent_em)
       VALUES ($1, 'GESTOR', $2, $3, $4, true, true, now())
       RETURNING id`,
      [petshop.id, nome, email, hash],
    )
    await client.query('INSERT INTO gestor (usuario_id, petshop_id) VALUES ($1, $2)', [usuarios[0].id, petshop.id])
    await client.query('COMMIT')
    console.log(`Gestor criado em "${petshop.nome}": ${email}`)
    console.log('Guarde a senha em local seguro e ative HTTPS antes de liberar o acesso.')
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {})
    throw err
  } finally {
    await client.end()
  }
}

main().catch((err) => {
  console.error('Falha ao criar gestor:', err.message)
  process.exitCode = 1
})
