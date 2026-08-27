---
name: verificacao-de-regressao
description: Transforma um bug relatado em verificação de regressão — escreve primeiro uma verificação que reproduz o bug e FALHA, e só depois mexe no código do serviço/controlador/repositório até ela passar. Use quando reportarem um bug, um comportamento errado, um endpoint retornando o status errado, um campo sumindo, ou pedirem "corrige isso que quebrou".
---

# Verificação de regressão

A verificação vem antes do conserto. Sempre. Escrever o teste depois do fix costuma resultar em um teste que passa porque a memória do fix está fresca, não porque o teste realmente cobre o bug.

## Passos

1. **Ler o relato e reduzir a uma requisição HTTP.** Se o bug for "o POST /reservas quebra com corpo vazio", a requisição é `fetch(base + '/reservas', { method: 'POST', body: '{}' })`. Se for "o filtro por autor não pega maiúsculas", são duas requisições: uma que cria com autor "Machado" e outra que filtra por "MACHADO".

2. **Escrever o `it(...)` em `verificacoes/{recurso}.spec.js`.** No mesmo arquivo do recurso afetado. A afirmação descreve o comportamento CORRETO — o que deveria acontecer — não o comportamento bugado.

3. **Rodar `npm test` e ver a verificação FALHAR.** Este passo é o critério de que a verificação testa o bug certo. Se ela passa de primeira, uma de duas coisas:
   - a verificação está afirmando algo que já é verdade, então não cobre o bug;
   - o bug já não existe (o relato estava desatualizado, ou outra mudança já corrigiu).

   Nos dois casos, para e reavalia antes de qualquer código de produção.

4. **Mexer em `src/` até a verificação passar.** Um serviço, um controlador, um repositório — nunca a verificação. Se ficou tentado a "ajustar" a verificação pra passar, o instinto está errado: ou o entendimento do bug mudou (e a verificação precisa ser reescrita, não amaciada) ou o fix não está funcionando.

5. **Rodar `npm test` inteiro.** Verde por inteiro, não só o teste novo. Um fix que quebra outra verificação é um fix incompleto.

6. **A verificação fica.** Mesmo com o bug morto, ela é o que garante que ele não volta.

## Regras que o agente não adivinha

- Afirmar sobre `corpo.erro.codigo` (`'DADOS_INVALIDOS'`, `'NAO_ENCONTRADO'`, `'CONFLITO'`), **nunca** sobre o texto de `corpo.erro.mensagem`. Mensagem muda quando alguém traduz ou reformula; código não.
- Afirmar sobre `resposta.status` (422, 404, 201...) além do código do erro. Os dois viajam juntos e é útil que os dois façam parte da verificação.
- Um `it` por comportamento. Se o bug tem duas facetas (ex: aceita string vazia E aceita null), dois `it` separados. Facilita ler o próximo relatório de falha.
- Não usar `try/catch` ao redor do `fetch` pra "só ver se dá erro". `fetch` não joga em resposta 4xx/5xx — sempre resolve. A afirmação é sobre `resposta.status`.
- Não deletar a verificação depois do bug corrigido. Ela é o custo do bug ter existido; ficar é o pagamento.
