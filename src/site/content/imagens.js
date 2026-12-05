/**
 * Fotos ilustrativas de banco de imagens (IP-01). Todas sob a Licença Unsplash:
 * uso comercial gratuito, sem exigência de crédito (https://unsplash.com/license).
 * Nenhuma mostra a equipe, o escritório ou clientes reais do WZY Advogados: o rodapé avisa que são ilustrativas.
 *
 * As versões otimizadas ficam em src/site/static/img/ e são geradas por `npm run images -- <pasta-dos-originais>`.
 * `ratio` é o recorte aplicado no original (largura/altura); `widths` são as larguras geradas.
 */
export const IMAGENS = {
  biblioteca: {
    ratio: 4 / 5,
    widths: [480, 800, 1200],
    autor: 'Nasser Eledroos',
    fonte: 'https://unsplash.com/photos/456Ct_hXg7U',
    descricao: 'Estante com livros jurídicos encadernados em uma sala escura',
  },
  reuniao: {
    ratio: 3 / 2,
    widths: [480, 800, 1200],
    autor: 'Dylan Gillis',
    fonte: 'https://unsplash.com/photos/KdeqA3aTnBY',
    descricao: 'Pessoas fazendo anotações em torno de uma mesa de madeira',
  },
  trabalho: {
    ratio: 3 / 2,
    widths: [480, 800, 1200],
    autor: 'Jon Tyson',
    fonte: 'https://unsplash.com/photos/kR4K8nJ9JRc',
    descricao: 'Trabalhador de capacete amarelo, visto de costas, em uma rua iluminada',
  },
  contrato: {
    ratio: 4 / 5,
    widths: [480, 800, 1200],
    autor: 'Jakub Żerdzicki',
    fonte: 'https://unsplash.com/photos/QI6NLgN5XnM',
    descricao: 'Mãos assinando um documento sobre a mesa',
  },
};

/** Arquivo original esperado na pasta de entrada do script, por nome lógico. */
export const ORIGINAIS = {
  biblioteca: 'hero.jpg',
  reuniao: 'quem-somos.jpg',
  trabalho: 'trabalhista.jpg',
  contrato: 'civil.jpg',
};
