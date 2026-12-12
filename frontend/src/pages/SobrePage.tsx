import { Link } from 'react-router-dom';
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
          Sou <strong>Wescley Júnior Gonçalves Navarro</strong>, estudante de{' '}
          <strong>Engenharia de Computação</strong> na <strong>UFCIMG</strong> (antigo{' '}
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
              <strong>UFCIMG</strong> (antigo <strong>CEFET-MG</strong> — Centro Federal de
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
            <h3>Engenharia de Computação — UFCIMG (antigo CEFET-MG)</h3>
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
