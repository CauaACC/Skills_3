---
name: relacionamento-entre-recursos
description: Adiciona uma referência de um recurso para outro (ex: empréstimo aponta pra um livro e um leitor, livro aponta pra uma editora), validando a existência do referenciado no serviço antes de deixar o dado entrar. Use quando pedirem para "associar X a Y", adicionar um campo tipo `livro_id`, `editora_id`, `leitor_id`, ou fazer um recurso "pertencer a" outro.
---

# Relacionamento entre recursos

Um recurso referencia outro por id, nunca por objeto embutido. A validação de que o id referenciado existe é responsabilidade do SERVIÇO do recurso que referencia, não do repositório e não do controlador.

## Passos

1. **Adicionar o campo `{outro}_id` em `CAMPOS_OBRIGATORIOS`** do serviço do recurso que referencia. Fica junto dos outros obrigatórios, ganha o mesmo tratamento de string vazia / null / undefined.

2. **Importar o serviço do recurso referenciado** no topo do arquivo:
   ```js
   import * as livrosServico from './livros-servico.js';
   ```
   Serviço importa serviço. Nunca repositório de outro recurso — passa por cima da validação.

3. **Chamar `{outro}Servico.buscarPorId(dados.{outro}_id)`** dentro de `criar` e `atualizar`, ANTES de chamar `repositorio.inserir/substituir`. Não trata o erro: `buscarPorId` já joga `naoEncontrado(...)` se não existe, e o handler global do servidor traduz em 404 com código `NAO_ENCONTRADO`.

4. **Não embutir o objeto referenciado na resposta.** O corpo devolvido tem só `livro_id: "liv_a1b2c3d4"`, não `livro: { id: ..., titulo: ..., autor: ... }`. Quem quiser os dados do livro faz `GET /livros/liv_a1b2c3d4`.

5. **Escrever verificações em `verificacoes/{recurso}.spec.js`** cobrindo os três caminhos:
   - criar sem `{outro}_id` → 422 com código `DADOS_INVALIDOS`
   - criar com `{outro}_id` que não existe → 404 com código `NAO_ENCONTRADO`
   - criar com `{outro}_id` válido → 201 e a resposta traz o campo intacto

   Para o caso feliz, use uma função auxiliar que cria o recurso referenciado primeiro e pega o id: `const { corpo: livro } = await criarLivro();` e depois `await criarEmprestimo({ livro_id: livro.id })`.

6. **`beforeEach` reinicia AMBOS os repositórios.** O do recurso novo e o do recurso referenciado. Senão um livro criado no teste 1 sobrevive no teste 2 e mascara falhas.

## Regras que o agente não adivinha

- Validar a existência é do SERVIÇO. Não do controlador (que não conhece o domínio), não do repositório (que não deve conhecer outros recursos). Se você viu o controlador chamando dois serviços, ele está fazendo o trabalho do serviço.
- Deixar o erro do serviço do outro recurso propagar. O `naoEncontrado(...)` já traz status 404 e código `NAO_ENCONTRADO` — envolver em try/catch pra "converter" só piora e quase sempre perde o código do erro.
- Nada de JOIN, nada de `include`, nada de "expandir" o campo. O padrão do projeto é REST plano: recursos separados, cliente compõe.
- Se um recurso tem DOIS referenciados (ex: empréstimo tem `livro_id` E `leitor_id`), valida os dois. A ordem da validação define qual 404 sai — normalmente valida na ordem em que aparecem em `CAMPOS_OBRIGATORIOS`, que é a mesma ordem que o cliente lê na documentação.
- O `atualizar` também valida. Trocar `livro_id` num empréstimo pra um id inexistente tem que dar 404, não passar silencioso.
