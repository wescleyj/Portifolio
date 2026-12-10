import { Link } from 'react-router-dom';
import { ENTITY } from '../config/seo';

export function HomePage() {
  return (
    <article className="page-home">
      <section className="hero">
        <p className="eyebrow">wescley.dev</p>
        <h1>Wescley Júnior — Desenvolvedor de Software &amp; Engenharia de Computação</h1>
        <p className="lead">
          Sou <strong>{ENTITY.name}</strong>, estudante de{' '}
          <strong>Engenharia de Computação na UFCIMG (antigo CEFET-MG)</strong>, estagiário em
          desenvolvimento na <strong>EloGroup</strong>, desenvolvedor de software (Python, Java, C
          e web), e atuo como <strong>Diretor de Projetos na Commit Jr.</strong>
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
              Construção de aplicações modernas com React (Vite) no frontend e APIs REST robustas
              com Python e Django REST Framework, além de infraestrutura containerizada com Docker.
            </p>
          </div>
          <div className="card">
            <h3>Engenharia de Software &amp; Sistemas</h3>
            <p>
              Base sólida em algoritmos, estruturas de dados e programação de sistemas utilizando
              Java, Python e Linguagem C na graduação da UFCIMG (antigo CEFET-MG).
            </p>
          </div>
          <div className="card">
            <h3>Liderança na Commit Jr.</h3>
            <p>
              Como Diretor de Projetos na Commit Jr., lidero equipes técnicas, definição de
              arquitetura, entregas ágeis e garantia de qualidade em soluções reais.
            </p>
          </div>
        </div>
      </section>

      <section className="hub-section" aria-labelledby="hub-heading">
        <h2 id="hub-heading">Explorar</h2>
        <ul className="hub-list">
          <li>
            <Link to="/sobre">Sobre mim</Link>
            <span> — Formação na UFCIMG (antigo CEFET-MG), EloGroup e Commit Jr.</span>
          </li>
          <li>
            <Link to="/projetos">Projetos</Link>
            <span> — Estudos de caso técnicos, arquitetura e repositórios no GitHub.</span>
          </li>
          <li>
            <Link to="/blog">Blog Técnico</Link>
            <span> — Artigos autorais sobre Engenharia de Computação e software.</span>
          </li>
          <li>
            <Link to="/contato">Contato</Link>
            <span> — Envie uma mensagem direta ou acesse minhas redes oficiais.</span>
          </li>
        </ul>
      </section>
    </article>
  );
}
