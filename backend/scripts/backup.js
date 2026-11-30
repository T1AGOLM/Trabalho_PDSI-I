#!/usr/bin/env node
/**
 * Backup do banco (RNF12).
 *
 * Gera um dump no formato `custom` do PostgreSQL em `var/backups/`, que pode
 * ser restaurado com `pg_restore`. Usa as credenciais administrativas do
 * `.env` (as mesmas das migrations) e nunca imprime a senha.
 *
 *   npm run backup
 *   pg_restore -h HOST -U petplus -d petplus --clean --if-exists var/backups/arquivo.dump
 */
import { spawn } from 'node:child_process'
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import { config } from '../src/config/env.js'

const DIR = path.resolve(process.cwd(), 'var/backups')

function executar(comando, args, env) {
  return new Promise((resolve, reject) => {
    const processo = spawn(comando, args, { stdio: 'inherit', env: { ...process.env, ...env } })
    processo.on('error', (err) => reject(
      new Error(`Não foi possível executar ${comando}. Instale o cliente do PostgreSQL e confira o PATH.\n${err.message}`),
    ))
    processo.on('close', (codigo) => {
      if (codigo === 0) resolve()
      else reject(new Error(`${comando} terminou com código ${codigo}.`))
    })
  })
}

async function main() {
  await mkdir(DIR, { recursive: true })
  const carimbo = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
  const arquivo = path.join(DIR, `${config.db.database}-${carimbo}.dump`)

  console.log(`Gerando backup de ${config.db.database} em ${arquivo}`)
  await executar(
    'pg_dump',
    [
      '--host', config.db.host,
      '--port', String(config.db.port),
      '--username', config.db.adminUser,
      '--dbname', config.db.database,
      '--format=custom',
      '--no-owner',
      '--file', arquivo,
    ],
    { PGPASSWORD: config.db.adminPassword },
  )

  console.log('Backup concluído. Guarde o arquivo fora do servidor da aplicação.')
  console.log(`Restauração: pg_restore --host HOST --username ${config.db.adminUser} --dbname ${config.db.database} --clean --if-exists "${arquivo}"`)
}

main().catch((err) => {
  console.error('Falha no backup:', err.message)
  process.exitCode = 1
})
