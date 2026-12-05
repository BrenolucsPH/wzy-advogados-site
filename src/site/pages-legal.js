import { esc } from './layout.js';
import { PRIVACY_UPDATED_AT, PRIVACY_VERSION, TERMS_UPDATED_AT } from './content/legal-version.js';

/**
 * Textos legais em linguagem simples. MODELOS: precisam de revisão jurídica antes da publicação.
 * @param {import('./config.js').SiteConfig} site
 */
export function legalPages(site) {
  const controller = site.legalName ? `${esc(site.legalName)} (${esc(site.name)})` : esc(site.name);
  const cnpj = site.cnpj ? `, CNPJ ${esc(site.cnpj)}` : '';
  const address = site.address ? `, com endereço em ${esc(site.address)}` : '';
  const dpoName = site.dpoName ? esc(site.dpoName) : 'a pessoa designada pelo escritório';
  const privacyChannel = site.privacyEmail
    ? `pelo e-mail <a href="mailto:${esc(site.privacyEmail)}">${esc(site.privacyEmail)}</a> ou pelo <a href="/contato">formulário de contato</a>, escolhendo o assunto “Meus dados pessoais (LGPD)”`
    : 'pelo <a href="/contato">formulário de contato</a>, escolhendo o assunto “Meus dados pessoais (LGPD)”';

  const privacidade = {
    path: '/politica-de-privacidade',
    file: 'politica-de-privacidade.html',
    title: 'Política de Privacidade',
    description: 'Como o WZY Advogados trata os dados pessoais enviados pelo site: quais dados, para quê, por quanto tempo e como exercer seus direitos.',
    body: `<article class="section prose-page">
  <div class="container narrow prose">
    <h1>Política de Privacidade</h1>
    <p class="muted">Versão ${esc(PRIVACY_VERSION)} · atualizada em ${esc(PRIVACY_UPDATED_AT)}</p>

    <h2>Quem é o responsável pelos seus dados</h2>
    <p>O controlador dos dados é ${controller}${cnpj}${address}. O encarregado pelo tratamento de dados pessoais é ${dpoName}, que pode ser contatado ${privacyChannel}.</p>

    <h2>Quais dados coletamos e para quê</h2>
    <div class="table-wrap">
    <table>
      <caption>Dados enviados pelo formulário de contato</caption>
      <thead><tr><th scope="col">Dado</th><th scope="col">Para que usamos</th></tr></thead>
      <tbody>
        <tr><td>Nome</td><td>Saber como chamar você no retorno.</td></tr>
        <tr><td>E-mail e/ou telefone</td><td>Responder ao seu pedido pelo canal que você escolheu.</td></tr>
        <tr><td>Assunto e mensagem</td><td>Entender o caso e encaminhar ao advogado da área.</td></tr>
        <tr><td>Data, hora e versão desta política</td><td>Registrar que você teve ciência desta política no envio.</td></tr>
      </tbody>
    </table>
    </div>
    <p>A base legal é a realização de procedimentos preliminares relacionados a um contrato, a seu pedido (Lei 13.709/2018, art. 7º, V). Não pedimos CPF, endereço nem documentos pelo site. Pedimos que você não envie dados sensíveis, como informações de saúde, na mensagem.</p>
    <p>Se você aceitar a medição de desempenho, registramos de forma anônima o tempo de carregamento das páginas e o endereço da página visitada, sem identificar você (base legal: consentimento, art. 7º, I).</p>
    <p>Não usamos cookies de publicidade, pixels de redes sociais nem ferramentas de análise de terceiros.</p>

    <h2>Com quem compartilhamos</h2>
    <p>Não vendemos nem cedemos seus dados. Eles são acessados pela equipe do escritório e processados por fornecedores que nos prestam serviço: a empresa de hospedagem do site e o provedor de e-mail que nos avisa sobre novos contatos. Esses fornecedores só podem usar os dados para prestar o serviço contratado.</p>
    <p>Alguns desses fornecedores podem armazenar dados em servidores fora do Brasil. Quando isso acontece, a transferência segue as regras do art. 33 da LGPD, com fornecedores que oferecem nível adequado de proteção.</p>

    <h2>Por quanto tempo guardamos</h2>
    <ul>
      <li>Mensagens do formulário: excluídas automaticamente ${site.retentionDays} dias após o envio, se não houver contratação. Se você se tornar cliente, os dados passam a seguir o contrato de prestação de serviços e os prazos legais da advocacia.</li>
      <li>Métricas de desempenho: não identificam você e são mantidas apenas de forma agregada.</li>
      <li>Rascunho do formulário: fica só no seu navegador e é apagado ao enviar a mensagem ou fechar a aba.</li>
    </ul>

    <h2>Seus direitos</h2>
    <p>Você pode, a qualquer momento e sem custo: confirmar se tratamos seus dados, ter acesso a eles, corrigi-los, pedir a exclusão, pedir a portabilidade, saber com quem foram compartilhados e revogar o consentimento dado (Lei 13.709/2018, art. 18). Para exercer esses direitos, fale com o encarregado ${privacyChannel}. Respondemos em até 15 dias.</p>
    <p>Você também pode apresentar reclamação à Autoridade Nacional de Proteção de Dados (ANPD).</p>

    <h2>Segurança</h2>
    <p>O site usa conexão criptografada (HTTPS), limita tentativas de envio e guarda os dados em servidor com acesso restrito. Se ocorrer um incidente de segurança que possa causar risco ou dano relevante a você, comunicaremos você e a ANPD nos prazos da regulamentação.</p>

    <h2>Crianças e adolescentes</h2>
    <p>O formulário é destinado a maiores de 18 anos. Casos que envolvam menores devem ser apresentados pelos pais ou responsáveis legais. Não coletamos intencionalmente dados de crianças pelo site.</p>

    <h2>Alterações</h2>
    <p>Quando esta política mudar, a nova versão e a data de atualização aparecerão no topo desta página.</p>
  </div>
</article>`,
  };

  const termos = {
    path: '/termos-de-uso',
    file: 'termos-de-uso.html',
    title: 'Termos de Uso',
    description: 'Condições de uso do site do WZY Advogados: caráter informativo do conteúdo, envio de mensagens e responsabilidades.',
    body: `<article class="section prose-page">
  <div class="container narrow prose">
    <h1>Termos de Uso</h1>
    <p class="muted">Atualizados em ${esc(TERMS_UPDATED_AT)}</p>

    <h2>Sobre este site</h2>
    <p>Este site apresenta o escritório ${controller}${cnpj} e permite que você solicite atendimento. Ao usá-lo, você concorda com estes termos.</p>

    <h2>Conteúdo informativo</h2>
    <p>Os textos do site, inclusive as perguntas frequentes e o chat de dúvidas, são informações gerais sobre a lei. Eles não são parecer jurídico e não substituem a análise de um advogado sobre o seu caso concreto. Leis e entendimentos dos tribunais mudam: confirme a situação atual antes de tomar decisões.</p>

    <h2>Envio de mensagens</h2>
    <p>Enviar uma mensagem pelo site não cria relação de cliente e advogado nem obriga o escritório a aceitar o caso. A contratação só acontece com contrato de honorários assinado pelas duas partes. Não envie documentos ou informações sigilosas pelo formulário: eles serão solicitados depois, por canal adequado.</p>
    <p>Você se compromete a informar dados verdadeiros e a não usar o site para enviar conteúdo ilegal, ofensivo ou automatizado.</p>

    <h2>Propriedade intelectual</h2>
    <p>Os textos e a identidade visual do site pertencem ao escritório. Você pode compartilhar links para as páginas, mas não pode copiar o conteúdo para fins comerciais sem autorização.</p>

    <h2>Privacidade</h2>
    <p>O tratamento de dados pessoais segue a <a href="/politica-de-privacidade">Política de Privacidade</a>.</p>

    <h2>Lei aplicável</h2>
    <p>Estes termos seguem a legislação brasileira.</p>
  </div>
</article>`,
  };

  const cookies = {
    path: '/cookies',
    file: 'cookies.html',
    title: 'Preferências de cookies',
    description: 'Veja o que o site do WZY Advogados guarda no seu navegador e altere sua escolha sobre a medição de desempenho.',
    body: `<article class="section prose-page">
  <div class="container narrow prose">
    <h1>Preferências de cookies</h1>
    <p class="lead">Este site não usa cookies de publicidade nem rastreadores de terceiros. Veja abaixo o que fica guardado no seu navegador e mude sua escolha quando quiser.</p>

    <form class="card form" data-cookie-form>
      <fieldset class="fieldset">
        <legend>Categorias</legend>
        <div class="field field-check">
          <input id="c-needed" type="checkbox" checked disabled aria-describedby="c-needed-desc">
          <label for="c-needed">Necessários <span class="hint">(sempre ativos)</span></label>
          <p class="hint" id="c-needed-desc">Guardam a sua escolha nesta página e o rascunho do formulário de contato enquanto a aba estiver aberta. Ficam apenas no seu navegador.</p>
        </div>
        <div class="field field-check">
          <input id="c-performance" name="performance" type="checkbox" aria-describedby="c-performance-desc">
          <label for="c-performance">Medição de desempenho</label>
          <p class="hint" id="c-performance-desc">Envia ao nosso servidor, sem identificar você, o tempo de carregamento e de resposta das páginas. Não usa cookies nem serviços de terceiros.</p>
        </div>
      </fieldset>
      <button class="btn btn-primary" type="submit">Salvar preferências</button>
      <p class="form-status" role="status" data-cookie-status></p>
    </form>

    <h2>O que fica guardado</h2>
    <div class="table-wrap">
    <table>
      <caption>Itens guardados no navegador</caption>
      <thead><tr><th scope="col">Nome</th><th scope="col">Categoria</th><th scope="col">Para quê</th><th scope="col">Duração</th></tr></thead>
      <tbody>
        <tr><td>wzy-consent</td><td>Necessário</td><td>Lembrar sua escolha sobre a medição de desempenho</td><td>Até você mudar ou limpar o navegador</td></tr>
        <tr><td>wzy-contact-draft</td><td>Necessário</td><td>Não perder o que você digitou no formulário se recarregar a página</td><td>Até enviar a mensagem ou fechar a aba</td></tr>
      </tbody>
    </table>
    </div>
    <p>Mais detalhes na <a href="/politica-de-privacidade">Política de Privacidade</a>.</p>
  </div>
</article>`,
  };

  return { privacidade, termos, cookies };
}
