# Gestão Confeitaria — B&K Doces e Salgados

Gestão reutilizável para confeitarias. Para outra loja, troque só `js/loja.js` (nome, slogan, cores, catálogo inicial).

## Subir no GitHub
1. Crie um repositório novo (ex.: `gestao-confeitaria-bk`).
2. Descompacte o zip e arraste `index.html` + pastas `css` e `js` para o repositório.
3. Settings → Pages → Branch `main`, pasta `/ (root)` → Save.

## Aba Mercados — verdade dos dados
- Só entra produto com foto e preço reais de fonte pública de Fortaleza, com rede, fonte e validade no card.
- Coleta inicial em 31/12/2026 via Mercado Mais Barato (encartes públicos das redes).
- Preço vencido sai da prateleira sozinho. Item sem preço fica fora.
- Chantilly e pasta americana: sem preço público confirmado em Fortaleza na coleta — aparecem vazios com cadastro manual e canal oficial da Comercial MAB, sem inventar preço.
- Atualização diária automática ainda não existe neste pacote estático: a coleta é o arquivo `js/mercados.js`; a dona pode cadastrar preço manualmente (com foto) na própria tela.

## Mercados em TEMPO REAL (novo)
- `worker-mercados.js`: Cloudflare Worker (proxy + cache 20 min) que consulta a API
  pública do Atacadão Fortaleza na hora. Passo a passo de implantação no topo do arquivo.
- Na aba Mercados, cole a URL do Worker e clique em Conectar (fica salva no aparelho),
  ou fixe em `js/loja.js` -> `mercadosWorkerUrl`. Botão "Atualizar ao vivo" reconsulta;
  buscar um produto também consulta ao vivo.
- Sem Worker (ou Worker fora do ar): a prateleira volta pros preços de encarte e avisa.
- Foto sempre do mesmo registro do produto na API — sem foto própria, item fora.
- Evidência do teste real e das redes que não responderam: `TESTE-AO-VIVO.md`.
