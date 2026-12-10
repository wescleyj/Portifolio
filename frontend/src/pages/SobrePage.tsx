import { ENTITY } from '../config/seo';

export function SobrePage() {
  return (
    <article className="page-sobre">
      <header className="page-header">
        <p className="eyebrow">Perfil Biográfico &amp; Identidade Técnica</p>
        <h1>Sobre {ENTITY.name}</h1>
      </header>

      <section className="prose" aria-labelledby="bio-heading">
        <h2 id="bio-heading">Biografia</h2>
        <p>
          <strong>Wescley Júnior Gonçalves Navarro</strong> é estudante de{' '}
          <strong>Engenharia de Computação</strong> no Centro Federal de Educação Tecnológica de
          Minas Gerais (<strong>CEFET-MG</strong>) e atua como desenvolvedor de software e{' '}
          <strong>Diretor de Projetos na Commit Jr.</strong>, empresa júnior vinculada à área de
          computação.
        </p>
        <p>
          Sua atuação combina fundamentos acadêmicos de Engenharia de Computação com prática
          em desenvolvimento full stack e arquitetura de software, utilizando principalmente{' '}
          <strong>Python</strong> (incluindo Django REST Framework), <strong>Java</strong>,{' '}
          <strong>Linguagem C</strong> e tecnologias web modernas como <strong>React</strong> e{' '}
          <strong>TypeScript</strong>.
        </p>
      </section>

      <section className="grid-section" aria-labelledby="formacao-heading">
        <h2 id="formacao-heading">Formação, Experiência e Stack</h2>
        <div className="card-grid">
          <div className="card">
            <h3>Formação Acadêmica</h3>
            <p>
              Graduando em <strong>Engenharia de Computação</strong> no{' '}
              <strong>CEFET-MG</strong> (Centro Federal de Educação Tecnológica de Minas Gerais).
            </p>
          </div>
          <div className="card">
            <h3>Experiência de Liderança</h3>
            <p>
              <strong>Diretor de Projetos na Commit Jr.</strong>, responsável pela gestão de times
              de desenvolvimento, escopo técnico e entrega de sistemas para clientes.
            </p>
          </div>
          <div className="card">
            <h3>Stack Tecnológica</h3>
            <p>
              Java, Python (Django REST), Linguagem C, TypeScript, React (Vite), HTML/CSS, SQL,
              Git, Linux e Docker.
            </p>
          </div>
        </div>
      </section>

      <section className="prose" aria-labelledby="redes-heading">
        <h2 id="redes-heading">Perfis Oficiais Verificados</h2>
        <p>
          Os perfis abaixo compõem a presença digital oficial de {ENTITY.name} e estão vinculados
          nos dados estruturados (<code>sameAs</code>) deste domínio:
        </p>
        <ul>
          <li>
            <a href={ENTITY.socialProfiles.linkedin} target="_blank" rel="noopener noreferrer me">
              LinkedIn — Wescley Júnior Gonçalves Navarro
            </a>
          </li>
          <li>
            <a href={ENTITY.socialProfiles.github} target="_blank" rel="noopener noreferrer me">
              GitHub — Repositórios e código-fonte
            </a>
          </li>
          <li>
            <a href={ENTITY.socialProfiles.lattes} target="_blank" rel="noopener noreferrer me">
              Currículo Lattes (CNPq) — Registro acadêmico oficial
            </a>
          </li>
        </ul>
      </section>
    </article>
  );
}
