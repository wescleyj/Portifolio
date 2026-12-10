import { Link } from 'react-router-dom';
import { ENTITY } from '../config/seo';

export function HomePage() {
  return (
    <article className="page-home">
      <section className="hero">
        <p className="eyebrow">Entity Home · wescley.dev</p>
        <h1>Wescley Júnior — Desenvolvedor de Software &amp; Engenharia de Computação</h1>
        <p className="lead">
          <strong>{ENTITY.name}</strong> é estudante de{' '}
          <strong>Engenharia de Computação na UFCIMG (antigo CEFET-MG)</strong>,{' '}
          <strong>estagiário em desenvolvimento na ELogroup</strong>, desenvolvedor de software com
          experiência em <strong>Python, Java, Linguagem C e desenvolvimento web</strong>, e atua
          como <strong>Diretor de Projetos na Commit Jr.</strong>
        </p>
        <div className="hero-actions">
          <Link to="/projetos" className="btn btn-primary">
            Ver projetos
          </Link>
          <Link to="/sobre" className="btn btn-secondary">
            Biografia completa
          </Link>
        </div>
      </section>

      <section className="grid-section" aria-labelledby="pilares-heading">
        <h2 id="pilares-heading">Atuação e Especialidades Técnicas</h2>
        <div className="card-grid">
          <div className="card">
            <h3>Desenvolvimento Web &amp; APIs</h3>
            <p>
              Construção de aplicações modernas com <strong>React (Vite)</strong> no frontend e
              APIs REST robustas com <strong>Python e Django REST Framework</strong>, além de
              infraestrutura containerizada com Docker.
            </p>
          </div>
          <div className="card">
            <h3>Engenharia de Software &amp; Sistemas</h3>
            <p>
              Base sólida em algoritmos, estruturas de dados e programação de sistemas utilizando{' '}
              <strong>Java</strong>, <strong>Python</strong> e <strong>Linguagem C</strong> na
              graduação da UFCIMG (antigo CEFET-MG).
            </p>
          </div>
          <div className="card">
            <h3>Liderança na Commit Jr.</h3>
            <p>
              Como <strong>Diretor de Projetos na Commit Jr.</strong>, lidera equipes técnicas,
              definição de arquitetura, entregas ágeis e garantia de qualidade em soluções reais.
            </p>
          </div>
        </div>
      </section>

      <section className="hub-section" aria-labelledby="hub-heading">
        <h2 id="hub-heading">Navegação da Entidade</h2>
        <ul className="hub-list">
          <li>
            <Link to="/sobre">
              <strong>/sobre</strong> — Biografia completa, formação na UFCIMG (antigo CEFET-MG),
              estágio na ELogroup, atuação na Commit Jr. e links verificados.
            </Link>
          </li>
          <li>
            <Link to="/projetos">
              <strong>/projetos</strong> — Estudos de caso técnicos, arquitetura, stack e links
              para repositórios no GitHub.
            </Link>
          </li>
          <li>
            <Link to="/blog">
              <strong>/blog</strong> — Artigos técnicos autorais sobre Engenharia de Computação e
              desenvolvimento de software.
            </Link>
          </li>
        </ul>
      </section>
    </article>
  );
}
