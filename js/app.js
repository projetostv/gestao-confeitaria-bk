const $=s=>document.querySelector(s);
const dinheiro=v=>v.toLocaleString("pt-BR",{style:"currency",currency:"BRL"});
const hoje=new Date(); hoje.setHours(0,0,0,0);
const norm=s=>s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
const ler=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const gravar=(k,v)=>{localStorage.setItem(k,JSON.stringify(v));try{if(sb&&CHAVES_SYNC.includes(k))salvarNoBanco()}catch(e){}};
let carrinho=ler("bk-carrinho",{}), manual=ler("bk-manual",[]),
    catalogo=ler("bk-catalogo",LOJA.catalogoInicial), pedidos=ler("bk-pedidos",[]),
    caixa=ler("bk-caixa",[]), receitas=ler("bk-receitas",[]), promos=ler("bk-promos",[]);
if(catalogo.length&&catalogo.every(x=>!x.preco)){catalogo=LOJA.catalogoInicial;gravar("bk-catalogo",catalogo)}
let catLoja="Tudo";
let aba="Início", busca="", mercadoSel="Todos", catSel="Tudo de confeitaria",
    filtros={promo:false,ordem:"menor"}, limite=24;
let aoVivo=[], aoVivoInfo=null, aoVivoErro="", carregandoAoVivo=false, jaBuscouAoVivo=false;
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const workerUrl=()=>(ler("bk-worker-url","")||LOJA.mercadosWorkerUrl||"").replace(/\/$/,"");
const ICO={
"Início":'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l9 8h-3v9h-4v-6H10v6H6v-9H3z"/></svg>',
"Catálogo":'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/></svg>',
"Pedidos":'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6v3H9zM7 5H5v16h14V5h-2v2H7zm2 6h6v2H9zm0 4h6v2H9z"/></svg>',
"Caixa":'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 7a2 2 0 0 1 2-2h13v3H5v8h16v4H5a2 2 0 0 1-2-2zm14 5a1.8 1.8 0 1 0 0 3.6A1.8 1.8 0 0 0 17 12z"/></svg>',
"Receitas":'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h13v18H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2zm3 4v2h7V7zm0 4v2h7v-2z"/></svg>',
"Promoções":'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h8l10 10-8 8L3 11zm4.5 3A1.8 1.8 0 1 0 7.5 9.6 1.8 1.8 0 0 0 7.5 6z"/></svg>',
"Mercados":'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 10V21h16V10l-1.2-6H5.2zm3 2h10v2H7zm0 4h10v2H7zM4 8h16l-1-4H5z"/></svg>',
"Carrinho":'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 3h3l2.4 12h10.2L21 7H7.1L6.4 3zm6 15a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm9 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/></svg>',
"Análise":'<svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20V10h4v10zm6 0V4h4v16zm6 0v-7h4v7z"/></svg>'};
const ABAS=["Início","Catálogo","Pedidos","Caixa","Receitas","Promoções","Mercados","Carrinho","Análise"];
$("#lojaNome").textContent=LOJA.nome; $("#lojaSlogan").textContent=LOJA.slogan;
document.title="Gestão · "+LOJA.nome;
function produtosValidos(){
  return [...aoVivo,...MERCADOS,...manual].filter(p=>p.foto&&p.preco>0&&(p.tempoReal||new Date(p.validade+"T23:59:59")>=hoje));
}
async function buscarAoVivo(termo){
  const base=workerUrl();
  if(!base){aoVivoErro="Worker de tempo real não configurado — mostrando preços de encarte.";return}
  carregandoAoVivo=true; aoVivoErro=""; if(aba==="Mercados")render();
  try{
    const cep=LOJA.mercadosCep||"60010000";
    const url=base+(termo?"/?q="+encodeURIComponent(termo)+"&cep="+cep:"/prateleira?cep="+cep);
    const r=await fetch(url);
    const d=await r.json();
    if(!r.ok||d.erro)throw new Error(d.erro||("Worker respondeu "+r.status));
    const novos=(d.produtos||[]).filter(p=>p.foto&&p.preco>0);
    if(termo){const ids=new Set(aoVivo.map(p=>p.id));aoVivo=[...aoVivo,...novos.filter(p=>!ids.has(p.id))]}
    else aoVivo=novos;
    aoVivoInfo={consultadoEm:d.consultadoEm,filiais:d.filiais||[],total:aoVivo.length};
  }catch(e){aoVivoErro="Tempo real indisponível ("+e.message+") — mostrando preços de encarte."}
  carregandoAoVivo=false; if(aba==="Mercados")render();
}
window.atualizarAoVivo=()=>buscarAoVivo("");
let jaBuscouJornais=false;
async function buscarJornais(){
  const base=workerUrl(); if(!base) return;
  try{
    const r=await fetch(base+"/jornais"); if(!r.ok) return;
    const d=await r.json();
    if(d.itens&&d.itens.length){
      window.MERCADOS=window.MERCADOS.filter(p=>!p.id.startsWith("j-")).concat(d.itens);
      if(d.atualizadoEm) window.MERCADOS_ATUALIZADO=d.atualizadoEm;
      if(aba==="Mercados")render();
    }
  }catch(e){}
}
window.salvarWorker=()=>{
  const v=$("#workerUrl").value.trim().replace(/\/$/,"");
  gravar("bk-worker-url",v); jaBuscouAoVivo=true; buscarAoVivo("");
};
function nav(){const q=Object.values(carrinho).reduce((a,b)=>a+b,0);
$("#nav").innerHTML=ABAS.map(n=>`<button class="${aba===n?"ativo":""}" onclick="ir('${n}')">${ICO[n]}<span>${n}</span>${n==="Carrinho"&&q?`<span class="nav-badge">${q}</span>`:""}</button>`).join("");}
window.ir=n=>{aba=n;location.hash=norm(n);render();window.scrollTo(0,0)};
function barra(){
  const itens=Object.entries(carrinho); const q=itens.reduce((a,[,v])=>a+v,0);
  const total=itens.reduce((a,[id,v])=>{const p=produtosValidos().find(x=>x.id===id);return a+(p?p.preco*v:0)},0);
  const b=$("#barraPedido");
  if(!q||aba==="Carrinho"){b.hidden=true;return}
  b.hidden=false;
  b.innerHTML=`<span>${q} item(ns) · <b>${dinheiro(total)}</b></span><button class="btn" onclick="ir('Carrinho')">Ver carrinho</button>`;
}
function qtdBtn(p){
  const q=carrinho[p.id]||0;
  return q?`<div class="qtd"><button onclick="mudar('${p.id}',-1)">−</button><b>${q}</b><button onclick="mudar('${p.id}',1)">+</button></div>`
          :`<button class="btn" style="width:100%" onclick="mudar('${p.id}',1)">Adicionar</button>`;
}
window.mudar=(id,d)=>{carrinho[id]=(carrinho[id]||0)+d;if(carrinho[id]<=0)delete carrinho[id];gravar("bk-carrinho",carrinho);render()};
function cardProduto(p,menor){
  const quando=p.tempoReal
    ? `consultado ao vivo em ${new Date(p.consultadoEm).toLocaleString("pt-BR")} · ${esc(p.filial||"")}`
    : `preço conferido em ${MERCADOS_ATUALIZADO} · válido até ${p.validade.split("-").reverse().join("/")}`;
  return `<article class="card">${p.tempoReal?'<span class="selo vivo">TEMPO REAL</span>':""}${menor?'<span class="selo">MAIS BARATO AQUI</span>':""}
  ${p.recorte?`<div class="foto-recorte" role="img" aria-label="${esc(p.nome)}" style="background-image:url('${esc(p.recorte.url)}');background-position:${p.recorte.x}% ${p.recorte.y}%"></div>`:`<img loading="lazy" src="${esc(p.foto)}" alt="${esc(p.nome)}">`}
  <h3>${esc(p.nome)}</h3><p class="fonte">${esc(p.mercado)} · ${esc(p.fonte)}<br>${quando} · <a href="${esc(p.url)}" target="_blank" rel="noopener">abrir na fonte</a></p>
  <p class="preco">${dinheiro(p.preco)}</p>${p.precoAtacado?`<p class="fonte">${esc(p.atacadoNota||"atacado")}: ${dinheiro(p.precoAtacado)}</p>`:""}${qtdBtn(p)}</article>`;
}
function telaMercados(){
  if(!jaBuscouAoVivo){jaBuscouAoVivo=true;if(workerUrl())buscarAoVivo("")}
  if(!jaBuscouJornais){jaBuscouJornais=true;buscarJornais()}
  let ps=produtosValidos();
  const mercados=[...new Set(ps.map(p=>p.mercado))];
  let lista=ps.filter(p=>(mercadoSel==="Todos"||p.mercado===mercadoSel)
    &&(catSel==="Tudo de confeitaria"||p.categoria===catSel)
    &&(!busca||norm(p.nome+" "+p.mercado).includes(norm(busca))));
  lista.sort((a,b)=>filtros.ordem==="nome"?a.nome.localeCompare(b.nome):a.preco-b.preco);
  const menorPorNome={}; ps.forEach(p=>{if(!menorPorNome[p.nome]||p.preco<menorPorNome[p.nome])menorPorNome[p.nome]=p.preco});
  const ativos=(filtros.promo?1:0)+(filtros.ordem!=="menor"?1:0);
  const iniciais=m=>m.split(" ").filter(Boolean).slice(0,2).map(x=>x[0]).join("").toUpperCase();
  const CORES_MERC={"Atacadão":"#e30613","Assaí Atacadista":"#f26522","Rede Uniforça":"#7b2d8b","Mix Mateus":"#0057a8","Supermercado Guará":"#009444","Supermercado Cometa":"#d81b6f","Center Box":"#f5a800"};
  const corMerc=m=>CORES_MERC[m]||"#17110e";
  $("#conteudo").innerHTML=`<div class="mercados">
  <div class="merc-cab"><span class="merc-ico">${ICO["Mercados"]}</span><div><h2>Mercados</h2>
  <p class="sub">${ps.length} produtos de confeitaria com preço real, separados por supermercado · atualizado em ${MERCADOS_ATUALIZADO}. Todo card tem foto, preço, rede e fonte — nenhum item sem preço nem com foto de outro produto.</p></div></div>
  <div class="busca merc-busca"><input id="busca" placeholder="Buscar produto de confeitaria…" value="${busca}">
  <button class="btn" onclick="buscar()">Buscar</button>
  <button class="btn sec" onclick="abrirFiltros()"><svg class="ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9v3H4zM17 7h3v3h-3zM4 14h3v3H4zM11 14h9v3h-9z"/></svg> Filtros${ativos?" ("+ativos+")":""}</button></div>
  <div class="filtros-lado"><div class="fileira"><button class="chip mercado ${mercadoSel==="Todos"?"ativo":""}" onclick="selMercado('Todos')"><span class="sigla" style="background:#17110e;color:#ffc400">T</span><span>Todos os mercados<small>${ps.length} com preço</small></span></button>
  ${mercados.map(m=>`<button class="chip mercado ${mercadoSel===m?"ativo":""}" onclick="selMercado('${m}')"><span class="sigla" style="background:${corMerc(m)};color:#fff">${iniciais(m)}</span><span>${m}<small>${ps.filter(p=>p.mercado===m).length} com preço</small></span></button>`).join("")}</div>
  <div class="fileira"><button class="chip ${catSel==="Tudo de confeitaria"?"ativo":""}" onclick="selCat('Tudo de confeitaria')">Tudo de confeitaria</button>
  ${CATEGORIAS.map(c=>`<button class="chip ${catSel===c?"ativo":""}" onclick="selCat('${c}')">${c} <b>${ps.filter(p=>p.categoria===c).length||""}</b></button>`).join("")}</div></div>
  <div class="tempo-real">
    ${carregandoAoVivo?'<p class="fonte"><span class="ponto espera"></span> Consultando preços ao vivo no Atacadão Fortaleza…</p>'
      :aoVivoInfo?`<p class="fonte"><span class="ponto vivo"></span> <b>${aoVivoInfo.total} preços em tempo real</b> (Atacadão ${esc(aoVivoInfo.filiais.join(", "))}) consultados em ${new Date(aoVivoInfo.consultadoEm).toLocaleString("pt-BR")}.</p>`
      :`<p class="fonte"><span class="ponto"></span> ${esc(aoVivoErro||"Tempo real ainda não consultado.")}</p>`}
    <button class="btn sec" onclick="atualizarAoVivo()" ${carregandoAoVivo?"disabled":""}>Atualizar ao vivo</button>
  </div>
  <p class="merc-conta">${lista.length} produtos de confeitaria com preço${mercadoSel!=="Todos"?" no "+mercadoSel:""}${catSel!=="Tudo de confeitaria"?" em "+catSel:""}.</p>
  ${lista.length?`<div class="cards">${lista.slice(0,limite).map(p=>cardProduto(p,p.preco===menorPorNome[p.nome])).join("")}</div>
  ${lista.length>limite?`<p style="text-align:center"><button class="btn sec" onclick="limite+=24;render()">Carregar mais</button></p>`:""}`
  :`<div class="vazio"><h3>Nada com foto e preço real por aqui ainda</h3>
     <p>Não inventamos preço: item sem fonte pública em Fortaleza fica fora da prateleira até a atualização encontrar ou você cadastrar manualmente.</p>
     <button class="btn" onclick="abrirManual()">Cadastrar preço manualmente</button></div>`}
  <h3 style="margin-top:28px">Canais oficiais das redes</h3>
  <p class="sub">Onde a rede não tem catálogo público aberto, o preço não é inventado — abra o canal oficial.</p>
  <div class="cards">${REDES.map(r=>`<article class="card"><h3>${r.nome}</h3><p class="fonte">${r.nota}</p>
    <a class="btn sec" style="display:inline-block;text-decoration:none" href="${r.canal}" target="_blank" rel="noopener">Abrir canal oficial</a></article>`).join("")}</div>
  <p style="margin-top:20px;text-align:center"><button class="btn sec" onclick="abrirManual()">+ Cadastrar preço manualmente (com foto)</button></p></div>`;
  $("#busca").addEventListener("keydown",e=>{if(e.key==="Enter")buscar()});
}
window.buscar=()=>{busca=$("#busca").value.trim();limite=24;render();if(busca&&workerUrl())buscarAoVivo(busca)};
window.selMercado=m=>{mercadoSel=m;limite=24;render()};
window.selCat=c=>{catSel=c;limite=24;render()};
window.abrirFiltros=()=>{
  const g=$("#gaveta");g.hidden=false;
  g.innerHTML=`<div class="painel"><h3>Filtros</h3>
  <label>Ordenação</label><select id="fOrdem"><option value="menor">Menor preço</option><option value="nome">Nome</option></select>
  <label><input type="checkbox" id="fPromo" style="width:auto"> Só promoções (preço de encarte)</label>
  <p><button class="btn" onclick="aplicarFiltros()">Aplicar</button>
  <button class="btn sec" onclick="filtros={promo:false,ordem:'menor'};fechar();render()">Limpar</button>
  <button class="btn sec" onclick="fechar()">Fechar</button></p></div>`;
  $("#fOrdem").value=filtros.ordem;$("#fPromo").checked=filtros.promo;
};
window.aplicarFiltros=()=>{filtros={ordem:$("#fOrdem").value,promo:$("#fPromo").checked};fechar();render()};
window.fechar=()=>{$("#gaveta").hidden=true};
window.abrirManual=()=>{
  const g=$("#gaveta");g.hidden=false;
  g.innerHTML=`<div class="painel"><h3>Cadastrar preço manualmente</h3>
  <p class="fonte">Só entra na prateleira com foto, preço e validade.</p>
  <label>Produto</label><input id="mNome"><label>Mercado</label><input id="mMercado">
  <label>Categoria</label><select id="mCat">${CATEGORIAS.map(c=>`<option>${c}</option>`).join("")}</select>
  <label>Preço (R$)</label><input id="mPreco" type="number" step="0.01" min="0">
  <label>Foto (URL da imagem)</label><input id="mFoto">
  <label>Válido até</label><input id="mVal" type="date">
  <p><button class="btn" onclick="salvarManual()">Salvar</button> <button class="btn sec" onclick="fechar()">Cancelar</button></p></div>`;
};
window.salvarManual=()=>{
  const p={id:"manual-"+Date.now(),nome:$("#mNome").value.trim(),mercado:$("#mMercado").value.trim(),
    categoria:$("#mCat").value,preco:parseFloat($("#mPreco").value),foto:$("#mFoto").value.trim(),
    validade:$("#mVal").value,fonte:"Cadastro manual da dona",url:"#"};
  if(!p.nome||!p.mercado||!(p.preco>0)||!p.foto||!p.validade){alert("Preencha produto, mercado, preço, foto e validade.");return}
  manual.push(p);gravar("bk-manual",manual);fechar();render();
};
function telaCarrinho(){
  const ps=produtosValidos(); const itens=Object.entries(carrinho).map(([id,q])=>({p:ps.find(x=>x.id===id),q})).filter(x=>x.p);
  const total=itens.reduce((a,x)=>a+x.p.preco*x.q,0);
  const porMercado={}; itens.forEach(x=>{(porMercado[x.p.mercado]??=[]).push(x)});
  $("#conteudo").innerHTML=`<div class="cat-cab"><span class="merc-ico">${ICO["Carrinho"]}</span><div><h2 style="margin:0">Carrinho</h2><p class="sub" style="margin:2px 0 0">Vinculado aos Mercados: separou por supermercado, total sempre fechado.</p></div></div>
  ${itens.length?Object.entries(porMercado).map(([m,xs])=>`<h3>${m}</h3><div class="cards">
    ${xs.map(x=>cardProduto(x.p,false)).join("")}</div>
    <p>Subtotal ${m}: <b>${dinheiro(xs.reduce((a,x)=>a+x.p.preco*x.q,0))}</b></p>`).join("")
    +`<h3>Total estimado: ${dinheiro(total)}</h3><button class="btn" onclick="ir('Análise')">Ver análise de onde comprar</button>`
  :`<div class="lista-vazia" style="margin-top:16px"><h3>Carrinho vazio</h3><p>Escolha os produtos na aba Mercados e eles caem aqui, separados por supermercado.</p><button class="btn" onclick="ir('Mercados')">Ir aos Mercados</button></div>`}`;
}
function telaAnalise(){
  const ps=produtosValidos(); const itens=Object.entries(carrinho).map(([id,q])=>({p:ps.find(x=>x.id===id),q})).filter(x=>x.p);
  if(!itens.length){$("#conteudo").innerHTML=`<h2>Análise</h2><div class="vazio">Adicione itens no carrinho para comparar onde comprar.</div>`;return}
  const linhas=itens.map(x=>{
    const opcoes=ps.filter(p=>p.nome===x.p.nome).sort((a,b)=>a.preco-b.preco);
    const melhor=opcoes[0], economia=(x.p.preco-melhor.preco)*x.q;
    return `<tr><td>${x.p.nome} ×${x.q}</td><td>${x.p.mercado}<br>${dinheiro(x.p.preco)}</td>
    <td><b>${melhor.mercado}</b><br>${dinheiro(melhor.preco)}</td><td>${economia>0?dinheiro(economia):"—"}</td></tr>`;
  }).join("");
  const totalAtual=itens.reduce((a,x)=>a+x.p.preco*x.q,0);
  const totalMelhor=itens.reduce((a,x)=>a+Math.min(...ps.filter(p=>p.nome===x.p.nome).map(p=>p.preco))*x.q,0);
  $("#conteudo").innerHTML=`<h2>Análise — onde comprar</h2>
  <p class="sub">Comparação entre supermercados com preço real confirmado. Distância entra quando você informar o bairro na loja.</p>
  <table><tr><th>Produto</th><th>No carrinho</th><th>Mais barato</th><th>Economia</th></tr>${linhas}</table>
  <h3>Total no carrinho: ${dinheiro(totalAtual)} · comprando no mais barato: ${dinheiro(totalMelhor)} · economia ${dinheiro(totalAtual-totalMelhor)}</h3>`;
}
function listaSimples(titulo,sub,itens,chave,campos){
  $("#conteudo").innerHTML=`<div class="cat-cab"><span class="merc-ico">${ICO[titulo]||ICO["Catálogo"]}</span><div><h2 style="margin:0">${titulo}</h2><p class="sub" style="margin:2px 0 0">${sub}</p></div></div>
  ${itens.length?`<div class="inicio-grid" style="margin-top:16px">${itens.map((x,i)=>`<article class="item-card">
    ${x.status?`<span class="status-selo">${esc(x.status)}</span>`:""}
    <h3>${esc(x.nome||x.cliente||"Item")}</h3>
    ${x.obs?`<p class="prod-obs" style="-webkit-line-clamp:4">${esc(x.obs)}</p>`:""}
    <div class="prod-rodape">${x.preco!==undefined?`<span class="prod-preco">${x.preco>0?dinheiro(x.preco):"—"}</span>`:"<span></span>"}
    <span class="prod-acoes"><button onclick="editarItem('${chave}',${i})">Editar</button><button onclick="remover('${chave}',${i})">Remover</button></span></div>
  </article>`).join("")}</div>`
  :`<div class="lista-vazia" style="margin-top:16px"><h3>Nada por aqui ainda</h3><p>Adicione o primeiro item no botão abaixo.</p></div>`}
  <p style="margin-top:20px"><button class="btn" onclick="adicionar('${chave}')">+ Adicionar</button></p>`;
}


const FORMULARIOS={
 catalogo:{titulo:"Produto",campos:[["nome","Nome do produto","text"],["categoria","Categoria","text"],["preco","Preço (R$)","number"],["obs","Observação (tamanhos, sabores…)","textarea"]]},
 pedidos:{titulo:"Pedido",campos:[["nome","Cliente","text"],["obs","O que pediu","textarea"],["status","Status","select:Novo,Em produção,Pronto,Entregue,Cancelado"],["preco","Valor (R$)","number"]]},
 caixa:{titulo:"Lançamento",campos:[["nome","Descrição","text"],["status","Tipo","select:Entrada,Saída"],["preco","Valor (R$)","number"]]},
 receitas:{titulo:"Receita",campos:[["nome","Nome da receita","text"],["obs","Ingredientes e modo de preparo","textarea"]]},
 promos:{titulo:"Promoção",campos:[["nome","Nome da promoção","text"],["obs","Detalhes","textarea"]]}
};
function abrirFormulario(chave,indice){
  const f=FORMULARIOS[chave]; const m={catalogo,pedidos,caixa,receitas,promos};
  const x=indice===undefined?{}:m[chave][indice];
  const g=$("#gaveta"); g.hidden=false;
  g.innerHTML=`<div class="painel"><h3>${indice===undefined?"Adicionar":"Editar"} ${f.titulo.toLowerCase()}</h3>
  ${f.campos.map(([campo,rotulo,tipo])=>{
    const v=esc(x[campo]??"");
    if(tipo.startsWith("select:"))return `<label>${rotulo}</label><select id="f-${campo}">${tipo.slice(7).split(",").map(o=>`<option ${o===x[campo]?"selected":""}>${o}</option>`).join("")}</select>`;
    if(tipo==="textarea")return `<label>${rotulo}</label><textarea id="f-${campo}">${v}</textarea>`;
    return `<label>${rotulo}</label><input id="f-${campo}" type="${tipo}" ${tipo==="number"?'step="0.01" min="0"':""} value="${v}">`;
  }).join("")}
  ${chave==="catalogo"?`<label>Foto do produto</label>
  <div style="display:flex;gap:12px;align-items:center">${x.foto?`<img id="f-foto-preview" src="${esc(x.foto)}" alt="" style="width:84px;height:84px;object-fit:cover;border-radius:14px;border:1px solid #f0ddc4">`:`<img id="f-foto-preview" alt="" style="width:84px;height:84px;object-fit:cover;border-radius:14px;border:1px dashed #f0c9a8;background:#fff6e9">`}
  <div style="flex:1"><input id="f-foto-arquivo" type="file" accept="image/*" onchange="fotoProduto(this)">
  <p class="fonte" style="margin:6px 0 0">Escolha a foto do celular ou computador. Ela fica salva na nuvem junto do produto.</p></div></div>
  <input id="f-foto" type="hidden" value="${esc(x.foto||"")}">`:""}
  <div class="form-acoes"><button class="btn sec" onclick="fechar()">Cancelar</button>
  <button class="btn" onclick="salvarFormulario('${chave}',${indice===undefined?"undefined":indice})">Salvar</button></div></div>`;
  const primeiro=g.querySelector("input,textarea,select"); if(primeiro)primeiro.focus();
}
window.fotoProduto=input=>{
  const arq=input.files&&input.files[0]; if(!arq)return;
  const img=new Image();
  img.onload=()=>{
    const max=800, escala=Math.min(1,max/Math.max(img.width,img.height));
    const c=document.createElement("canvas");
    c.width=Math.round(img.width*escala); c.height=Math.round(img.height*escala);
    c.getContext("2d").drawImage(img,0,0,c.width,c.height);
    const url=c.toDataURL("image/jpeg",0.85);
    document.querySelector("#f-foto").value=url;
    document.querySelector("#f-foto-preview").src=url;
    URL.revokeObjectURL(img.src);
  };
  img.src=URL.createObjectURL(arq);
};
window.salvarFormulario=(chave,indice)=>{
  const f=FORMULARIOS[chave]; const m={catalogo,pedidos,caixa,receitas,promos};
  const item=indice===undefined?{}:{...m[chave][indice]};
  f.campos.forEach(([campo,,tipo])=>{
    const el=document.querySelector("#f-"+campo); if(!el)return;
    item[campo]=tipo==="number"?(parseFloat(el.value)||0):el.value.trim();
  });
  if(!item.nome){alert("Preencha o nome.");return}
  if(chave==="catalogo"){item.precoLabel=dinheiro(item.preco||0);const foto=document.querySelector("#f-foto");if(foto&&foto.value)item.foto=foto.value}
  if(indice===undefined)m[chave].push(item); else m[chave][indice]=item;
  gravar("bk-"+chave,m[chave]); fechar(); render();
};
window.adicionar=chave=>abrirFormulario(chave);
window.editarItem=(chave,i)=>abrirFormulario(chave,i);
window.editarCatalogo=i=>abrirProduto(i);
window.remover=(chave,i)=>{
  const m={catalogo,pedidos,caixa,receitas,promos}; const x=m[chave][i];
  const g=$("#gaveta"); g.hidden=false;
  g.innerHTML=`<div class="painel" style="text-align:center"><h3>Remover?</h3>
  <p class="sub">“${esc(x.nome||x.cliente||"Item")}” sai da lista. Isso vale em todos os aparelhos.</p>
  ${chave==="catalogo"?`<label>Foto do produto</label>
  <div style="display:flex;gap:12px;align-items:center">${x.foto?`<img id="f-foto-preview" src="${esc(x.foto)}" alt="" style="width:84px;height:84px;object-fit:cover;border-radius:14px;border:1px solid #f0ddc4">`:`<img id="f-foto-preview" alt="" style="width:84px;height:84px;object-fit:cover;border-radius:14px;border:1px dashed #f0c9a8;background:#fff6e9">`}
  <div style="flex:1"><input id="f-foto-arquivo" type="file" accept="image/*" onchange="fotoProduto(this)">
  <p class="fonte" style="margin:6px 0 0">Escolha a foto do celular ou computador. Ela fica salva na nuvem junto do produto.</p></div></div>
  <input id="f-foto" type="hidden" value="${esc(x.foto||"")}">`:""}
  <div class="form-acoes"><button class="btn sec" onclick="fechar()">Cancelar</button>
  <button class="btn" onclick="confirmarRemover('${chave}',${i})">Remover</button></div></div>`;
};
window.confirmarRemover=(chave,i)=>{const m={catalogo,pedidos,caixa,receitas,promos};m[chave].splice(i,1);gravar("bk-"+chave,m[chave]);fechar();render()};


let filtroPedidos = "Todos", buscaPedidos = "";
let configLoja = ler("bk-config", {aceitarPedidos:true, tempoEstimado:"", pedidoMinimo:0});
window.filtrarPedidos = f => { filtroPedidos = f; render(); };
window.buscarPedidos = v => { buscaPedidos = v; const el=$("#busca-pedidos"); const pos=el?el.selectionStart:0; render(); const n=$("#busca-pedidos"); if(n){n.focus(); n.setSelectionRange(pos,pos);} };
window.alternarAceitar = () => { configLoja.aceitarPedidos = !configLoja.aceitarPedidos; gravar("bk-config", configLoja); render(); };
function telaPedidos(){
  const lista = pedidos.map((x,i)=>({...x,i})).filter(x =>
    (filtroPedidos==="Todos" || (x.tipo||"Retirada")===filtroPedidos) &&
    (!buscaPedidos || (x.nome+" "+(x.obs||"")).toLowerCase().includes(buscaPedidos.toLowerCase())));
  const filtroBtn = f => `<button class="filtro-ped ${filtroPedidos===f?"ativo":""}" onclick="filtrarPedidos('${f}')">${f==="Delivery"?ICO["Carrinho"]:f==="Retirada"?ICO["Catálogo"]:""}${f}</button>`;
  $("#conteudo").innerHTML = `
  <div class="ped-cab"><h2>Meus pedidos</h2>
    <span style="display:flex;gap:10px"><button class="btn sec" onclick="render()">${ICO["Análise"]} Atualizar</button>
    <button class="btn" onclick="abrirNovoPedido()">+ Novo pedido</button></span></div>
  <div class="ped-barra">
    <div class="ped-filtros">${filtroBtn("Todos")}${filtroBtn("Retirada")}</div>
    <input id="busca-pedidos" class="ped-busca" placeholder="Busque por cliente ou número do pedido" value="${esc(buscaPedidos)}" oninput="buscarPedidos(this.value)">
  </div>
  <div class="ped-config">
    <span>Tempo estimado: <b>${esc(configLoja.tempoEstimado||"não definido")}</b></span>
    <span>Pedido mínimo: <b>${dinheiro(configLoja.pedidoMinimo||0)}</b></span>
  </div>
  ${lista.length ? `<div class="inicio-grid" style="margin-top:16px">${lista.map(x=>`
    <article class="item-card">
      <span class="status-selo">${esc(x.status||"Novo")} · Retirada</span>
      <h3>${esc(x.nome)}</h3>
      ${x.obs?`<p class="prod-obs" style="-webkit-line-clamp:4">${esc(x.obs)}</p>`:""}
      <div class="prod-rodape"><span class="prod-preco">${x.preco>0?dinheiro(x.preco):"—"}</span>
      <span class="prod-acoes"><button onclick="abrirNovoPedido(${x.i})">Editar</button><button onclick="remover('pedidos',${x.i})">Remover</button></span></div>
    </article>`).join("")}</div>`
  : `<div class="lista-vazia" style="margin-top:16px">${ICO["Pedidos"]}<p>Nenhum pedido ainda.</p>
     <p class="fonte">${esc(LOJA.prazos)}</p></div>`}`;
}


/* Novo pedido: escolhe os produtos do catálogo, com preço */
let pedidoItens = {};
window.abrirNovoPedido = indice => {
  const x = indice === undefined ? {} : pedidos[indice];
  pedidoItens = {};
  (x.itens || []).forEach(it => { pedidoItens[it.nome] = it.qtd; });
  const g = $("#gaveta"); g.hidden = false;
  g.innerHTML = `<div class="painel painel-pedido">
    <h3>${indice === undefined ? "Novo pedido" : "Editar pedido"}</h3>
    <label>Cliente</label><input id="np-nome" value="${esc(x.nome || "")}" placeholder="Nome da cliente">
    <label>Produtos do catálogo</label>
    <div class="np-produtos">${catalogo.map(prod => `
      <div class="np-prod">
        ${prod.foto ? `<img src="${esc(prod.foto)}" alt="">` : ""}
        <span class="np-prod-nome">${esc(prod.nome)}<small>${esc(prod.precoLabel || dinheiro(prod.preco || 0))}</small></span>
        <span class="np-qtd">
          <button onclick="npQtd('${esc(prod.nome).replace(/'/g, "\\'")}',-1)">−</button>
          <b id="np-q-${esc(prod.nome).replace(/[^a-z0-9]+/gi, "-")}">${pedidoItens[prod.nome] || 0}</b>
          <button onclick="npQtd('${esc(prod.nome).replace(/'/g, "\\'")}',1)">+</button>
        </span>
      </div>`).join("")}</div>
    <label>Outro item (não tá no catálogo)</label>
    <div id="np-avulsos"></div>
    <button type="button" class="btn sec" onclick="npAvulso()">+ Adicionar outro item</button>
    <label>Status</label>
    <select id="np-status">${["Novo","Em produção","Pronto","Entregue","Cancelado"].map(o =>
      `<option ${o === x.status ? "selected" : ""}>${o}</option>`).join("")}</select>
    <label>Observação</label><textarea id="np-obs" placeholder="Tema, sabor, data da festa…">${esc(x.obs || "")}</textarea>
    <p class="np-total">Total: <b id="np-total">${dinheiro(totalNovoPedido())}</b></p>
    <div class="form-acoes"><button class="btn sec" onclick="fechar()">Cancelar</button>
    <button class="btn" onclick="salvarNovoPedido(${indice === undefined ? "undefined" : indice})">Salvar pedido</button></div>
  </div>`;
};
function totalNovoPedido(){
  const base = catalogo.reduce((a, prod) => a + (prod.preco || 0) * (pedidoItens[prod.nome] || 0), 0);
  const avulsos = typeof itensAvulsos === "function" ? itensAvulsos() : [];
  return base + avulsos.reduce((a, it) => a + it.preco * it.qtd, 0);
}
window.npQtd = (nome, delta) => {
  pedidoItens[nome] = Math.max(0, (pedidoItens[nome] || 0) + delta);
  const el = document.querySelector("#np-q-" + nome.replace(/[^a-z0-9]+/gi, "-"));
  if (el) el.textContent = pedidoItens[nome];
  const t = document.querySelector("#np-total");
  if (t) t.textContent = dinheiro(totalNovoPedido());
};

window.npAvulso = () => {
  const box = document.querySelector("#np-avulsos");
  const div = document.createElement("div");
  div.className = "np-avulso";
  div.innerHTML = `<input placeholder="Nome (ex.: Bolo de pote)" class="np-av-nome">
    <input placeholder="Preço" type="number" step="0.01" min="0" class="np-av-preco" oninput="npTotal()">
    <input placeholder="Qtd" type="number" min="1" value="1" class="np-av-qtd" oninput="npTotal()">
    <label class="np-av-salvar"><input type="checkbox" class="np-av-catalogo"> salvar no catálogo</label>
    <button type="button" onclick="this.parentElement.remove();npTotal()">Remover</button>`;
  box.appendChild(div);
};
window.npTotal = () => {
  const t = document.querySelector("#np-total");
  if (t) t.textContent = dinheiro(totalNovoPedido());
};
function itensAvulsos(){
  return [...document.querySelectorAll(".np-avulso")].map(div => ({
    nome: div.querySelector(".np-av-nome").value.trim(),
    preco: parseFloat(div.querySelector(".np-av-preco").value) || 0,
    qtd: Math.max(1, parseInt(div.querySelector(".np-av-qtd").value) || 1),
    salvarCatalogo: div.querySelector(".np-av-catalogo").checked
  })).filter(it => it.nome);
}

window.salvarNovoPedido = indice => {
  const nome = document.querySelector("#np-nome").value.trim();
  if (!nome) { alert("Preencha o nome da cliente."); return; }
  const itens = catalogo.filter(prod => pedidoItens[prod.nome] > 0)
    .map(prod => ({nome: prod.nome, qtd: pedidoItens[prod.nome], preco: prod.preco || 0}))
    .concat(itensAvulsos().map(it => ({nome: it.nome, qtd: it.qtd, preco: it.preco})));
  itensAvulsos().filter(it => it.salvarCatalogo).forEach(it => {
    if (!catalogo.some(prod => prod.nome.toLowerCase() === it.nome.toLowerCase())) {
      catalogo.push({nome: it.nome, categoria: "Complementos", preco: it.preco,
        precoLabel: dinheiro(it.preco), obs: "", foto: ""});
    }
  });
  gravar("bk-catalogo", catalogo);
  const item = {
    nome, itens,
    obs: document.querySelector("#np-obs").value.trim() ||
      itens.map(it => it.qtd + "x " + it.nome).join(", "),
    status: document.querySelector("#np-status").value,
    preco: totalNovoPedido(), tipo: "Retirada"
  };
  if (indice === undefined) pedidos.push(item); else pedidos[indice] = item;
  gravar("bk-pedidos", pedidos); fechar(); render();
};


/* Produto no padrão do site: descrição, tamanhos com preço, selos e nota */
window.abrirProduto = indice => {
  const x = indice === undefined ? {} : catalogo[indice];
  let tamanhos = x.tamanhos || [];
  if (!tamanhos.length && x.obs) {
    tamanhos = [...x.obs.matchAll(/([^·—]+?)\s*R\$\s*([\d.,]+)/g)]
      .map(m => [m[1].trim(), m[2].trim()]);
  }
  const g = $("#gaveta"); g.hidden = false;
  g.innerHTML = `<div class="painel painel-pedido">
    <h3>${indice === undefined ? "Adicionar produto" : "Editar produto"}</h3>
    <label>Nome do produto</label><input id="pr-nome" value="${esc(x.nome || "")}">
    <label>Categoria (seção do site)</label>
    <input id="pr-categoria" list="pr-categorias" value="${esc(x.categoria || "")}" placeholder="Comece a digitar ou escolha uma que já tem">
    <datalist id="pr-categorias">${[...new Set([...catalogo.map(c=>c.categoria).filter(Boolean),
      "Tortas personalizadas","Naked & Bento","Kits de festa","Salgados","Doces & trufas","Complementos"])]
      .map(c=>`<option value="${esc(c)}"></option>`).join("")}</datalist>
    <label>Preço inicial (R$) — aparece como "a partir de"</label>
    <input id="pr-preco" type="number" step="0.01" min="0" value="${x.preco || ""}">
    <label>Descrição (texto do site)</label>
    <textarea id="pr-descricao" placeholder="Ex.: Naked de chocolate ou bento com frase divertida, nos tamanhos da tabela.">${esc(x.descricao || "")}</textarea>
    <label>Tamanhos e preços (igual à tabela do site)</label>
    <div id="pr-tamanhos">${tamanhos.map(t => linhaTamanho(t[0], t[1])).join("")}</div>
    <button type="button" class="btn sec" onclick="prTamanho()">+ Adicionar tamanho</button>
    <label>Selos (separados por vírgula)</label>
    <input id="pr-selos" value="${esc((x.selos || []).join(", "))}" placeholder="Ex.: 16 a 30 fatias, Naked ou bento, Mínimo 2 dias">
    <label>Nota (prazo, aviso)</label>
    <input id="pr-nota" value="${esc(x.nota || "")}" placeholder="Ex.: Encomendas com mínimo de 2 dias de antecedência.">
    <label>Foto do produto</label>
    <div style="display:flex;gap:12px;align-items:center">
      <img id="f-foto-preview" src="${esc(x.foto || "")}" alt="" style="width:84px;height:84px;object-fit:cover;border-radius:14px;border:1px solid #f0ddc4;background:#fff6e9">
      <div style="flex:1"><input id="f-foto-arquivo" type="file" accept="image/*" onchange="fotoProduto(this)">
      <p class="fonte" style="margin:6px 0 0">Escolha a foto do celular ou computador. Ela fica salva na nuvem e aparece no site.</p></div>
    </div>
    <input id="f-foto" type="hidden" value="${esc(x.foto || "")}">
    <div class="form-acoes"><button class="btn sec" onclick="fechar()">Cancelar</button>
    <button class="btn" onclick="salvarProduto(${indice === undefined ? "undefined" : indice})">Salvar</button></div>
  </div>`;
};
function linhaTamanho(nome, preco){
  return `<div class="pr-tamanho">
    <input placeholder="Ex.: 16 fatias" class="pr-t-nome" value="${esc(nome || "")}">
    <input placeholder="Preço" type="number" step="0.01" min="0" class="pr-t-preco" value="${esc(preco || "")}">
    <button type="button" onclick="this.parentElement.remove()">Remover</button></div>`;
}
window.prTamanho = () => {
  document.querySelector("#pr-tamanhos").insertAdjacentHTML("beforeend", linhaTamanho("", ""));
};
window.salvarProduto = indice => {
  const nome = document.querySelector("#pr-nome").value.trim();
  if (!nome) { alert("Preencha o nome do produto."); return; }
  const preco = parseFloat(document.querySelector("#pr-preco").value) || 0;
  const tamanhos = [...document.querySelectorAll(".pr-tamanho")].map(div => [
    div.querySelector(".pr-t-nome").value.trim(),
    div.querySelector(".pr-t-preco").value.trim()
  ]).filter(t => t[0]);
  const item = {
    ...(indice === undefined ? {} : catalogo[indice]),
    nome,
    categoria: document.querySelector("#pr-categoria").value.trim(),
    preco, precoLabel: "a partir de " + dinheiro(preco),
    descricao: document.querySelector("#pr-descricao").value.trim(),
    tamanhos,
    selos: document.querySelector("#pr-selos").value.split(",").map(v => v.trim()).filter(Boolean),
    nota: document.querySelector("#pr-nota").value.trim(),
    obs: tamanhos.map(t => t[0] + " R$ " + t[1]).join(" · "),
    foto: document.querySelector("#f-foto").value || (indice === undefined ? "" : catalogo[indice].foto || "")
  };
  if (indice === undefined) catalogo.push(item); else catalogo[indice] = item;
  gravar("bk-catalogo", catalogo); fechar(); render();
};

function telaCatalogo(){
  const cats=["Tudo",...new Set(catalogo.map(x=>x.categoria).filter(Boolean))];
  const lista=catalogo.map((x,i)=>({x,i})).filter(({x})=>catLoja==="Tudo"||x.categoria===catLoja);
  $("#conteudo").innerHTML=`<div class="cat-cab"><span class="merc-ico">${ICO["Catálogo"]}</span><div><h2 style="margin:0">Catálogo</h2>
  <p class="sub" style="margin:2px 0 0">${catalogo.length} produtos do site da B&K, com os preços das tabelas dela.</p></div></div>
  <div class="cat-filtros">${cats.map(c=>`<button class="chip ${catLoja===c?"ativo":""}" onclick="catLoja='${c}';render()">${c}${c!=="Tudo"?` <b>${catalogo.filter(x=>x.categoria===c).length}</b>`:""}</button>`).join("")}</div>
  <div class="prod-grid">${lista.map(({x,i})=>`<article class="prod">
    <div class="prod-foto">${x.foto?`<img loading="lazy" src="${esc(x.foto)}" alt="${esc(x.nome)}">`:""}${x.categoria?`<span class="prod-cat">${esc(x.categoria)}</span>`:""}</div>
    <div class="prod-corpo"><h3>${esc(x.nome)}</h3><p class="prod-obs">${esc((x.obs||"").replace(/^— /,""))}</p>
    <div class="prod-rodape"><span class="prod-preco">${x.precoLabel&&x.precoLabel.startsWith("a partir")?`<small>a partir de</small>${esc(x.precoLabel.replace("a partir de ",""))}`:esc(x.precoLabel||dinheiro(x.preco))}</span>
    <span class="prod-acoes"><button onclick="editarCatalogo(${i})">Editar</button><button onclick="remover('catalogo',${i})">Remover</button></span></div></div></article>`).join("")||'<div class="vazio">Nenhum produto nesta categoria.</div>'}</div>
  <p style="margin-top:20px"><button class="btn" onclick="abrirProduto()">+ Adicionar produto</button></p>`;
}
function render(){
  nav(); barra();
  if(aba==="Mercados")return telaMercados();
  if(aba==="Carrinho")return telaCarrinho();
  if(aba==="Análise")return telaAnalise();
  if(aba==="Catálogo")return telaCatalogo();
  if(aba==="Pedidos")return telaPedidos();
  if(aba==="Caixa")return listaSimples("Caixa","Entradas e saídas.",caixa,"caixa",[]);
  if(aba==="Receitas")return listaSimples("Receitas","Receitas e custos — só itens com preço entram no custo.",receitas,"receitas",[]);
  if(aba==="Promoções")return listaSimples("Promoções","Promoções da loja.",promos,"promos",[]);
  const ps=produtosValidos();
  const qCarrinho=Object.values(carrinho).reduce((a,b)=>a+b,0);
  const totalCarrinho=Object.entries(carrinho).reduce((a,[id,q])=>{const pr=ps.find(x=>x.id===id);return a+(pr?pr.preco*q:0)},0);
  $("#conteudo").innerHTML=`<div class="inicio-hero"><img src="assets/logo-bk.png" alt="B&K">
    <div><h2>${LOJA.nome}</h2><p class="sub">${LOJA.slogan}<br>${LOJA.endereco} · ${LOJA.horario}<br>WhatsApp ${LOJA.whatsapp} · Instagram ${LOJA.instagram} · Aceita ${LOJA.pagamentos}</p></div></div>
  <div class="inicio-grid">
    <article class="inicio-card"><h3>Mercados</h3><span class="num">${ps.length}</span><p class="fonte">produtos com foto e preço real · atualizado em ${MERCADOS_ATUALIZADO}</p><button class="btn" onclick="ir('Mercados')">Ver prateleira</button></article>
    <article class="inicio-card"><h3>Carrinho</h3><span class="num">${qCarrinho}</span><p class="fonte">${qCarrinho?dinheiro(totalCarrinho)+" separados por supermercado":"vazio — escolha nos Mercados"}</p><button class="btn sec" onclick="ir('Carrinho')">Abrir carrinho</button></article>
    <article class="inicio-card"><h3>Catálogo</h3><span class="num">${catalogo.length}</span><p class="fonte">produtos do site, com os preços das tabelas</p><button class="btn sec" onclick="ir('Catálogo')">Abrir catálogo</button></article>
    <article class="inicio-card"><h3>Pedidos</h3><span class="num">${pedidos.length}</span><p class="fonte">${LOJA.prazos}</p><button class="btn sec" onclick="ir('Pedidos')">Abrir pedidos</button></article>
  </div>`;
}

// ===== Banco (Supabase): tudo salvo na nuvem, igual à barbearia =====
const CHAVES_SYNC=["bk-catalogo","bk-pedidos","bk-config","bk-caixa","bk-receitas","bk-promos","bk-carrinho","bk-manual"];
let sb=null, salvandoBanco=null;
function estadoBanco(txt){const e=document.querySelector("#estadoBanco");if(e)e.textContent=txt}
async function sincronizarBanco(){
  if(!window.BANCO||!window.supabase){estadoBanco("Salvo neste aparelho");return}
  sb=window.supabase.createClient(BANCO.url,BANCO.anonKey);
  const {data:{session}}=await sb.auth.getSession();
  if(!session)return telaLogin();
  await carregarDoBanco();
}
function telaLogin(){
  $("#conteudo").innerHTML=`<div style="max-width:420px;margin:8vh auto;background:#fff;border:1px solid #f0ddc4;border-radius:20px;padding:28px;box-shadow:0 10px 30px #e3061318;text-align:center">
  <img src="assets/logo-bk.png" alt="B&K" style="width:150px">
  <h2 style="margin:10px 0 4px">Gestão B&K</h2><p class="sub">Entre pra ver tudo salvo na nuvem.</p>
  <label style="display:block;text-align:left;margin-top:12px">Email</label><input id="loginEmail" type="email" autocomplete="username" style="width:100%;box-sizing:border-box;padding:12px;border:1px solid #f0c9a8;border-radius:12px">
  <label style="display:block;text-align:left;margin-top:12px">Senha</label><input id="loginSenha" type="password" autocomplete="current-password" style="width:100%;box-sizing:border-box;padding:12px;border:1px solid #f0c9a8;border-radius:12px">
  <p id="loginErro" style="color:#e30613;font-weight:700"></p>
  <button class="btn" style="width:100%" onclick="entrar()">Entrar</button></div>`;
  $("#nav").innerHTML="";
}
window.entrar=async()=>{
  const email=$("#loginEmail").value.trim(),senha=$("#loginSenha").value;
  const {error}=await sb.auth.signInWithPassword({email,password:senha});
  if(error){$("#loginErro").textContent="Email ou senha não conferem.";return}
  await carregarDoBanco();
};
async function carregarDoBanco(){
  estadoBanco("Carregando da nuvem…");
  const {data,error}=await sb.from("gestao_confeitaria").select("dados").eq("loja_slug",BANCO.slug).maybeSingle();
  if(error){estadoBanco("Banco não respondeu — salvo neste aparelho");render();return}
  if(data&&data.dados&&Object.keys(data.dados).length){
    CHAVES_SYNC.forEach(k=>{if(data.dados[k]!==undefined)localStorage.setItem(k,JSON.stringify(data.dados[k]))});
    carrinho=ler("bk-carrinho",{});manual=ler("bk-manual",[]);catalogo=ler("bk-catalogo",LOJA.catalogoInicial);
    pedidos=ler("bk-pedidos",[]);configLoja=ler("bk-config",configLoja);caixa=ler("bk-caixa",[]);receitas=ler("bk-receitas",[]);promos=ler("bk-promos",[]);
    estadoBanco("Tudo salvo na nuvem");
  }else{estadoBanco("Tudo salvo na nuvem");salvarNoBanco()}
  render();
}
function salvarNoBanco(){
  if(!sb)return;
  clearTimeout(salvandoBanco);
  salvandoBanco=setTimeout(async()=>{
    const dados={};CHAVES_SYNC.forEach(k=>dados[k]=ler(k,null));
    const {error}=await sb.from("gestao_confeitaria").upsert({loja_slug:BANCO.slug,dados,atualizado_em:new Date().toISOString()});
    // só produtos e fotos vão pro site (tabela pública separada)
    await sb.from("catalogo_publico").upsert({loja_slug:BANCO.slug,catalogo:ler("bk-catalogo",[]),atualizado_em:new Date().toISOString()});
    estadoBanco(error?"Falha ao salvar na nuvem":"Tudo salvo na nuvem");
  },600);
}
const abaHash=ABAS.find(n=>norm(n)===location.hash.slice(1)); if(abaHash)aba=abaHash;
render();
sincronizarBanco();
