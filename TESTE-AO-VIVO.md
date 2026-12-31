# Teste ao vivo — Mercados tempo real (31/12/2026, ~13h27 Fortaleza)

## Atacadão — RESPONDEU ao vivo ✅
API pública VTEX/FastStore da loja online, sem login:
- Filiais da região: `GET https://new.atacadao.com.br/api/checkout/pub/regions?country=BRA&postalCode=60010000`
  → Fortaleza BR116 (`atacadaobr304`), Fortaleza Fatima (`atacadaobr619`),
    Fortaleza Aeroporto (`atacadaobr80`), Fortaleza Papicu (`atacadaobr840`)
- Busca: `GET https://new.atacadao.com.br/api/io/_v/api/intelligent-search/product_search?query=<termo>&count=12&regionId=<id da região>`
  → preço regional em `priceRange.sellingPrice.lowPrice` (null = sem preço/disponibilidade
    na região → produto fora da prateleira, nunca com preço inventado).

Coletor rodado localmente (mesmo código do Worker): **16 produtos reais** com foto+preço:
leite condensado Italac 395g R$ 7,50 · Piracanjuba Seleção 395g R$ 8,50 · Itambé 395g R$ 6,99;
creme de leite Piracanjuba 1,030kg R$ 23,90 · Italac 1,030kg R$ 20,90;
chantilly Fleischmann 500ml R$ 15,90 · Amélia Supreme 1L R$ 26,90;
cobertura Harald meio amargo 1,010kg R$ 30,90 · Mavalério Blend 1,01kg R$ 31,90;
manteigas Président/Itambé R$ 8,99–23,90 (6 itens); ovo branco Bulnez 20un R$ 9,90.
Açúcar, farinha de trigo e pasta americana: **0 com preço regional** na consulta
(existiam no catálogo, mas `lowPrice` null p/ a região) → fora da prateleira ao vivo;
continuam valendo encarte/manual. Preço de atacado por quantidade: a API pública não
expôs nos registros consultados → campo `precoAtacado: null`, sem inventar.

## Conferência foto = produto (regra do Tony)
- Foto, nome, marca, peso e preço saem do **mesmo registro** da API (`items[0]`).
- Filtros no Worker: foto precisa existir no registro e vir do CDN da loja
  (vtexassets/vteximg); marca do registro precisa aparecer no nome; nome precisa
  conter o termo buscado; exclusões de irrelevantes (pudim, sobremesa, proteína…).
- Conferência visual de amostra (6 fotos baixadas dos registros retornados):
  Italac Integral 395g, Itambé Semidesnatado 395g, Piracanjuba creme de leite
  1,030kg, Fleischmann Chantilly 500ml, Harald Confeiteiro meio amargo 1,010kg e
  Bulnez ovo branco 20un — **todas batendo nome+marca+peso da embalagem**.
- Sem foto própria ou foto duvidosa = fora da prateleira. Nada de foto genérica/gerada.

## Outras redes — não responderam ao vivo (ficam encarte/manual)
- Carrefour: API respondeu **403** → parei nela, sem insistir.
- Assaí: sem loja online própria consultável (compra via apps parceiros Rappi/Uber;
  Meu Assaí é ofertas/clube) → encarte.
- Mix Mateus/Grupo Mateus: compra pelo app Mateus Mais, sem API web pública → encarte.
- Mercadinhos São Luiz: app (Mercadapp), sem API web pública → encarte/manual.
- Cometa, Center Box, Guará: site institucional/encarte, sem catálogo API → encarte.
- Pão de Açúcar: site não respondeu à consulta da API de catálogo → encarte/manual.

## Arquitetura entregue
Gestão (GitHub Pages) → Cloudflare Worker `worker-mercados.js` (proxy + cache 20 min,
consultas espaçadas, 1 termo por vez) → API Atacadão. JSON normalizado:
`{mercado, filial, produto, marca, peso, preco, precoAtacado, foto, url, consultadoEm}`.
Sem Worker configurado ou com Worker fora do ar, a gestão mostra os preços de
encarte atuais e avisa na tela — fallback honesto, sem travar.

## Testes feitos
- `node --check` em worker/app/loja: OK.
- Coletor executado de verdade: 16 produtos reais (acima).
- Gestão renderizada em Chromium headless com Worker simulado servindo a coleta real:
  16 cards com selo TEMPO REAL, preço e foto do registro.

## Falta pra valer no ar
1. Tony implantar o Worker no Cloudflare (passo a passo no topo do worker-mercados.js).
2. Colar a URL do Worker na aba Mercados (ou fixar em js/loja.js) e subir a gestão.
3. Opcional: rota mercados.linkeaqui.com.br pro Worker; novas redes só se abrirem API.
