import { test } from 'node:test'
import assert from 'node:assert/strict'
import { cifrarConteudo, decifrarConteudo, ocultarLinkRecuperacao } from '../../src/services/email.service.js'

const texto = 'Abra https://app.example.com/#/redefinir-senha?token=segredo-de-teste para redefinir.'

test('fila cifra o link de recuperação e permite abrir somente no envio', () => {
  const cifrado = cifrarConteudo(texto)
  assert.match(cifrado, /^enc:v1:/)
  assert.ok(!cifrado.includes('token='))
  assert.ok(!cifrado.includes('segredo-de-teste'))
  assert.equal(decifrarConteudo(cifrado), texto)
})

test('conteúdo cifrado adulterado não é aceito', () => {
  const [prefixo, versao, iv, tag, dados] = cifrarConteudo(texto).split(':')
  const dadosAdulterados = (dados[0] === 'A' ? 'B' : 'A') + dados.slice(1)
  const adulterado = [prefixo, versao, iv, tag, dadosAdulterados].join(':')
  assert.throws(() => decifrarConteudo(adulterado))
})

test('transportes locais continuam ocultando o link', () => {
  assert.ok(!ocultarLinkRecuperacao(texto).includes('segredo-de-teste'))
})
