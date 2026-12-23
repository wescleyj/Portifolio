import { Link, useLocation } from 'react-router-dom';
import { getLocaleFromPath } from '../config/i18n';
import { ProfilePhoto } from '../components/ProfilePhoto';
import { ENTITY } from '../config/seo';

export function SobrePage() {
  const { pathname } = useLocation();
  const isEn = getLocaleFromPath(pathname) === 'en';

  if (isEn) {
    return (
      <article className="page-sobre">
        <header className="page-header">
          <ProfilePhoto priority />
          <h1>About {ENTITY.name}</h1>
        </header>

        <nav className="page-toc" aria-label="On this page">
          <span className="eyebrow">On this page</span>
          <a href="#bio-heading">Biography</a>
          <a href="#formacao-heading">Education and stack</a>
          <a href="#timeline-heading">Timeline</a>
        </nav>

        <section className="prose" aria-labelledby="bio-heading">
          <h2 id="bio-heading">Biography</h2>
          <p>
            I am <strong>Wescley Júnior Gonçalves Navarro</strong>, a{' '}
            <strong>Computer Engineering</strong> student at <strong>UFCI/MG</strong> (formerly{' '}
            <strong>CEFET-MG</strong> — Federal Center for Technological Education of Minas
            Gerais), <strong>Software Development Intern at EloGroup</strong>, and{' '}
            <strong>Project Director at Commit Jr.</strong>, a computing junior enterprise.
          </p>
          <p>
            My work combines Computer Engineering fundamentals with hands-on full-stack
            development and software architecture, primarily using <strong>Python</strong>{' '}
            (including Django REST Framework), <strong>Java</strong>, <strong>C</strong>, and modern
            web technologies such as <strong>React</strong> and <strong>TypeScript</strong>.
          </p>
        </section>

        <section className="grid-section" aria-labelledby="formacao-heading">
          <h2 id="formacao-heading">Education, Experience &amp; Stack</h2>
          <div className="card-grid">
            <div className="card">
              <h3>Academic Background</h3>
              <p>
                B.Sc. student in <strong>Computer Engineering</strong> at <strong>UFCI/MG</strong>{' '}
                (formerly <strong>CEFET-MG</strong> — Federal Center for Technological Education of
                Minas Gerais).
              </p>
            </div>
            <div className="card">
              <h3>Professional Experience &amp; Leadership</h3>
              <p>
                <strong>Software Development Intern at EloGroup</strong> and{' '}
                <strong>Project Director at Commit Jr.</strong>, working on software delivery,
                technical team leadership, architecture definition, and client systems.
              </p>
            </div>
            <div className="card">
              <h3>Tech Stack</h3>
              <p>
                C, Java, Python (Django REST), JavaScript, TypeScript, React (Vite), Vue.js,
                Verilog, Shell Script, HTML/CSS, SQL, WordPress, n8n, Figma, Git, Linux, Docker, and
                agile methodologies (Scrum/Kanban).
              </p>
            </div>
          </div>
        </section>

        <section className="prose" aria-labelledby="timeline-heading">
          <h2 id="timeline-heading">Timeline</h2>
          <ol className="timeline">
            <li className="timeline-item">
              <span className="timeline-badge">Current</span>
              <h3>Software Development Intern — EloGroup</h3>
              <p>
                Hands-on software development and engineering best practices in an enterprise
                environment.
              </p>
            </li>
            <li className="timeline-item">
              <span className="timeline-badge">Current</span>
              <h3>Project Director — Commit Jr.</h3>
              <p>
                Leading engineering teams, software architecture, project scoping, and delivery of
                web systems for real clients.
              </p>
            </li>
            <li className="timeline-item">
              <span className="timeline-badge">Undergraduate</span>
              <h3>Computer Engineering — UFCI/MG (formerly CEFET-MG)</h3>
              <p>
                Solid foundation in algorithms, data structures, operating systems, computer
                architecture (Verilog/MIPS), and relational databases.
              </p>
            </li>
          </ol>
        </section>

        <section className="prose" aria-labelledby="redes-heading">
          <h2 id="redes-heading">Official Profiles</h2>
          <p>You can follow my work and reach out through my official profiles:</p>
          <ul>
            <li>
              <a href={ENTITY.socialProfiles.linkedin} target="_blank" rel="noopener noreferrer me">
                LinkedIn — Wescley Júnior Gonçalves Navarro
              </a>
            </li>
            <li>
              <a href={ENTITY.socialProfiles.github} target="_blank" rel="noopener noreferrer me">
                GitHub — Repositories &amp; source code
              </a>
            </li>
            <li>
              <a href={ENTITY.socialProfiles.lattes} target="_blank" rel="noopener noreferrer me">
                Lattes CV — Academic record (CNPq)
              </a>
            </li>
            <li>
              <a href={ENTITY.socialProfiles.devto} target="_blank" rel="noopener noreferrer me">
                DEV Community — Technical articles
              </a>
            </li>
          </ul>
          <p style={{ marginTop: '1rem' }}>
            <Link to="/en/contact" className="btn btn-secondary">
              Go to contact page
            </Link>
          </p>
        </section>
      </article>
    );
  }

  return (
    <article className="page-sobre">
      <header className="page-header">
        <ProfilePhoto priority />
        <h1>Sobre {ENTITY.name}</h1>
      </header>

      <nav className="page-toc" aria-label="Nesta página">
        <span className="eyebrow">Nesta página</span>
        <a href="#bio-heading">Biografia</a>
        <a href="#formacao-heading">Formação e stack</a>
        <a href="#timeline-heading">Linha do tempo</a>
      </nav>

      <section className="prose" aria-labelledby="bio-heading">
        <h2 id="bio-heading">Biografia</h2>
        <p>
          Sou <strong>Wescley Júnior Gonçalves Navarro</strong>, estudante de{' '}
          <strong>Engenharia de Computação</strong> na <strong>UFCI/MG</strong> (antigo{' '}
          <strong>CEFET-MG</strong> — Centro Federal de Educação Tecnológica de Minas Gerais),{' '}
          <strong>estagiário em desenvolvimento na EloGroup</strong> e{' '}
          <strong>Diretor de Projetos na Commit Jr.</strong>, empresa júnior vinculada à área de
          computação.
        </p>
        <p>
          Minha atuação combina fundamentos acadêmicos de Engenharia de Computação com prática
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
              Graduando em <strong>Engenharia de Computação</strong> na{' '}
              <strong>UFCI/MG</strong> (antigo <strong>CEFET-MG</strong> — Centro Federal de
              Educação Tecnológica de Minas Gerais).
            </p>
          </div>
          <div className="card">
            <h3>Experiência Profissional &amp; Liderança</h3>
            <p>
              <strong>Estagiário em Desenvolvimento na EloGroup</strong> e{' '}
              <strong>Diretor de Projetos na Commit Jr.</strong>, atuando no desenvolvimento de
              software, gestão de times técnicos, escopo e entrega de sistemas para clientes.
            </p>
          </div>
          <div className="card">
            <h3>Stack Tecnológica</h3>
            <p>
              C, Java, Python (Django REST), JavaScript, TypeScript, React (Vite), Vue.js,
              Verilog, Shell Script, HTML/CSS, SQL, WordPress, n8n, Figma, Git, Linux, Docker e
              metodologias ágeis (Scrum/Kanban).
            </p>
          </div>
        </div>
      </section>

      <section className="prose" aria-labelledby="timeline-heading">
        <h2 id="timeline-heading">Linha do Tempo</h2>
        <ol className="timeline">
          <li className="timeline-item">
            <span className="timeline-badge">Atual</span>
            <h3>Estagiário em Desenvolvimento de Software — EloGroup</h3>
            <p>
              Atuação prática em desenvolvimento de soluções e boas práticas de engenharia de
              software em ambiente corporativo.
            </p>
          </li>
          <li className="timeline-item">
            <span className="timeline-badge">Atual</span>
            <h3>Diretor de Projetos — Commit Jr.</h3>
            <p>
              Gestão de times técnicos, definição de arquitetura, escopo e entrega de sistemas web
              para clientes reais.
            </p>
          </li>
          <li className="timeline-item">
            <span className="timeline-badge">Graduação</span>
            <h3>Engenharia de Computação — UFCI/MG (antigo CEFET-MG)</h3>
            <p>
              Base sólida em algoritmos, estruturas de dados, sistemas operacionais, arquitetura de
              computadores (Verilog/MIPS) e banco de dados.
            </p>
          </li>
        </ol>
      </section>

      <section className="prose" aria-labelledby="redes-heading">
        <h2 id="redes-heading">Redes &amp; Perfis Oficiais</h2>
        <p>
          Você pode acompanhar meu trabalho e entrar em contato pelos meus perfis oficiais:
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
              Currículo Lattes — Produção acadêmica e formação (CNPq)
            </a>
          </li>
          <li>
            <a href={ENTITY.socialProfiles.devto} target="_blank" rel="noopener noreferrer me">
              DEV Community — Artigos técnicos em inglês
            </a>
          </li>
        </ul>
        <p style={{ marginTop: '1rem' }}>
          <Link to="/contato" className="btn btn-secondary">
            Ir para a página de contato
          </Link>
        </p>
      </section>
    </article>
  );
}
