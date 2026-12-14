# Mercadinho: mercado online

Teste técnico de estágio em desenvolvimento web. É um pequeno mercado online: a pessoa vê os produtos,
coloca alguns no carrinho e finaliza a compra. A compra fica registrada no banco e o estoque de cada
produto diminui. Se faltar estoque de algum item, nada é registrado.

Como extra, o site tem **contas de usuário**: cadastro (nome, sobrenome, gênero, e-mail, senha e foto
de perfil opcional), login com e-mail e senha, e login com o Google em um clique. Veja
[Contas de usuário](#contas-de-usuário-extra). Também tem **frete por endereço**: o CEP preenche o
endereço, o mapa mostra o local e o backend calcula distância, prazo e taxa de entrega. Veja
[Frete e endereço](#frete-e-endereço-extra). E um **painel do administrador** em `/admin`, com
dashboard, cadastro de produtos e preços, regras do frete e alerta sonoro de pedido novo. Veja
[Painel do administrador](#painel-do-administrador-extra). Por fim, **pagamento simulado** (Pix com QR
Code, cartão no site, ou crédito, débito e dinheiro com troco na entrega) e uma **tela do pedido** com a
previsão de chegada. Veja [Pagamento e tela do pedido](#pagamento-e-tela-do-pedido-extra).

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

### Conta de teste

Para entrar sem precisar se cadastrar, use a conta de teste em http://localhost:3000/entrar:

| Campo | Valor |
|---|---|
| E-mail | `teste@example.com` |
| Senha | `Mercadinho@2026` |
| Nome | Teste Mercadinho |

- **Sempre existe no banco:** o backend confere a conta em toda subida
  ([`testUser.ts`](backend/src/database/testUser.ts)). Se ela for apagada, ou se o banco for zerado com
  `docker compose down -v`, é criada de novo. Se já existir, nada muda.
- **Não é uma conta real:** `example.com` é um domínio reservado para exemplos. É uma conta só para
  avaliação e não deve ser usada fora do ambiente local.

### Conta de administrador

Para acessar o painel em http://localhost:3000/admin (entre primeiro em http://localhost:3000/entrar):

| Campo | Valor |
|---|---|
| E-mail | `admin@example.com` |
| Senha | `Admin@Mercadinho2026` |

- **Também é garantida em toda subida**, como a conta de teste.
- **Não pode ser tomada:** se alguém se cadastrar pelo site com esse e-mail, na próxima subida a senha
  volta a ser a documentada, então ninguém vira admin escolhendo a própria senha.
- **Só para uso local.** Em produção, a senha do admin viria de uma variável de ambiente secreta, e
  não do README.

## Como rodar os testes

Os testes automatizados são do backend e também rodam pelo Docker:

```bash
docker compose run --rm --build backend-test
```

- Eles usam um banco separado, o `mercado_test`, criado automaticamente na primeira execução. O banco
  principal não é tocado.
- Como proteção, os testes se recusam a rodar se o nome do banco não terminar em `_test`, porque eles
  apagam os dados antes de cada caso.
- São 70 testes, divididos em sete arquivos:

| Arquivo | O que cobre |
|---|---|
| `tests/orders.test.ts` | **Compra com sucesso:** diminui o estoque, registra a compra e os itens, 0,10 + 0,20 = 0,30, usa o preço do banco e ignora o enviado pelo frontend. **Falta de estoque:** responde 409, a mensagem cita o produto e nada muda no banco (nem os itens que tinham estoque); produto esgotado; 10 compras simultâneas de um produto com estoque 3 resultam em exatamente 3 vendas. **Dados inválidos:** carrinho vazio, quantidade zero, negativa, decimal ou em texto, JSON malformado (400) e produto inexistente (404) |
| `tests/products.test.ts` | Listagem em ordem alfabética e busca por nome |
| `tests/history.test.ts` | Histórico em ordem, com itens, e o preço do momento da compra mantido mesmo se o produto mudar depois |
| `tests/auth.test.ts` | Cadastro (com e sem foto, e-mail repetido, 6 casos de dado inválido), senha guardada só como hash, login, logout, sessão inválida, o login com Google (sem Client ID e com token falso) e a conta de teste (criada uma vez só e funcionando no login), e o e-mail criptografado no banco (sem texto puro, hash de busca e login sem diferenciar maiúsculas) |
| `tests/shipping.test.ts` | Regras do frete (taxa, por km, frete grátis, área e prazo), cotação com endereço e mapa, CEP inválido ou inexistente, endereço fora do mapa, compra com entrega somando o frete, frete grátis a partir de R$ 150, retirada sem frete, recusa fora da área sem alterar nada e endereço salvo na conta |
| `tests/admin.test.ts` | Acesso ao painel (401 sem login, 403 para cliente), conta admin que não pode ser tomada, dashboard com pedidos atrasados (mais de 5 min), confirmação de pedido, cadastro e edição de produtos com validação, e regras do frete salvas passando a valer na compra |
| `tests/payments.test.ts` | Pix pago com previsão de retirada; cartão que guarda só bandeira e 4 dígitos (nunca o número nem o CVV); 4 casos de cartão inválido (400); cartão de recusa (402) sem alterar nada; forma de pagamento desconhecida; troco em dinheiro calculado sobre itens + frete; dinheiro insuficiente (422) sem alterar nada; dinheiro sem troco e cartão na entrega; `GET /api/orders/:id` |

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

### Rotas de conta (`/api/auth`)

| Método e caminho | Recebe | Devolve |
|---|---|---|
| `GET /api/auth/config` | nada | `200 { "googleClientId": "..." \| null }`, para a tela saber se mostra o botão do Google |
| `POST /api/auth/register` | `{ firstName, lastName, gender, email, password, avatar? }` | `201` com o usuário, e já deixa logado (cookie). `400` para dados inválidos, `409 EMAIL_IN_USE` |
| `POST /api/auth/login` | `{ email, password }` | `200` com o usuário e o cookie. `401 INVALID_CREDENTIALS` |
| `POST /api/auth/google` | `{ credential }` (ID token do botão do Google) | `200` com o usuário e o cookie. `401 INVALID_GOOGLE_TOKEN`, `503 GOOGLE_NOT_CONFIGURED` |
| `GET /api/auth/me` | cookie de sessão | `200` com o usuário, ou `401 NOT_AUTHENTICATED` |
| `POST /api/auth/logout` | cookie de sessão | `204`, e apaga a sessão |

- **`gender`** aceita `feminino`, `masculino`, `outro` ou `nao_informar`.
- **`avatar`** é opcional: uma imagem PNG, JPEG ou WebP em data URL.
- **O usuário devolvido** tem o formato
  `{ id, firstName, lastName, gender, email, avatarUrl, hasGoogle }`. A senha nunca é devolvida.

### Formato dos erros

Todo erro tem o mesmo formato: `{ "error": "mensagem para a pessoa", "code": "CODIGO", "details": ... }`.
O campo `details` é opcional. Rotas inexistentes respondem `404`, e erros inesperados respondem `500`
sem expor detalhes internos.

---

## O caminho de uma compra

1. **Tela** ([`CartDrawer.tsx`](frontend/src/components/CartDrawer.tsx)): ao clicar em "Finalizar compra",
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

**Visual de loja online.** O layout segue o que as pessoas já conhecem de lojas grandes:
- cabeçalho com busca, conta e ícone do carrinho;
- produtos em cartões, com preço em destaque e estoque com cores ("Só restam 3 unidades");
- ordenação e opção de ocultar esgotados;
- carrinho numa gaveta lateral.

A identidade é própria: verde-escuro e o nome "Mercadinho" em serifa itálica. As imagens dos produtos
são ilustrações em SVG desenhadas no código (pacote, garrafa, caixa de leite e bala), sem fotos de
terceiros. No celular os produtos ficam em 2 colunas.

**Imagem do backend com devDependencies.** A mesma imagem roda a API e os testes, o que deixa o
`docker compose` simples. Numa aplicação real eu separaria uma imagem enxuta de produção.

---

## Contas de usuário (extra)

Não é pedido no enunciado. Foi um extra para a loja parecer um site de vendas de verdade.

**O que tem:**
- **Cadastro** em `/cadastro`: nome, sobrenome, gênero (Feminino, Masculino, Outro ou Prefiro não
  informar), e-mail, senha (mínimo 8 caracteres) e foto de perfil opcional, com prévia antes de enviar.
- **Login** em `/entrar` com e-mail e senha.
- **Login com o Google**: um clique, sem a pessoa digitar nada. Na primeira vez, a conta é criada com
  nome, e-mail e foto do Google. Se já existia uma conta com o mesmo e-mail, ela passa a aceitar
  também o Google.
- No cabeçalho aparecem a foto (ou as iniciais) e "Olá, Nome", com um menu para o histórico e para sair.

**Como ativar o login com Google.** Ele precisa de um *Client ID* do Google, que cada pessoa cria na
própria conta. Sem ele, o resto do site funciona normalmente e o botão aparece desativado, com uma
explicação.

1. Em https://console.cloud.google.com/apis/credentials, crie uma credencial **ID do cliente OAuth**
   do tipo **Aplicativo da Web**, com a origem JavaScript autorizada `http://localhost:3000`.
2. Copie `.env.example` para `.env` na raiz e preencha `GOOGLE_CLIENT_ID=...`.
3. Rode `docker compose up -d` de novo.

**Decisões:**
- **Senha com `scrypt`**, que já vem no Node. Cada senha tem um *salt* aleatório próprio, e a
  comparação é feita em tempo constante. É um hash de mão única: nem quem tem acesso ao banco consegue
  descobrir a senha.
- **E-mail criptografado no banco** ([`cryptoService.ts`](backend/src/services/cryptoService.ts)).
  O banco não guarda o e-mail em texto. Ficam duas colunas:
  - `email_encrypted`: o e-mail cifrado com AES-256-GCM. Dá para decifrar com a chave para mostrar na
    tela da conta, e cada valor usa um IV aleatório, então o mesmo e-mail nunca gera o mesmo texto.
  - `email_hash`: um HMAC-SHA256 do e-mail, sempre igual para o mesmo e-mail. É por ele que o login
    acha a conta e que o banco impede dois cadastros com o mesmo e-mail (coluna `UNIQUE`).

  A chave vem de `DATA_ENCRYPTION_KEY` no `.env`. Vazia, usa uma chave de desenvolvimento, que serve
  só para uso local. Em produção, a chave seria longa, aleatória e secreta, e não pode ser trocada
  depois, porque os e-mails já salvos dependem dela. No código, `user.email` continua funcionando: é um
  campo virtual do Sequelize que cifra ao gravar e decifra ao ler.
- **Sessão em cookie `httpOnly`** com um token aleatório. O JavaScript da página não consegue ler o
  cookie, e no banco fica só o hash SHA-256 do token: quem visse o banco não conseguiria usar as
  sessões. Escolhi isso em vez de JWT porque assim o logout apaga a sessão de verdade.
- **Mesma mensagem** para e-mail inexistente e senha errada, para não revelar quais e-mails têm conta.
- **Google validado no backend**: o frontend só repassa o *ID token*. O backend confere a assinatura,
  se o token foi emitido para o nosso Client ID e se o e-mail é verificado.
- **Foto de perfil reduzida no navegador** (recorte quadrado, 256×256, JPEG) antes do envio, o que
  deixa cada foto com cerca de 20 a 40 KB. Ela é guardada no próprio banco como data URL, o que
  dispensa um serviço de arquivos para um projeto deste tamanho.
- **Gênero é opcional no banco**, porque o Google não informa. No cadastro pelo site ele é obrigatório,
  com a opção "Prefiro não informar".
- **As compras continuam sem dono.** Por enquanto, a conta só identifica quem está navegando; ligar
  cada compra ao usuário é o próximo passo natural.

---

## Frete e endereço (extra)

Também não é pedido no enunciado. No carrinho, a pessoa escolhe **Entregar** ou **Retirar na loja**.

**Na entrega:**
1. A pessoa digita o **CEP**, e a rua, o bairro e a cidade aparecem sozinhos.
2. Informa o número e, se quiser, o complemento, e clica em **Calcular frete**.
3. Aparecem o endereço completo, um **mapa com o pino** do local, a distância até a loja, o prazo
   estimado e o valor do frete. O total do carrinho passa a ser itens + frete.
4. Quem está logado pode marcar "Salvar como meu endereço": da próxima vez ele já vem preenchido.
5. Na compra, o endereço, a distância e o frete ficam guardados no pedido e aparecem no histórico.

**Regras do frete** (em [`shippingRules.ts`](backend/src/services/shippingRules.ts)):

| Regra | Valor |
|---|---|
| Taxa fixa | R$ 5,00 |
| Por km rodado | R$ 1,50 |
| Frete grátis | compras a partir de R$ 150,00 |
| Área de entrega | até 20 km da loja |
| Prazo | 20 min de separação + tempo do trajeto, arredondado de 5 em 5 min |

A loja fica, por padrão, na Praça da Sé (São Paulo). Dá para mudar com `STORE_LAT`, `STORE_LNG` e
`STORE_ADDRESS` no `.env`.

**De onde vêm os dados:**

| Etapa | Sem chave do Google (padrão) | Com `GOOGLE_MAPS_API_KEY` |
|---|---|---|
| CEP → endereço | ViaCEP (gratuito) | ViaCEP |
| Endereço → coordenadas | Nominatim / OpenStreetMap (gratuito) | Geocoding API do Google |
| Distância e tempo | Linha reta × 1,35, a 25 km/h | Routes API do Google (rota real pelas ruas) |
| Mapa na tela | OpenStreetMap | OpenStreetMap |

Para usar o Google Maps, crie uma chave no mesmo projeto do Google Cloud, ative a **Geocoding API**
e a **Routes API** e coloque `GOOGLE_MAPS_API_KEY=...` no `.env`. O Google exige uma conta de
faturamento no projeto. Para um projeto de teste, o uso fica dentro da cota gratuita mensal de cada
API. Se o Google falhar, o cálculo volta sozinho para a estimativa.

**Rotas:**

| Método e caminho | Recebe | Devolve |
|---|---|---|
| `GET /api/shipping/cep/:cep` | CEP com ou sem hífen | `200 { cep, street, neighborhood, city, state }`. `400` para CEP inválido, `404` para inexistente |
| `POST /api/shipping/quote` | `{ cep, number, complement? }` | `200` com `formattedAddress`, `location`, `store`, `distanceMeters`, `etaMinutes`, `deliverable`, `feeCents`, `freeShippingFromCents` e `source`. `422 ADDRESS_NOT_FOUND` se o endereço não aparece no mapa |
| `GET /api/shipping/rules` | nada | as regras da tabela acima |
| `PUT /api/auth/address` | `{ cep, number, complement? }` (logado) | `200` com o usuário e o `address` salvo. `401` sem login |
| `POST /api/orders` | agora aceita também `delivery: { cep, number, complement? }` | o pedido ganha `itemsSubtotalCents`, `shippingCents` e `delivery { type, address, distanceMeters }`. `422 OUT_OF_DELIVERY_AREA` se passar de 20 km |

**Decisões:**
- **O frete é recalculado no backend na hora da compra.** O valor mostrado no carrinho é só uma
  prévia; o pedido usa o cálculo do servidor e o subtotal real do banco (inclusive para decidir o
  frete grátis).
- **O cálculo do frete acontece fora da transação.** Ele consulta serviços externos, então é feito
  antes de travar o estoque: as linhas de produto nunca ficam travadas esperando a internet. Se o
  endereço estiver fora da área, a compra é recusada sem mexer em nada.
- **Sem endereço, é retirada na loja** (frete 0). Assim as compras que não mandam `delivery`
  continuam funcionando igual.
- **O endereço em texto é guardado no pedido**, como o nome e o preço dos produtos: se a pessoa mudar
  o endereço salvo depois, o histórico continua mostrando para onde aquela compra foi.
- **Os testes não usam a internet.** O CEP e o mapa são substituídos por respostas fixas
  (`vi.mock`), e a distância usa a estimativa, que é previsível.
- **As regras do frete ficam no banco** (tabela `shipping_settings`, editável no painel). Sem nada
  salvo, valem as padrão da tabela acima.

---

## Painel do administrador (extra)

Em http://localhost:3000/admin, logado com a [conta de administrador](#conta-de-administrador). Quem
é admin vê um botão **Painel** no cabeçalho. Para os outros usuários, o painel mostra "acesso
restrito", e a API responde `401` sem login e `403` para cliente.

**Abas:**
- **Visão geral (dashboard):**
  - pedidos e faturamento de hoje (no horário de Brasília);
  - pedidos aguardando confirmação e os que precisam de atenção;
  - total de pedidos, faturamento total e ticket médio;
  - produtos esgotados e lista de estoque baixo (até 5 unidades).
- **Pedidos:** cada pedido novo mostra um cronômetro de **5 minutos** ("Confirme em 4:32") e o botão
  **Confirmar pedido**. Passados os 5 minutos sem confirmação, o pedido fica vermelho com
  **"Precisa de atenção · atrasado 1:29"**, toca um alerta sonoro, aparece um aviso no canto da tela
  e um banner no dashboard. Ao confirmar, os avisos somem. Dá para filtrar entre "Aguardando" e
  "Todos".
- **Produtos:** cadastrar produto (nome, preço em reais, estoque) e editar nome, preço e estoque dos
  existentes.
- **Frete:** taxa fixa, valor por km, frete grátis a partir de, raio de entrega (km) e tempo de
  separação, com um exemplo ao vivo ("entrega a 5 km custa R$ 12,50").

**Pedido novo:** o painel consulta a API a cada 5 segundos. Quando aparece um pedido que não existia,
**toca um sino** ("ding-dong") e surge uma notificação com **um sino balançando**: "Novo pedido
chegou! Pedido Nº 0007 · R$ 66,25 · entrega", com o botão **Ver pedido**. O som não usa arquivo de
áudio: é gerado no navegador com a Web Audio API.

> O navegador só toca som depois de um clique na página. Por isso o painel tem o botão **Ativar som
> dos pedidos**, que precisa ser clicado uma vez a cada vez que o painel é aberto.

**Rotas** (todas exigem a sessão de um admin):

| Método e caminho | Recebe | Devolve |
|---|---|---|
| `GET /api/admin/dashboard` | nada | `{ orders: { total, today, pending, overdue }, revenue: { totalCents, todayCents }, products: { total, outOfStock, lowStock }, ackDeadlineMinutes }` |
| `GET /api/admin/orders` | nada | todos os pedidos, com `acknowledgedAt` (`null` = novo) |
| `POST /api/admin/orders/:id/acknowledge` | nada | o pedido com `acknowledgedAt` preenchido. Confirmar de novo não muda a data. `404` se não existe |
| `POST /api/admin/products` | `{ name, priceCents, stock }` | `201` com o produto. `400` para dados inválidos |
| `PATCH /api/admin/products/:id` | `{ name?, priceCents?, stock? }` | o produto atualizado. `400` ou `404` |
| `GET /api/admin/shipping-rules` | nada | as regras do frete |
| `PUT /api/admin/shipping-rules` | `{ baseFeeCents, perKmCents, freeShippingFromCents, maxDistanceMeters, preparationMinutes }` | as regras salvas. `400` para negativos ou não inteiros |

**Decisões:**
- **Polling a cada 5 s em vez de WebSocket.** É simples, funciona atrás de qualquer proxy e é fácil
  de explicar. Para muitas lojas e admins ao mesmo tempo, eu trocaria por Server-Sent Events.
- **O cronômetro conta a partir da data do pedido no servidor**, não de quando o painel abriu. Por
  isso um pedido que chegou com o painel fechado já aparece atrasado ao abrir.
- **Os pedidos antigos foram marcados como confirmados na migração**, para não aparecerem todos como
  atrasados no primeiro acesso ao painel.
- **Preço digitado em reais é convertido para centavos sem ponto flutuante**
  ([`money.ts`](frontend/src/lib/money.ts)): "6,49" vira 649 por manipulação de texto, não por
  `6.49 * 100`.

---

## Pagamento e tela do pedido (extra)

**É uma simulação: nenhum valor é cobrado e nenhum dado de cartão de verdade deve ser usado.**

No carrinho, depois da entrega, a pessoa escolhe como pagar:

| Quando | Formas |
|---|---|
| **Pagar agora** | **Pix:** abre uma tela com QR Code, "copia e cola" e o botão "Simular pagamento confirmado". **Crédito** ou **débito no site:** número, nome, validade e CVV |
| **Pagar na entrega/retirada** | **Crédito** ou **débito** na maquininha, ou **dinheiro**. No dinheiro, "Preciso de troco" pede "Troco para quanto?" e mostra o troco na hora |

**Cartões de teste:**

| Número | Resultado |
|---|---|
| `4111 1111 1111 1111` | aprovado |
| `4000 0000 0000 0002` | recusado ("Pagamento recusado pela operadora"), e nada é gravado |

Use qualquer validade futura e qualquer CVV.

**Depois de pagar**, a pessoa vai para a tela **`/pedido/:id`**, que mostra:
- **a previsão:** "Pagamento aprovado!" ou "Pedido confirmado!", com a **previsão de chegada** (por
  exemplo, 04:08, "em cerca de 30 min · entre 04:03 e 04:18") ou, na retirada, a hora em que o pedido
  fica pronto;
- **as etapas estimadas:** pedido recebido → separando os produtos → saiu para entrega → entregue;
- **o resumo:** pagamento, endereço, itens, frete, total e troco.

A forma de pagamento também aparece no histórico e no painel do admin. Para "dinheiro na entrega", o
painel mostra o troco que o entregador precisa levar.

**Regras no backend:**
- **O troco é calculado no backend**, sobre o total real (itens + frete). Se o dinheiro informado for
  menor que o total, a resposta é `422 INSUFFICIENT_CASH` e a compra inteira é desfeita.
- **O cartão é validado no backend:** algoritmo de Luhn, validade não vencida e CVV com 3 ou 4 dígitos.
  Dado inválido vira `400`. O banco **guarda só a bandeira e os 4 últimos dígitos**; o número completo e
  o CVV nunca são gravados.
- **O cartão de recusa responde `402 PAYMENT_DECLINED`** antes de qualquer coisa ser gravada, seguindo
  a mesma regra de tudo ou nada da compra.
- **A previsão fica salva no pedido** (`estimated_ready_at`). Na entrega, ela vem da separação mais o
  trajeto; na retirada, só da separação.

**Rotas:**

| Método e caminho | Recebe | Devolve |
|---|---|---|
| `POST /api/orders` | agora aceita também `payment: { method, card?: { number, holder, expiry, cvv }, cashGivenCents? }`. `method` é `pix`, `credito`, `debito`, `entrega_credito`, `entrega_debito` ou `entrega_dinheiro` | o pedido ganha `payment { method, status, cardBrand, cardLast4, cashGivenCents, changeCents }` e `estimatedReadyAt`. `400` para dados inválidos, `402` para cartão recusado, `422` para dinheiro insuficiente |
| `GET /api/orders/:id` | id do pedido | o pedido completo (tela de acompanhamento). `404` se não existe |

**Decisões:**
- **O QR Code do Pix é de propósito inválido para bancos.** Um Pix de verdade segue o padrão BR Code,
  com uma chave e um dígito verificador. Se eu gerasse um QR nesse formato com uma chave inventada, um
  app de banco poderia tentar pagar essa chave. Por isso o QR carrega só o texto "SIMULACAO PIX…
  NAO PAGUE", que qualquer banco recusa.
- **No Pix, o pedido só é criado quando o pagamento é "confirmado"**, para não segurar estoque de um
  Pix que ninguém pagou.
- **`payment` é opcional na API**, para as compras do enunciado (só `items`) continuarem funcionando
  igual. A tela sempre envia a forma de pagamento.

---

## O que ficou faltando / o que faria com mais tempo

- **Pagamento de verdade** com um gateway (Mercado Pago, Stripe, Pagar.me): o cartão seria digitado
  num campo do próprio gateway e o site nunca veria o número; o Pix viria com BR Code real e
  confirmação por webhook.
- **Paginação** na lista de produtos e no histórico. Hoje as duas rotas devolvem tudo.
- **Tela de administração** para cadastrar e editar produtos.
- **Testes no frontend**, principalmente do `cartSlice` (limite de estoque, sincronização) e do fluxo
  de finalizar compra.
- **Proteção contra compra duplicada**, com uma chave de idempotência no `POST /api/orders`. Hoje o
  botão fica desativado durante o envio, mas um retry de rede poderia gerar duas compras.
- **Ligar as compras ao usuário logado**, para que cada pessoa veja só o próprio histórico, além de
  "esqueci minha senha", edição do perfil e limite de tentativas de login.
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
  no meio do caminho, compra confirmada, histórico e layout no celular. Nas contas: cadastro com foto,
  sessão mantida ao recarregar a página, senha errada, login, logout e o botão do Google desativado
  sem Client ID. O login com Google de ponta a ponta depende de um Client ID real e não foi testado
  com uma conta Google.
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
│   │   ├── models/             # Product, Order, OrderItem, User, Session e associações
│   │   ├── routes/             # /api/products, /api/orders e /api/auth
│   │   ├── services/           # regras de negócio (compra em orderService.ts; contas em authService.ts)
│   │   ├── validation/         # validação dos corpos de compra e de cadastro/login
│   │   ├── errors/ e middlewares/
│   └── tests/                  # Vitest + Supertest
└── frontend/
    └── src/
        ├── app/                # páginas: / (loja), /historico, /entrar e /cadastro
        ├── components/         # Header, ProductCard, CartDrawer, OrderHistory, auth/...
        ├── store/              # Redux Toolkit: carrinho, produtos, conta e interface
        └── lib/                # cliente da API, formatação, foto de perfil e tema do MUI
```
