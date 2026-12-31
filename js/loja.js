// Configuração da loja — para outra confeitaria, troque só este arquivo.
window.LOJA = {
  nome: "B&K Doces e Salgados",
  slogan: "Fábrica de Delícias · desde 2018",
  cidade: "Fortaleza-CE",
  endereco: "Rua da Fé, 174 — Carlito Pamplona, Fortaleza/CE",
  horario: "Terça a domingo, 15h–19h",
  whatsapp: "85 98557-9930",
  instagram: "@bkfabricadedelicias",
  pagamentos: "Pix e cartões",
  prazos: "Salgados: mínimo 1 dia · Naked/bento: mínimo 2 dias · Doces e trufas: mínimo 4 dias",
  // URL do Worker de mercados em tempo real (worker-mercados.js).
  // Embutida: a aba Mercados já abre consultando ao vivo, sem colar nada.
  mercadosWorkerUrl: "https://mercados-tempo-real.tonyvarle32.workers.dev",
  mercadosCep: "60010000",
  cores: { primaria: "#e30613", fundo: "#fff6e9", titulo: "#17110e", dourado: "#ffc400" },
  catalogoInicial: [
    {
      "nome": "Torta personalizada",
      "categoria": "Tortas personalizadas",
      "preco": 75,
      "precoLabel": "a partir de R$ 75",
      "foto": "assets/item-torta-personalizada.jpg",
      "obs": "8 fatias R$ 75 · 15 fatias R$ 135 · 20 fatias R$ 155 · 25 fatias R$ 185 · 35 fatias R$ 200 · 40 fatias R$ 240 · 50 fatias R$ 270 — Sabores: Ninho, Chocolate, Chococo, Choconinho e Prestígio. Especiais com acréscimo: Abacaxi com coco, Floresta negra, Oreo, Maracujá trufado, Paçoca e Musse de chocolate. Topo 2D/3D, glitter, cintilante, dourado ou prata também têm acréscimo."
    },
    {
      "nome": "Torta de 2 e 3 andares",
      "categoria": "Tortas personalizadas",
      "preco": 215,
      "precoLabel": "a partir de R$ 215",
      "foto": "assets/item-torta-andares.jpg",
      "obs": "40 fatias R$ 215 · 60 fatias R$ 330 · 80 fatias R$ 490 — Sabores: Ninho, Chocolate, Chococo, Choconinho e Prestígio. Especiais e topos elaborados têm acréscimo — confirme no WhatsApp."
    },
    {
      "nome": "Torta naked ou bento",
      "categoria": "Naked & Bento",
      "preco": 75,
      "precoLabel": "a partir de R$ 75",
      "foto": "assets/item-naked-bento-flork.jpg",
      "obs": "16 fatias R$ 75 · 20 fatias R$ 85 · 30 fatias R$ 95 — Encomendas com mínimo de 2 dias de antecedência."
    },
    {
      "nome": "Kit 16 pessoas",
      "categoria": "Kits de festa",
      "preco": 125,
      "precoLabel": "R$ 125",
      "foto": "assets/item-kit-16-pessoas.jpg",
      "obs": " — Naked de 16 fatias, 100 salgados, 5 cupcakes e 20 doces."
    },
    {
      "nome": "Kit 20 pessoas",
      "categoria": "Kits de festa",
      "preco": 180,
      "precoLabel": "R$ 180",
      "foto": "assets/item-kit-20-pessoas.jpg",
      "obs": " — Torta de 20 fatias, 150 salgados, 40 doces e 5 cupcakes."
    },
    {
      "nome": "Kit mesversário",
      "categoria": "Kits de festa",
      "preco": 120,
      "precoLabel": "R$ 120",
      "foto": "assets/item-kit-mesversario.jpg",
      "obs": " — Torta de 8/10 fatias, 5 cupcakes, 10 docinhos e 5 brownie fita."
    },
    {
      "nome": "Cento de salgados fritos",
      "categoria": "Salgados",
      "preco": 32,
      "precoLabel": "R$ 32 o cento",
      "foto": "assets/item-salgados-fritos.jpg",
      "obs": " — Encomendas com pelo menos 1 dia de antecedência."
    },
    {
      "nome": "Cento de salgados de forno",
      "categoria": "Salgados",
      "preco": 40,
      "precoLabel": "R$ 40 o cento",
      "foto": "assets/item-salgados-forno.jpg",
      "obs": " — Encomendas com pelo menos 1 dia de antecedência."
    },
    {
      "nome": "Cento de doces e trufas",
      "categoria": "Doces & trufas",
      "preco": 90,
      "precoLabel": "R$ 90 o cento",
      "foto": "assets/item-doces-trufas.jpg",
      "obs": " — Encomendas com mínimo de 4 dias de antecedência."
    },
    {
      "nome": "Mini hambúrguer",
      "categoria": "Complementos",
      "preco": 1.5,
      "precoLabel": "R$ 1,50",
      "foto": "assets/item-mini-hamburguer.jpg",
      "obs": " — Mini hambúrguer para completar a mesa da festa."
    },
    {
      "nome": "Mini dog",
      "categoria": "Complementos",
      "preco": 1.25,
      "precoLabel": "R$ 1,25",
      "foto": "assets/item-mini-dog.jpg",
      "obs": " — Mini cachorro-quente, clássico de festa."
    },
    {
      "nome": "Mini pizza",
      "categoria": "Complementos",
      "preco": 1,
      "precoLabel": "R$ 1,00",
      "foto": "assets/item-mini-pizza.jpg",
      "obs": " — Mini pizzas douradinhas, direto da caixa."
    },
    {
      "nome": "Cupcake",
      "categoria": "Complementos",
      "preco": 4.5,
      "precoLabel": "R$ 4,50",
      "foto": "assets/item-cupcake.jpg",
      "obs": " — Cupcake decorado para adoçar a comemoração."
    },
    {
      "nome": "Pirulito de chocolate",
      "categoria": "Complementos",
      "preco": 3,
      "precoLabel": "R$ 3,00",
      "foto": "assets/item-pirulito-chocolate.jpg",
      "obs": " — Pirulito de chocolate para lembrancinha e mesa de doces."
    },
    {
      "nome": "Brownie caixeta",
      "categoria": "Complementos",
      "preco": 1,
      "precoLabel": "R$ 1,00",
      "foto": "assets/item-brownie-caixeta.jpg",
      "obs": " — Brownie na caixeta, pronto para servir."
    },
    {
      "nome": "Brownie laço",
      "categoria": "Complementos",
      "preco": 5,
      "precoLabel": "R$ 5,00",
      "foto": "assets/item-brownie-laco.jpg",
      "obs": " — Brownie com laço, caprichado para presentear."
    },
    {
      "nome": "Empadão pequeno",
      "categoria": "Complementos",
      "preco": 50,
      "precoLabel": "R$ 50,00",
      "foto": "assets/item-empadao-pequeno.jpg",
      "obs": " — Empadão tamanho pequeno para a família."
    },
    {
      "nome": "Empadão grande",
      "categoria": "Complementos",
      "preco": 80,
      "precoLabel": "R$ 80,00",
      "foto": "assets/item-empadao-grande.jpg",
      "obs": " — Empadão tamanho grande para reunir todo mundo."
    }
  ]
};
