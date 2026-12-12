import { ContactForm } from '../components/ContactForm';
import { ENTITY } from '../config/seo';

export function ContatoPage() {
  return (
    <article className="page-contato">
      <header className="page-header">
        <p className="eyebrow">Contato Direto</p>
        <h1>Contato</h1>
        <p className="lead">
          Entre em contato diretamente comigo pelo formulário abaixo (envio para{' '}
          <strong>wescleyjnavarro@gmail.com</strong>) ou pelos meus canais oficiais.
        </p>
      </header>

      <section className="prose" aria-labelledby="contato-form-heading">
        <h2 id="contato-form-heading">Enviar Mensagem</h2>
        <ContactForm />
      </section>

      <section className="prose" aria-labelledby="canais-heading">
        <h2 id="canais-heading">Outros Canais</h2>
        <ul>
          <li>
            <a href={ENTITY.socialProfiles.linkedin} target="_blank" rel="noopener noreferrer me">
              LinkedIn — {ENTITY.name}
            </a>
          </li>
          <li>
            <a href={ENTITY.socialProfiles.github} target="_blank" rel="noopener noreferrer me">
              GitHub — Repositórios e código-fonte
            </a>
          </li>
          <li>
            <a href={ENTITY.socialProfiles.lattes} target="_blank" rel="noopener noreferrer me">
              Currículo Lattes — Plataforma Lattes (CNPq)
            </a>
          </li>
        </ul>
      </section>
    </article>
  );
}
