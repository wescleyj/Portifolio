import { Link, useLocation } from 'react-router-dom';
import { getLocaleFromPath } from '../config/i18n';
import { ENTITY } from '../config/seo';

export function HomePage() {
  const { pathname } = useLocation();
  const isEn = getLocaleFromPath(pathname) === 'en';

  if (isEn) {
    return (
      <article className="page-home">
        <section className="hero">
          <p className="eyebrow">wescley.dev</p>
          <h1>Wescley Júnior — Software Developer &amp; Computer Engineering</h1>
          <p className="lead">
            I am <strong>{ENTITY.name}</strong>, a{' '}
            <strong>Computer Engineering student at UFCIMG (formerly CEFET-MG)</strong>, Software
            Development Intern at <strong>EloGroup</strong>, software developer (Python, Java, C,
            and web), and <strong>Project Director at Commit Jr.</strong>
          </p>
          <div className="hero-actions">
            <Link to="/en/projects" className="btn btn-primary">
              View projects
            </Link>
            <Link to="/en/about" className="btn btn-secondary">
              Full biography
            </Link>
          </div>
        </section>

        <section className="grid-section" aria-labelledby="pilares-heading">
          <h2 id="pilares-heading">Focus &amp; Technical Expertise</h2>
          <div className="card-grid">
            <div className="card">
              <h3>Web Development &amp; APIs</h3>
              <p>
                Building modern applications with React (Vite) on the frontend and robust REST APIs
                with Python and Django REST Framework, supported by Docker containerized
                infrastructure.
              </p>
            </div>
            <div className="card">
              <h3>Software Engineering &amp; Systems</h3>
              <p>
                Strong foundation in algorithms, data structures, and systems programming using
                Java, Python, and C at UFCIMG (formerly CEFET-MG).
              </p>
            </div>
            <div className="card">
              <h3>Leadership at Commit Jr.</h3>
              <p>
                As Project Director at Commit Jr., I lead engineering teams, architecture decisions,
                agile deliveries, and quality assurance for real-world software solutions.
              </p>
            </div>
          </div>
        </section>

        <section className="hub-section" aria-labelledby="hub-heading">
          <h2 id="hub-heading">Explore</h2>
          <ul className="hub-list">
            <li>
              <Link to="/en/about">About me</Link>
              <span> — Academic background at UFCIMG (formerly CEFET-MG), EloGroup, and Commit Jr.</span>
            </li>
            <li>
              <Link to="/en/projects">Projects</Link>
              <span> — Technical case studies, architecture, and GitHub repositories.</span>
            </li>
            <li>
              <Link to="/en/blog">Tech Blog</Link>
              <span> — Original articles on Computer Engineering and software architecture.</span>
            </li>
            <li>
              <Link to="/en/contact">Contact</Link>
              <span> — Send a direct message or reach out through official profiles.</span>
            </li>
          </ul>
        </section>
      </article>
    );
  }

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
