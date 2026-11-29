import { Router } from 'express'
import { autenticar, contexto } from '../middleware/auth.js'
import { withTransaction } from '../db/pool.js'
import { rota } from '../middleware/errors.js'
import { semCache } from '../middleware/security.js'

/**
 * Direitos do titular (RNF11 / LGPD).
 *
 * `GET /api/privacidade/meus-dados` devolve, em JSON, os dados que o próprio
 * usuário autenticado pode ver — sem hash de senha, tokens ou dados de
 * terceiros. É a base para o botão "Baixar meus dados" da área do tutor.
 */
export const privacidadeRoutes = Router()

privacidadeRoutes.get(
  '/privacidade/meus-dados',
  autenticar,
  semCache,
  rota(async (req, res) => {
    const { tenantId, usuarioId, perfil } = contexto(req)

    const dados = await withTransaction({ tenantId, usuarioId }, async (db) => {
      const usuario = (await db.query(
        `SELECT id, nome, email::text AS email, telefone, perfil,
                consent_lgpd, consent_em, criado_em, ultimo_acesso
           FROM usuario
          WHERE id = $1`,
        [usuarioId],
      )).rows[0]

      if (perfil !== 'CLIENTE') {
        return { perfil, usuario, cliente: null, pets: [], agendamentos: [], registrosSaude: [], fidelidade: [] }
      }

      const cliente = (await db.query(
        'SELECT usuario_id, cpf, endereco, pontos_fidelidade, criado_em FROM cliente WHERE usuario_id = $1',
        [usuarioId],
      )).rows[0]

      const pets = (await db.query(
        `SELECT id, nome, especie, raca, porte, idade, data_nascimento,
                observacoes_saude, ativo, criado_em
           FROM pet
          WHERE cliente_id = $1
          ORDER BY id`,
        [usuarioId],
      )).rows

      const agendamentos = (await db.query(
        `SELECT id, pet_id, servico_id, colaborador_id, data_hora, data_hora_fim,
                status, valor, observacoes, criado_em
           FROM agendamento
          WHERE cliente_id = $1
          ORDER BY data_hora DESC`,
        [usuarioId],
      )).rows

      const registrosSaude = (await db.query(
        `SELECT r.id, r.pet_id, r.tipo, r.data, r.descricao, r.proximo_vencimento, r.criado_em
           FROM registro_saude r
           JOIN pet p ON p.id = r.pet_id
          WHERE p.cliente_id = $1
          ORDER BY r.data DESC, r.id DESC`,
        [usuarioId],
      )).rows

      const fidelidade = (await db.query(
        `SELECT id, tipo, pontos, descricao, data_hora
           FROM fidelidade_movimentacao
          WHERE cliente_id = $1
          ORDER BY data_hora DESC`,
        [usuarioId],
      )).rows

      return { perfil, usuario, cliente, pets, agendamentos, registrosSaude, fidelidade }
    })

    const arquivo = `petplus-meus-dados-${new Date().toISOString().slice(0, 10)}.json`
    res.setHeader('Content-Disposition', `attachment; filename="${arquivo}"`)
    res.json({ geradoEm: new Date().toISOString(), ...dados })
  }),
)
