# Mercadinho: mercado online

Teste técnico de estágio em desenvolvimento web. É um pequeno mercado online: a pessoa vê os produtos,
coloca alguns no carrinho e finaliza a compra. A compra fica registrada no banco e o estoque de cada
produto diminui. Se faltar estoque de algum item, nada é registrado.

| Camada | Tecnologia |
|---|---|
| Backend | Node.js 24, TypeScript, Express 5 |
| Banco de dados | PostgreSQL 17, acessado com Sequelize 6 (migrações com Umzug) |
| Frontend | Next.js 16, React 19, TypeScript, MUI 9, Redux Toolkit |
| Testes | Vitest + Supertest, num banco de testes separado |
| Ambiente | Docker e Docker Compose |

---

## Como rodar

Só é preciso ter o **Docker** (com Docker Compose). Na raiz do repositório:

```bash
docker compose up --build
```

O comando sobe o banco, o backend e o frontend. Na subida, o backend cria as tabelas e popula o banco
com 12 produtos de exemplo, cada um com um estoque diferente e 1 deles esgotado (Açúcar refinado).

| O quê | Endereço |
|---|---|
| **Tela (frontend)** | http://localhost:3000 |
| **API (backend)** | http://localhost:3001/api |
| Verificação da API | http://localhost:3001/api/health |

Para parar: `docker compose down`. Para parar **e apagar o banco** (volta aos produtos iniciais na
próxima subida): `docker compose down -v`.

## Como rodar os testes

Os testes automatizados são do backend e também rodam pelo Docker:

```bash
docker compose run --rm --build backend-test
```

- Eles usam um banco separado, o `mercado_test`, criado automaticamente na primeira execução. O banco
  principal não é tocado.
- Como proteção, os testes se recusam a rodar se o nome do banco não terminar em `_test`, porque eles
  apagam os dados antes de cada caso.
- São 24 testes, divididos em três arquivos:

| Arquivo | O que cobre |
|---|---|
| `tests/orders.test.ts` | **Compra com sucesso:** diminui o estoque, registra a compra e os itens, 0,10 + 0,20 = 0,30, usa o preço do banco e ignora o enviado pelo frontend. **Falta de estoque:** responde 409, a mensagem cita o produto e nada muda no banco (nem os itens que tinham estoque); produto esgotado; 10 compras simultâneas de um produto com estoque 3 resultam em exatamente 3 vendas. **Dados inválidos:** carrinho vazio, quantidade zero, negativa, decimal ou em texto, JSON malformado (400) e produto inexistente (404) |
| `tests/products.test.ts` | Listagem em ordem alfabética e busca por nome |
| `tests/history.test.ts` | Histórico em ordem, com itens, e o preço do momento da compra mantido mesmo se o produto mudar depois |

Para rodar sem Docker, é preciso um Postgres acessível e
`DATABASE_URL=postgres://usuario:senha@host:5432/algum_banco_test npm test` dentro de `backend/`.

---

## Rotas da API

Base: `http://localhost:3001/api`. Todas recebem e devolvem JSON. Valores em dinheiro estão sempre em
**centavos inteiros**: `2790` = R$ 27,90.

### `GET /api/products`

Lista os produtos em ordem alfabética.

- **Recebe (opcional):** `?search=arroz`, para buscar por nome (sem diferenciar maiúsculas e minúsculas).
- **Devolve:** `200`

```json
[
  { "id": 1, "name": "Arroz branco 5 kg", "priceCents": 2790, "stock": 20 },
  { "id": 5, "name": "Açúcar refinado 1 kg", "priceCents": 499, "stock": 0 }
]
```

### `POST /api/orders`

Finaliza uma compra.

- **Recebe:** só os ids e as quantidades. Se o frontend mandar preço ou total, eles são ignorados.

```json
{ "items": [ { "productId": 11, "quantity": 1 }, { "productId": 12, "quantity": 1 } ] }
```

- **Devolve:** `201` com a compra registrada. O total e os preços são calculados no backend.

```json
{
  "id": 1,
  "createdAt": "2026-12-14T03:00:03.031Z",
  "totalCents": 30,
  "items": [
    { "productId": 11, "productName": "Bala de goma", "quantity": 1, "unitPriceCents": 10, "subtotalCents": 10 },
    { "productId": 12, "productName": "Chiclete", "quantity": 1, "unitPriceCents": 20, "subtotalCents": 20 }
  ]
}
```

- **Erros:**

| Status | `code` | Quando |
|---|---|---|
| `400` | `VALIDATION_ERROR` | Carrinho vazio, corpo sem `items`, quantidade zero, negativa ou não inteira, `productId` inválido |
| `400` | `INVALID_JSON` | Corpo que não é um JSON válido |
| `404` | `NOT_FOUND` | Algum produto não existe |
| `409` | `INSUFFICIENT_STOCK` | Algum produto não tem estoque suficiente. Nada é registrado e nenhum estoque muda |

Exemplo de `409`:

```json
{
  "error": "Estoque insuficiente para: Pão de forma 400 g (disponível: 1)",
  "code": "INSUFFICIENT_STOCK",
  "details": [ { "productId": 10, "productName": "Pão de forma 400 g", "available": 1, "requested": 2 } ]
}
```

### `GET /api/orders`

Histórico de compras, da mais recente para a mais antiga.

- **Devolve:** `200` com uma lista no mesmo formato da resposta do `POST /api/orders`.

### `GET /api/health`

Confere se a API e o banco estão no ar.

- **Devolve:** `200 { "status": "ok" }`

### Formato dos erros

Todo erro tem o mesmo formato: `{ "error": "mensagem para a pessoa", "code": "CODIGO", "details": ... }`.
O campo `details` é opcional. Rotas inexistentes respondem `404`, e erros inesperados respondem `500`
sem expor detalhes internos.

---

## O caminho de uma compra

1. **Tela** ([`CartPanel.tsx`](frontend/src/components/CartPanel.tsx)): ao clicar em "Finalizar compra",
   o frontend envia `POST /api/orders` só com `productId` e `quantity` de cada item.
2. **Rota** ([`orderRoutes.ts`](backend/src/routes/orderRoutes.ts)): chama a validação e o serviço.
3. **Validação** ([`orderValidation.ts`](backend/src/validation/orderValidation.ts)): recusa dados
   inválidos com `400`. Itens repetidos do mesmo produto são somados.
4. **Serviço** ([`orderService.ts`](backend/src/services/orderService.ts)), dentro de **uma transação**:
   1. busca os produtos com `SELECT ... FOR UPDATE`, que **trava** essas linhas;
   2. confere se todos existem (senão `404`) e se há estoque para cada um (senão `409`, listando todos
      os que faltam);
   3. calcula o total com os preços do banco, em centavos;
   4. grava a compra (`orders`) e os itens (`order_items`) com o preço unitário do momento;
   5. diminui o estoque de cada produto.

   Se qualquer passo falhar, a transação faz **rollback** e nada fica gravado.
5. **Tela:** em caso de sucesso, esvazia o carrinho, mostra a confirmação e recarrega os produtos para
   exibir o estoque atualizado. Em caso de erro, mostra a mensagem da API (com o produto sem estoque) e
   também recarrega os produtos, o que ajusta o carrinho ao estoque real.

---

## Decisões tomadas e por quê

**Dinheiro em centavos inteiros.** Preços e totais são `INTEGER` em centavos (`price_cents`,
`total_cents`). Com números inteiros não existe erro de arredondamento: `10 + 20 = 30`, sempre. Só na
hora de exibir o frontend divide por 100 e formata como `R$`. A outra opção seria `DECIMAL`, mas o
Sequelize devolve `DECIMAL` como texto, o que obriga a converter em todo lugar.

**Concorrência com `SELECT ... FOR UPDATE`.** Na compra, as linhas dos produtos ficam travadas até o fim
da transação. Uma segunda compra do mesmo produto espera a primeira terminar e então lê o estoque já
atualizado, então duas compras nunca vendem a mesma unidade. As linhas são travadas sempre em ordem de
`id`, para evitar deadlock entre compras com os mesmos produtos em ordens diferentes. Escolhi travar
antes de conferir, em vez de usar um `UPDATE ... WHERE stock >= x` direto, porque assim dá para conferir
o carrinho inteiro e responder com **todos** os produtos que faltam antes de mudar qualquer coisa.

**Regras também no banco.** Há `CHECK (stock >= 0)`, `CHECK (price_cents > 0)`,
`CHECK (total_cents > 0)` e `CHECK (quantity > 0)`. Mesmo que algum código tenha um bug, o banco recusa
estoque negativo. Para conferir, tirei a trava `FOR UPDATE` de propósito e rodei os testes: o teste de
concorrência falhou, mas o `CHECK` ainda impediu o estoque negativo.

**Preço e total vêm do backend.** O frontend envia apenas ids e quantidades. O preço que aparece no
carrinho serve só para exibição.

**Nome e preço copiados no item da compra.** `order_items` guarda `product_name` e `unit_price_cents`.
Assim, o histórico continua mostrando o que foi cobrado mesmo se o produto for renomeado ou mudar de
preço depois. Um produto que já foi vendido não pode ser apagado (`ON DELETE RESTRICT`).

**Status HTTP.** `400` para dados malformados, `404` para produto inexistente e `409 Conflict` para
falta de estoque. Na falta de estoque o pedido é válido, mas conflita com o estado atual do estoque.

**Itens repetidos são somados.** Se o carrinho mandar o mesmo produto duas vezes, as quantidades viram
um único item. Achei mais útil do que recusar a compra.

**Migrações e seed com Umzug.** O Umzug é a biblioteca que o próprio `sequelize-cli` usa por baixo. As
migrações ficam numa lista explícita em TypeScript, o que funciona igual rodando com `tsx` ou depois de
compilado. O seed é uma lista separada, mas fica registrado na mesma tabela das migrações
(`schema_migrations`, com o nome `001-products`), então roda uma única vez e reiniciar o container não
duplica os produtos. Tudo roda automaticamente antes da API subir.

**Express 5.** Erros lançados em handlers `async` chegam sozinhos ao middleware de erro, sem
`try/catch` em cada rota. Os erros esperados são `AppError` (status, mensagem e código); o resto vira
`500`.

**Frontend busca os dados pelo navegador.** As telas são client components que chamam a API em
`http://localhost:3001/api`. Esse endereço é fixado no build do Docker (`NEXT_PUBLIC_API_URL`) porque
quem faz a chamada é o navegador da pessoa, não o container. Desliguei o `cacheComponents` que o
Next.js 16 traz ligado por padrão: ele não tinha uso aqui (nada é renderizado com dados no servidor) e
travava o build.

**Carrinho com Redux Toolkit**, que o enunciado cita como diferencial. O carrinho fica salvo no
`localStorage`, outro extra opcional, e é sincronizado sempre que a lista de produtos é recarregada:
produtos que esgotaram saem do carrinho e quantidades acima do estoque são reduzidas. Na tela, a
quantidade nunca passa do estoque.

**Busca no frontend filtra a lista já carregada.** Com poucos produtos é instantâneo e não interfere no
carrinho. A API também aceita `?search=`, pensando numa lista maior.

**Visual.** Uma mercearia de bairro: fundo cor de papel, texto escuro e um único destaque verde para a
ação principal. Títulos em serifa (Fraunces) e preços em fonte mono. Os produtos são "ilustrados" com
etiquetas tipográficas (iniciais e embalagem), sem fotos.

**Imagem do backend com devDependencies.** A mesma imagem roda a API e os testes, o que deixa o
`docker compose` simples. Numa aplicação real eu separaria uma imagem enxuta de produção.

---

## Versão com extras (branch separada)

A entrega é esta branch, `main`, que cobre o que o teste pede. Depois, fiz uma versão maior na branch
[`feature/loja-e-login`](../../tree/feature/loja-e-login), mantida separada para não misturar com a
entrega:

- visual de loja online e contas de usuário (cadastro, login e login com Google opcional), com o
  e-mail criptografado no banco e a senha com hash;
- painel do administrador: cadastro e edição de produtos, regras de frete, dashboard e aviso sonoro de
  pedido novo;
- frete calculado pelo CEP (ViaCEP + mapa) e pagamentos simulados (Pix, cartão e pagamento na entrega,
  com cálculo de troco no backend);
- tela do pedido com a previsão de chegada.

Ela sobe com o mesmo `docker compose up --build`, e o README dela tem as contas de teste. São 70 testes
no backend.

---

## O que ficou faltando / o que faria com mais tempo

- **Paginação** na lista de produtos e no histórico. Hoje as duas rotas devolvem tudo.
- **Tela de administração** para cadastrar e editar produtos (existe na branch de extras).
- **Testes no frontend**, principalmente do `cartSlice` (limite de estoque, sincronização) e do fluxo
  de finalizar compra.
- **Proteção contra compra duplicada**, com uma chave de idempotência no `POST /api/orders`. Hoje o
  botão fica desativado durante o envio, mas um retry de rede poderia gerar duas compras.
- **Usuários e autenticação**, para que cada pessoa veja só o próprio histórico (a branch de extras
  já tem contas; falta ligar o histórico a cada conta).
- Imagem de produção do backend sem devDependencies, logs estruturados e uma biblioteca de validação
  (como Zod) se a API crescer.
- O `npm audit` aponta um aviso moderado no pacote `uuid`, que vem como dependência do Sequelize 6. A
  função afetada não é usada pelo projeto, mas valeria acompanhar.

---

## Uso de IA

Usei o **Claude Code** (Claude, da Anthropic) como par de programação em todas as etapas: estrutura do
projeto, modelos e migrações, regras da compra, testes, frontend e este README. Os commits feitos com
ajuda dele têm a linha `Co-Authored-By: Claude`.

**Como conferi o que foi gerado:**

- **Rodando de verdade no Docker** a cada etapa, e não só compilando. Foi assim que apareceu um bug: o
  seed falhava porque `DataTypes.NOW` não vira valor padrão no `createTable`. Ele foi corrigido num
  commit separado.
- **Chamadas manuais à API** (com `curl`) para cada caso: compra certa, sem estoque, produto
  inexistente, carrinho vazio, quantidades inválidas e JSON quebrado, sempre conferindo no banco (`psql`)
  se o estoque e as compras ficaram certos.
- **Teste de carga simples:** 20 compras simultâneas de um produto com estoque 3 resultaram em
  exatamente 3 vendas. Depois, 30 compras simultâneas com os mesmos produtos em ordens invertidas não
  deram deadlock nem venda pela metade.
- **Conferindo se os testes pegam o bug:** tirei a trava `FOR UPDATE` e confirmei que o teste de
  concorrência falha. Também revisei os valores esperados nos testes; numa delas, a conta errada estava
  no próprio teste, não no código.
- **Pelo navegador:** adicionar ao carrinho, limite de estoque, erro de estoque causado por outra compra
  no meio do caminho, compra confirmada, histórico e layout no celular.
- **Lendo o código** e o caminho de uma compra, da tela até o banco, para conseguir explicar e alterar
  cada parte.

---

## Estrutura

```
.
├── docker-compose.yml          # db + backend + frontend (+ backend-test sob demanda)
├── backend/
│   ├── src/
│   │   ├── app.ts              # monta o Express (CORS, rotas, erros)
│   │   ├── server.ts           # sobe a API
│   │   ├── config/env.ts
│   │   ├── database/           # conexão, migrações, seed e o script que roda tudo na subida
│   │   ├── models/             # Product, Order, OrderItem e associações
│   │   ├── routes/             # /api/products e /api/orders
│   │   ├── services/           # regras de negócio (a compra fica em orderService.ts)
│   │   ├── validation/         # validação do corpo da compra
│   │   ├── errors/ e middlewares/
│   └── tests/                  # Vitest + Supertest
└── frontend/
    └── src/
        ├── app/                # páginas: / (produtos + carrinho) e /historico
        ├── components/         # ProductsPage, ProductRow, CartPanel, OrderHistory...
        ├── store/              # Redux Toolkit (carrinho)
        └── lib/                # cliente da API, formatação e tema do MUI
```
