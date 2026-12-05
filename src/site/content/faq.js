/**
 * Perguntas frequentes: fonte única para a página /perguntas-frequentes, as páginas de área e o chat.
 * Conteúdo informativo geral, com referência legal. Revisar com o escritório antes de publicar.
 * Respostas em texto puro (o chat as insere com textContent, nunca como HTML).
 *
 * @typedef {{ id: string, grupo: 'atendimento' | 'trabalhista' | 'civil' | 'privacidade', pergunta: string, resposta: string }} Faq
 */

export const GRUPOS = /** @type {const} */ ({
  atendimento: 'Atendimento',
  trabalhista: 'Direito do Trabalho',
  civil: 'Direito Civil',
  privacidade: 'Sigilo e dados pessoais',
});

/** @type {Faq[]} */
export const faqs = [
  {
    id: 'areas',
    grupo: 'atendimento',
    pergunta: 'Quais áreas o escritório atende?',
    resposta:
      'Direito do Trabalho (para trabalhadores e empregadores) e Direito Civil, como contratos, cobranças, indenizações e relações de consumo. Se tiver dúvida se o seu caso se encaixa, envie uma mensagem: dizemos com franqueza se podemos ajudar.',
  },
  {
    id: 'primeiro-atendimento',
    grupo: 'atendimento',
    pergunta: 'Como funciona o primeiro atendimento?',
    resposta:
      'Você conta o que aconteceu pelo formulário de contato. Retornamos pelo canal que você indicar para entender melhor o caso e marcar uma conversa. Nessa conversa explicamos caminhos possíveis, riscos e prazos.',
  },
  {
    id: 'honorarios',
    grupo: 'atendimento',
    pergunta: 'Como são cobrados os honorários?',
    resposta:
      'Valores e forma de pagamento dependem do tipo de caso e são apresentados por escrito, em contrato de honorários, antes de qualquer trabalho começar. Nada é cobrado sem o seu acordo prévio.',
  },
  {
    id: 'resultado',
    grupo: 'atendimento',
    pergunta: 'Vocês garantem que vou ganhar a causa?',
    resposta:
      'Não. Nenhum advogado pode garantir resultado, e o Código de Ética da OAB proíbe essa promessa. O que fazemos é avaliar com honestidade as chances, os riscos e os custos antes de você decidir.',
  },
  {
    id: 'prazo-trabalhista',
    grupo: 'trabalhista',
    pergunta: 'Qual o prazo para entrar com uma ação trabalhista?',
    resposta:
      'Até 2 anos depois do fim do contrato de trabalho. Na ação, é possível cobrar direitos dos últimos 5 anos contados da data em que ela é proposta (Constituição Federal, art. 7º, XXIX). Quanto antes você buscar orientação, menos direitos correm risco de prescrever.',
  },
  {
    id: 'verbas-sem-justa-causa',
    grupo: 'trabalhista',
    pergunta: 'Fui demitido sem justa causa. O que devo receber?',
    resposta:
      'Em geral: saldo de salário, aviso prévio (trabalhado ou indenizado), 13º proporcional, férias vencidas e proporcionais com 1/3, saque do FGTS com multa de 40% e, se cumprir os requisitos, seguro-desemprego. O pagamento deve ocorrer em até 10 dias após o fim do contrato (CLT, art. 477). Cada caso tem particularidades: confira os valores com um advogado.',
  },
  {
    id: 'pedido-demissao',
    grupo: 'trabalhista',
    pergunta: 'Pedi demissão. Perco todos os direitos?',
    resposta:
      'Não. Você recebe saldo de salário, 13º proporcional e férias vencidas e proporcionais com 1/3. Não há saque do FGTS, multa de 40% nem seguro-desemprego. Se pediu demissão por falta grave do empregador, pode caber a rescisão indireta (CLT, art. 483), que garante os direitos da dispensa sem justa causa.',
  },
  {
    id: 'documentos-trabalhista',
    grupo: 'trabalhista',
    pergunta: 'Quais documentos separar para um caso trabalhista?',
    resposta:
      'Carteira de trabalho (inclusive a digital), contracheques, termo de rescisão (TRCT), extrato do FGTS, registros ou anotações de horário, mensagens e e-mails sobre o trabalho e nomes de possíveis testemunhas. Se não tiver tudo, não tem problema: comece pelo que tiver.',
  },
  {
    id: 'prazo-indenizacao',
    grupo: 'civil',
    pergunta: 'Qual o prazo para pedir indenização por danos?',
    resposta:
      'A regra geral para reparação civil é de 3 anos (Código Civil, art. 206, § 3º, V). Em acidentes de consumo causados por produto ou serviço defeituoso, o prazo é de 5 anos (Código de Defesa do Consumidor, art. 27). Há exceções: busque orientação logo que possível.',
  },
  {
    id: 'consumidor-defeito',
    grupo: 'civil',
    pergunta: 'Comprei um produto com defeito. Até quando posso reclamar?',
    resposta:
      'Para defeitos aparentes, 30 dias em produtos e serviços não duráveis e 90 dias nos duráveis (Código de Defesa do Consumidor, art. 26). Guarde nota fiscal, protocolos de atendimento e conversas com a loja.',
  },
  {
    id: 'juizado',
    grupo: 'civil',
    pergunta: 'Preciso de advogado no Juizado Especial Cível?',
    resposta:
      'Em causas de até 20 salários mínimos, a pessoa pode ir ao Juizado sem advogado. Entre 20 e 40 salários mínimos, o advogado é obrigatório (Lei 9.099/1995, arts. 3º e 9º). Mesmo nos casos menores, a orientação técnica ajuda a reunir provas e evitar erros.',
  },
  {
    id: 'cobranca',
    grupo: 'civil',
    pergunta: 'Alguém me deve dinheiro. Ainda posso cobrar?',
    resposta:
      'Depende do tipo de dívida e do documento que a comprova. Dívidas registradas em documento, como contrato ou nota promissória, em geral podem ser cobradas em até 5 anos (Código Civil, art. 206, § 5º, I). Envie os detalhes para avaliarmos o prazo do seu caso.',
  },
  {
    id: 'sigilo',
    grupo: 'privacidade',
    pergunta: 'O que eu contar fica em sigilo?',
    resposta:
      'Sim. O sigilo profissional é dever do advogado, previsto no Estatuto da Advocacia (Lei 8.906/1994) e no Código de Ética da OAB. Mesmo assim, no formulário do site conte apenas o necessário e não envie documentos: eles serão pedidos depois, por canal seguro.',
  },
  {
    id: 'dados-site',
    grupo: 'privacidade',
    pergunta: 'O que acontece com os dados que envio pelo site?',
    resposta:
      'Usamos nome, contato e mensagem apenas para responder ao seu pedido. Os dados são excluídos automaticamente após 180 dias se não houver contratação. Você pode pedir acesso, correção ou exclusão a qualquer momento. Detalhes na Política de Privacidade.',
  },
];
