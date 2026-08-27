import { novoIdentificador } from '../comum/identificador.js';

const acervo = new Map();

export function listar() {
  return [...acervo.values()];
}

export function buscarPorId(id) {
  return acervo.get(id) ?? null;
}

export function inserir(dados) {
  const leitor = {
    id: novoIdentificador('lei'),
    nome: dados.nome,
    email: dados.email,
    criadoEm: new Date().toISOString(),
  };
  acervo.set(leitor.id, leitor);
  return leitor;
}

export function substituir(id, leitor) {
  acervo.set(id, leitor);
  return leitor;
}

export function remover(id) {
  return acervo.delete(id);
}

/** Usado apenas pelas verificações, para isolar um caso do outro. */
export function reiniciar() {
  acervo.clear();
}