import { useLocation } from 'react-router-dom';
import { ContactForm } from '../components/ContactForm';
import { getLocaleFromPath } from '../config/i18n';
import { ENTITY } from '../config/seo';

export function ContatoPage() {
  const { pathname } = useLocation();
  const locale = getLocaleFromPath(pathname);
  const isEn = locale === 'en';

  return (
    <article className="page-contato">
      <header className="page-header">
        <h1>{isEn ? 'Contact Wescley Júnior' : 'Contato com Wescley Júnior'}</h1>
        <p className="lead">
          {isEn ? (
            <>
              Reach out directly using the form below (sent to{' '}
              <strong>contato@wescley.dev</strong>) or through my official channels.
            </>
          ) : (
            <>
              Entre em contato diretamente comigo pelo formulário abaixo (envio para{' '}
              <strong>contato@wescley.dev</strong>) ou pelos meus canais oficiais.
            </>
          )}
        </p>
        <p>
          {isEn
            ? 'Get in touch about software projects, internships and job opportunities, open source collaboration, or questions about an article.'
            : 'Fale comigo sobre projetos de software, estágios e vagas, colaboração em código aberto ou dúvidas sobre algum artigo.'}
        </p>
      </header>

      <section className="prose" aria-labelledby="contato-form-heading">
        <h2 id="contato-form-heading">{isEn ? 'Send a Message' : 'Enviar Mensagem'}</h2>
        <ContactForm locale={locale} />
      </section>

      <section className="prose" aria-labelledby="canais-heading">
        <h2 id="canais-heading">{isEn ? 'Other Channels' : 'Outros Canais'}</h2>
        <ul>
          <li>
            <a href={ENTITY.socialProfiles.linkedin} target="_blank" rel="noopener noreferrer me">
              LinkedIn — {ENTITY.name}
            </a>
          </li>
          <li>
            <a href={ENTITY.socialProfiles.github} target="_blank" rel="noopener noreferrer me">
              {isEn ? 'GitHub — Repositories and source code' : 'GitHub — Repositórios e código-fonte'}
            </a>
          </li>
          <li>
            <a href={ENTITY.socialProfiles.lattes} target="_blank" rel="noopener noreferrer me">
              {isEn ? 'Lattes CV — Lattes Platform (CNPq)' : 'Currículo Lattes — Plataforma Lattes (CNPq)'}
            </a>
          </li>
          <li>
            <a href={ENTITY.socialProfiles.devto} target="_blank" rel="noopener noreferrer me">
              {isEn ? 'DEV Community — Technical articles' : 'DEV Community — Artigos técnicos'}
            </a>
          </li>
        </ul>
      </section>
    </article>
  );
}
