// Worker Mercados Tempo Real — B&K / LinkeAqui
// Proxy + cache curto entre a gestão (GitHub Pages) e a API pública do Atacadão (VTEX).
//
// Como implantar (Cloudflare):
// 1. Workers & Pages -> Create -> Worker -> nome: mercados-tempo-real
// 2. Cole este arquivo inteiro no editor e clique em Deploy.
// 3. Copie a URL do Worker (ex.: https://mercados-tempo-real.SEU-USUARIO.workers.dev)
//    e cole na aba Mercados da gestão, no campo "URL do Worker" (fica salva no aparelho),
//    ou fixe em js/loja.js -> mercadosWorkerUrl.
// Opcional: rota própria, ex.: mercados.linkeaqui.com.br/* -> este Worker.
//
// Endpoints:
//   GET /?q=leite+condensado&cep=60010000   busca ao vivo de um termo
//   GET /prateleira?cep=60010000            termos fixos de confeitaria
// Resposta: { consultadoEm, cep, filiais:[...], produtos:[{mercado,filial,produto,marca,
//   peso,preco,precoAtacado,foto,url,consultadoEm,categoria,fonte,tempoReal}] }
//
// Regra dura de foto: foto, nome, marca, peso e preço saem do MESMO registro da API
// (items[0] do produto). Sem foto própria no registro = produto fora da prateleira.
// Nada de foto genérica, de outro produto ou gerada.

const CACHE_SEGUNDOS = 20 * 60; // 20 min: tempo real sem martelar a API da rede
const CEP_PADRAO = "60010000"; // Centro de Fortaleza/CE (região das filiais da capital)

const TERMOS = [
  { q: "leite condensado", categoria: "Açúcares e leite condensado", deve: ["leite", "condensado"], fora: ["pudim", "bolo", "mistura"] },
  { q: "creme de leite", categoria: "Leites, cremes e chantilly", deve: ["creme", "leite"], fora: ["bolo", "pudim"] },
  { q: "chantilly", categoria: "Leites, cremes e chantilly", deve: ["chantilly"], fora: ["sobremesa"] },
  { q: "cobertura chocolate", categoria: "Chocolates e coberturas", deve: ["cobertura", "chocolate"], fora: ["bolo", "pudim", "sorvete", "achocolatado", "biscoito", "proteina"] },
  { q: "açúcar cristal", categoria: "Açúcares e leite condensado", deve: ["acucar"], fora: ["mascavo", "sache", "minissache"] },
  { q: "farinha de trigo", categoria: "Farinhas e bases", deve: ["farinha", "trigo"], fora: [] },
  { q: "manteiga", categoria: "Manteiga e margarina", deve: ["manteiga"], fora: ["biscoito", "bolacha"] },
  { q: "ovos", categoria: "Ovos e fermentos", deve: ["ovo"], fora: ["chocolate", "pascoa"] },
  { q: "pasta americana", categoria: "Confeitos, granulado e pasta americana", deve: ["pasta", "americana"], fora: [] },
];

const norm = (s) => (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const pesoDe = (nome) => {
  const m = (nome || "").match(/(\d+(?:[.,]\d+)?)\s*(kg|g|ml|l|unidades|un)\b/i);
  return m ? m[1].replace(".", ",") + m[2].toLowerCase() : "";
};

async function buscarJson(url) {
  const r = await fetch(url, {
    headers: { "Accept": "application/json", "User-Agent": "Mozilla/5.0 (compatible; LinkeAquiMercados/1.0)" },
  });
  if (r.status === 403 || r.status === 429) throw new Error("rede bloqueou (" + r.status + ") — parar e tentar depois");
  if (!r.ok) throw new Error("API respondeu " + r.status);
  return r.json();
}

// Filiais da região do CEP (VTEX regions). Em Fortaleza retornou:
// Fortaleza BR116, Fortaleza Fatima, Fortaleza Aeroporto, Fortaleza Papicu.
async function regiaoDoCep(cep) {
  const dados = await buscarJson(
    "https://new.atacadao.com.br/api/checkout/pub/regions?country=BRA&postalCode=" + cep
  );
  const regiao = Array.isArray(dados) ? dados[0] : null;
  if (!regiao) return { regionId: "", filiais: [] };
  return { regionId: regiao.id, filiais: (regiao.sellers || []).map((s) => s.name) };
}

function normalizar(p, termo, filiais, consultadoEm) {
  const item = (p.items || [])[0];
  if (!item) return null;
  const foto = item.images && item.images[0] && item.images[0].imageUrl;
  const preco = p.priceRange && p.priceRange.sellingPrice && p.priceRange.sellingPrice.lowPrice;
  const nome = p.productName || "";
  const marca = p.brand || "";
  // Conferência foto x produto (mesmo registro):
  // - foto precisa existir no items[0] deste produto e vir do CDN da própria loja;
  // - marca do registro precisa aparecer no nome do registro;
  // - nome precisa conter os termos buscados e nenhum termo de exclusão.
  if (!foto || !/vtex(assets\.com|img\.com\.br)/.test(foto)) return null;
  if (!(preco > 0)) return null;
  const n = norm(nome);
  if (marca && !n.includes(norm(marca).split(" ")[0])) return null;
  if (termo.deve.some((t) => !n.includes(t))) return null;
  if (termo.fora.some((t) => n.includes(t))) return null;
  return {
    id: "atacadao-" + p.productId,
    mercado: "Atacadão",
    filial: filiais.length ? "Fortaleza (" + filiais.join(", ") + ")" : "Fortaleza",
    produto: nome,
    nome: nome,
    marca: marca,
    peso: pesoDe(nome),
    preco: preco,
    precoAtacado: null, // a API pública não expôs preço por quantidade neste registro
    foto: foto,
    url: "https://new.atacadao.com.br" + (p.link || "/" + p.linkText + "/p"),
    categoria: termo.categoria,
    fonte: "Atacadão online (tempo real)",
    tempoReal: true,
    consultadoEm: consultadoEm,
    validade: consultadoEm.slice(0, 10),
  };
}

async function consultarTermo(termo, regionId, filiais, consultadoEm) {
  const url = "https://new.atacadao.com.br/api/io/_v/api/intelligent-search/product_search"
    + "?query=" + encodeURIComponent(termo.q) + "&count=12"
    + (regionId ? "&regionId=" + encodeURIComponent(regionId) : "");
  const dados = await buscarJson(url);
  return (dados.products || [])
    .map((p) => normalizar(p, termo, filiais, consultadoEm))
    .filter(Boolean)
    .slice(0, 8);
}

export async function coletar(cep, termoLivre) {
  const consultadoEm = new Date().toISOString();
  const { regionId, filiais } = await regiaoDoCep(cep);
  const termos = termoLivre
    ? [{ q: termoLivre, categoria: "Busca ao vivo", deve: norm(termoLivre).split(/\s+/).filter((t) => t.length > 2), fora: [] }]
    : TERMOS;
  const produtos = [];
  const vistos = new Set();
  for (const termo of termos) {
    const achados = await consultarTermo(termo, regionId, filiais, consultadoEm);
    for (const p of achados) {
      if (!vistos.has(p.id)) { vistos.add(p.id); produtos.push(p); }
    }
    // consultas espaçadas: 1 termo por vez, sem varredura agressiva
    if (termos.length > 1) await new Promise((r) => setTimeout(r, 600));
  }
  return { consultadoEm, cep, filiais, produtos };
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Content-Type": "application/json; charset=utf-8",
    };
    if (request.method === "OPTIONS") return new Response(null, { headers: cors });
    if (request.method !== "GET") return new Response(JSON.stringify({ erro: "só GET" }), { status: 405, headers: cors });

    const cep = (url.searchParams.get("cep") || CEP_PADRAO).replace(/\D/g, "");
    const q = url.pathname === "/prateleira" ? "" : (url.searchParams.get("q") || "");
    const chaveCache = new Request(url.origin + url.pathname + "?cep=" + cep + "&q=" + encodeURIComponent(q));

    const cache = caches.default;
    const guardado = await cache.match(chaveCache);
    if (guardado) return guardado;

    try {
      const dados = await coletar(cep, q);
      const resposta = new Response(JSON.stringify(dados), {
        headers: { ...cors, "Cache-Control": "public, max-age=" + CACHE_SEGUNDOS },
      });
      ctx.waitUntil(cache.put(chaveCache, resposta.clone()));
      return resposta;
    } catch (e) {
      return new Response(JSON.stringify({ erro: String(e && e.message || e), produtos: [] }), { status: 502, headers: cors });
    }
  },
};
