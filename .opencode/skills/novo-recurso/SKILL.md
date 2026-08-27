---
name: novo-recurso
description: Cria um recurso CRUD novo do zero seguindo o padrão em camadas do projeto (rotas, controlador, serviço, repositório) e registra as rotas no servidor. Use quando pedirem para adicionar um novo tipo de coisa ao acervo — leitores, empréstimos, reservas, categorias, editoras — ou "criar o CRUD de X", "adicionar a entidade Y".
---

# Novo recurso CRUD

Um recurso é adicionado ao projeto criando quatro arquivos em camadas, registrando as rotas no servidor e escrevendo as verificações. A ordem importa: começa pelo repositório (não depende de nada) e sobe até a rota.

## Passos

1. **Escolher o prefixo do identificador.** Três letras minúsculas, únicas no projeto. Já existem `liv` (livros) e `edi` (editoras). Exemplos livres: `emp` (empréstimos), `res` (reservas), `lei` (leitores), `cat` (categorias). Confere no `git grep "novoIdentificador('"` antes de escolher.

2. **Criar `src/repositorios/{recurso}-repositorio.js`.** Copia a forma do `livros-repositorio.js`: um `Map` no módulo, funções `listar`, `buscarPorId`, `inserir`, `substituir`, `remover` e — obrigatório — `reiniciar`. O `inserir` monta o objeto com `id: novoIdentificador('<prefixo>')` e `criadoEm: new Date().toISOString()`.

3. **Criar `src/servicos/{recurso}-servico.js`.** Define `CAMPOS_OBRIGATORIOS` no topo, uma função `validar(dados)` que percorre esse array e joga `dadosInvalidos(...)` se algum campo é `undefined`, `null` ou `''`, e uma função `exigirExistente(id)` que chama `repositorio.buscarPorId(id)` e joga `naoEncontrado(...)` se veio `null`. As funções exportadas (`listar`, `buscarPorId`, `criar`, `atualizar`, `remover`) chamam essas duas.

4. **Criar `src/controladores/{recurso}-controlador.js`.** Só delega: cada handler recebe `{ res, parametros, corpo, consulta }`, chama o serviço, e usa `enviarJson(res, status, dados)`. Códigos: 200 pro GET e PUT, 201 pro POST, 204 pro DELETE (com `null` no corpo).

5. **Criar `src/rotas/{recurso}-rotas.js`.** Exporta `export const rotas{Recurso} = [...]` com um array de `{ metodo, padrao, manipulador }`. O `padrao` é RegExp com grupo nomeado `(?<id>[^/]+)` pras rotas com parâmetro.

6. **Registrar em `src/servidor.js`.** Adiciona o `import { rotas{Recurso} } from './rotas/{recurso}-rotas.js';` no topo e espalha `...rotas{Recurso}` dentro do array `rotas`. Este passo é o que mais escapa — sem ele o recurso existe mas ninguém alcança.

7. **Criar `verificacoes/{recurso}.spec.js`.** Copia a estrutura de `livros.spec.js`: `before` sobe o servidor em `listen(0)`, `after` fecha, `beforeEach` chama `reiniciar()` do repositório novo. Uma função `criar{Recurso}(dados = {})` que faz o POST com defaults, e um `describe` com casos mínimos: lista vazia, criação com id prefixado, campo obrigatório ausente vira 422, id inexistente vira 404.

8. **Rodar `npm test`.** Todos os testes verdes, não só os novos.

## Regras que o agente não adivinha

- O `servidor.js` NÃO importa nada automaticamente. Sem o import + spread manual, as rotas ficam órfãs e a resposta é `ROTA_NAO_ENCONTRADA`.
- Controlador NUNCA importa repositório. Se você se pegou escrevendo `import * as repositorio from '../repositorios/...'` num controlador, voltou uma camada demais.
- Repositório SEMPRE exporta `reiniciar()`. Se esquecer, os testes vazam estado entre casos e o próximo `beforeEach` de outro spec quebra sem motivo aparente.
- `buscarPorId` devolve `null` quando não acha, não `undefined`. O `??` do repositório converte.
- O prefixo do id é minúsculo e tem exatamente 3 letras. O regex das verificações confere: `/^{prefixo}_[0-9a-f]{8}$/`.
