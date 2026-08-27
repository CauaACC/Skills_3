import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { criarServidor } from '../src/servidor.js';
import { reiniciar } from '../src/repositorios/editoras-repositorio.js';

let servidor;
let base;

before(async () => {
  servidor = criarServidor();
  await new Promise((resolver) => servidor.listen(0, resolver));
  base = `http://localhost:${servidor.address().port}`;
});

after(() => servidor.close());

beforeEach(() => reiniciar());

async function criarEditora(dados = {}) {
  const resposta = await fetch(`${base}/editoras`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nome: 'Companhia das Letras', cidade: 'São Paulo', ...dados }),
  });
  return { resposta, corpo: await resposta.json() };
}

describe('editoras', () => {
  it('começa com a lista vazia', async () => {
    const resposta = await fetch(`${base}/editoras`);
    assert.equal(resposta.status, 200);
    assert.deepEqual(await resposta.json(), []);
  });

  it('cria uma editora e devolve 201 com identificador prefixado', async () => {
    const { resposta, corpo } = await criarEditora();
    assert.equal(resposta.status, 201);
    assert.match(corpo.id, /^edi_[0-9a-f]{8}$/);
    assert.ok(corpo.criadoEm);
  });

  it('recusa editora sem nome com 422', async () => {
    const { resposta, corpo } = await criarEditora({ nome: '' });
    assert.equal(resposta.status, 422);
    assert.equal(corpo.erro.codigo, 'DADOS_INVALIDOS');
  });

  it('recusa editora sem cidade com 422', async () => {
    const { resposta, corpo } = await criarEditora({ cidade: '' });
    assert.equal(resposta.status, 422);
    assert.equal(corpo.erro.codigo, 'DADOS_INVALIDOS');
  });

  it('busca uma editora pelo identificador', async () => {
    const { corpo: criado } = await criarEditora();
    const resposta = await fetch(`${base}/editoras/${criado.id}`);
    assert.equal(resposta.status, 200);
    assert.equal((await resposta.json()).nome, 'Companhia das Letras');
  });

  it('devolve 404 para identificador inexistente', async () => {
    const resposta = await fetch(`${base}/editoras/edi_00000000`);
    assert.equal(resposta.status, 404);
    assert.equal((await resposta.json()).erro.codigo, 'NAO_ENCONTRADO');
  });

  it('atualiza uma editora existente', async () => {
    const { corpo: criado } = await criarEditora();
    const resposta = await fetch(`${base}/editoras/${criado.id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome: 'Record', cidade: 'Rio de Janeiro' }),
    });
    assert.equal(resposta.status, 200);
    const atualizado = await resposta.json();
    assert.equal(atualizado.nome, 'Record');
    assert.equal(atualizado.cidade, 'Rio de Janeiro');
    assert.equal(atualizado.id, criado.id);
    assert.equal(atualizado.criadoEm, criado.criadoEm);
  });

  it('remove uma editora e devolve 204 sem corpo', async () => {
    const { corpo: criado } = await criarEditora();
    const resposta = await fetch(`${base}/editoras/${criado.id}`, { method: 'DELETE' });
    assert.equal(resposta.status, 204);
    assert.equal(await resposta.text(), '');

    const conferencia = await fetch(`${base}/editoras/${criado.id}`);
    assert.equal(conferencia.status, 404);
  });
});
