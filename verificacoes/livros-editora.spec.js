import { after, before, beforeEach, describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { criarServidor } from '../src/servidor.js';
import { reiniciar as reiniciarLivros } from '../src/repositorios/livros-repositorio.js';
import { reiniciar as reiniciarEditoras } from '../src/repositorios/editoras-repositorio.js';

let servidor;
let base;

before(async () => {
  servidor = criarServidor();
  await new Promise((resolver) => servidor.listen(0, resolver));
  base = `http://localhost:${servidor.address().port}`;
});

after(() => servidor.close());

beforeEach(() => {
  reiniciarLivros();
  reiniciarEditoras();
});

async function criarEditora(dados = { nome: 'Editora X', cidade: 'Cidade Y' }) {
  const resposta = await fetch(`${base}/editoras`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados),
  });
  return { resposta, corpo: await resposta.json() };
}

async function criarLivro(dados = {}) {
  const resposta = await fetch(`${base}/livros`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ titulo: 'Dom Casmurro', autor: 'Machado de Assis', ano: 1899, ...dados }),
  });
  return { resposta, corpo: await resposta.json() };
}

describe('livros com editoras', () => {
  it('recusa criação de livro com editora inexistente', async () => {
    const { resposta } = await criarLivro({ editora_id: 'edit_00000000' });
    assert.equal(resposta.status, 404);
  });

  it('cria livro com editora existente', async () => {
    const { corpo: editora } = await criarEditora();
    const { resposta, corpo: livro } = await criarLivro({ editora_id: editora.id });
    assert.equal(resposta.status, 201);
    assert.equal(livro.editora_id, editora.id);
  });
});
