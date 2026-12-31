// Configuração da loja — para outra confeitaria, troque só este arquivo.
window.LOJA = {
  nome: "B&K Doces e Salgados",
  slogan: "Doces feitos com carinho · Fortaleza-CE",
  cidade: "Fortaleza-CE",
  // URL do Worker de mercados em tempo real (worker-mercados.js).
  // Embutida: a aba Mercados já abre consultando ao vivo, sem colar nada.
  mercadosWorkerUrl: "https://mercados-tempo-real.tonyvarle32.workers.dev",
  mercadosCep: "60010000",
  cores: { primaria: "#e30613", fundo: "#fff6e9", titulo: "#17110e", dourado: "#ffc400" },
  catalogoInicial: [
    { nome: "Bolo de aniversário", preco: 0, obs: "Cadastre o preço no Catálogo" },
    { nome: "Cento de docinhos", preco: 0, obs: "Cadastre o preço no Catálogo" },
    { nome: "Cento de salgados", preco: 0, obs: "Cadastre o preço no Catálogo" }
  ]
};
