// Configuração da loja — para outra confeitaria, troque só este arquivo.
window.LOJA = {
  nome: "B&K Doces e Salgados",
  slogan: "Doces feitos com carinho · Fortaleza-CE",
  cidade: "Fortaleza-CE",
  // URL do Worker de mercados em tempo real (worker-mercados.js).
  // Vazio = gestão usa só os preços de encarte de js/mercados.js.
  // Também dá pra colar a URL direto na aba Mercados (fica salva no aparelho).
  mercadosWorkerUrl: "",
  mercadosCep: "60010000",
  cores: { primaria: "#e91e7f", fundo: "#fff7f2", titulo: "#4a2418", dourado: "#c9a24b" },
  catalogoInicial: [
    { nome: "Bolo de aniversário", preco: 0, obs: "Cadastre o preço no Catálogo" },
    { nome: "Cento de docinhos", preco: 0, obs: "Cadastre o preço no Catálogo" },
    { nome: "Cento de salgados", preco: 0, obs: "Cadastre o preço no Catálogo" }
  ]
};
