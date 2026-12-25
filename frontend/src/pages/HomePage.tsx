import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getLocaleFromPath } from '../config/i18n';
import { ENTITY } from '../config/seo';
import { ProfilePhoto } from '../components/ProfilePhoto';
import { caseStudyPath, findCaseStudy } from '../data/caseStudies';
import { fetchPosts, readInitialData, RECENT_POSTS, type RecentPost } from '../data/posts';
import { PROJECTS_EN, PROJECTS_PT } from '../data/projects';

// The portfolio itself is skipped: the visitor is already looking at it.
function FeaturedProjects({ isEn }: { isEn: boolean }) {
  const featured = (isEn ? PROJECTS_EN : PROJECTS_PT).slice(1, 4);
  return (
    <section className="featured" aria-labelledby="featured-heading">
      <h2 id="featured-heading">{isEn ? 'Selected work' : 'Trabalhos em destaque'}</h2>
      <ul className="featured-list">
        {featured.map((project) => (
          <li key={project.title}>
            <h3>
              {findCaseStudy(project.slug) ? (
                <Link to={caseStudyPath(project.slug, isEn ? 'en' : 'pt-BR')}>{project.title}</Link>
              ) : (
                <a href={project.repoUrl} target="_blank" rel="noopener noreferrer">
                  {project.title}
                </a>
              )}
            </h3>
            <p>{project.summary}</p>
          </li>
        ))}
      </ul>
      <p>
        <Link to={isEn ? '/en/projects' : '/projetos'}>
          {isEn ? 'See all projects and case studies' : 'Ver todos os projetos e estudos de caso'}
        </Link>
      </p>
    </section>
  );
}

// O mesmo HTML é montado pela blog-api (buildRecentPostsHtml): mude os dois juntos.
function RecentArticles({ isEn }: { isEn: boolean }) {
  const lang = isEn ? 'en' : 'pt-BR';
  const [initial] = useState(() => {
    const data = readInitialData();
    return data?.lang === lang ? data.recent : undefined;
  });
  const [loaded, setLoaded] = useState<{ lang: string; posts: RecentPost[] }>();

  useEffect(() => {
    let active = true;
    fetchPosts(lang).then((posts) => {
      if (active && posts.length) setLoaded({ lang, posts: posts.slice(0, RECENT_POSTS) });
    });
    return () => {
      active = false;
    };
  }, [lang]);

  const posts = loaded?.lang === lang ? loaded.posts : initial;
  // A blog-api troca este marcador pela lista antes de enviar a página.
  if (!posts?.length) return <div data-recent-posts="true" />;
  const base = isEn ? '/en/blog' : '/blog';

  return (
    <section className="featured recent" aria-labelledby="recent-heading">
      <h2 id="recent-heading">{isEn ? 'Recent articles' : 'Artigos recentes'}</h2>
      <ul className="featured-list">
        {posts.map((post) => (
          <li key={post.slug}>
            <h3>
              <Link to={`${base}/${post.slug}`}>{post.title}</Link>
            </h3>
            <p>{post.excerpt}</p>
          </li>
        ))}
      </ul>
      <p>
        <Link to={base}>{isEn ? 'See all articles' : 'Ver todos os artigos'}</Link>
      </p>
    </section>
  );
}

function HeroProfiles() {
  return (
    <span className="hero-profiles">
      <a href={ENTITY.socialProfiles.github} target="_blank" rel="noopener noreferrer me">
        GitHub
      </a>
      <a href={ENTITY.socialProfiles.linkedin} target="_blank" rel="noopener noreferrer me">
        LinkedIn
      </a>
    </span>
  );
}

export function HomePage() {
  const { pathname } = useLocation();
  const isEn = getLocaleFromPath(pathname) === 'en';

  if (isEn) {
    return (
      <article className="page-home">
        <section className="hero">
          <ProfilePhoto priority />
          <h1>Wescley Júnior — Software Developer &amp; Computer Engineering</h1>
          <p className="lead">
            I am <strong>{ENTITY.name}</strong>, a{' '}
            <strong>Computer Engineering student at UFCI/MG (formerly CEFET-MG)</strong>, Software
            Development Intern at <strong>EloGroup</strong>, software developer (Python, Java, C,
            and web), and <strong>Project Director at Commit Jr.</strong>
          </p>
          <div className="hero-actions">
            <Link to="/en/projects" className="btn btn-primary">
              View projects
            </Link>
            <Link to="/en/contact" className="btn btn-secondary">
              Contact
            </Link>
            <Link to="/en/about" className="btn btn-secondary">
              Full biography
            </Link>
             <HeroProfiles />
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
                Java, Python, and C at UFCI/MG (formerly CEFET-MG).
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

        <FeaturedProjects isEn={true} />
        <RecentArticles isEn={true} />
      </article>
    );
  }

  return (
    <article className="page-home">
      <section className="hero">
        <ProfilePhoto priority />
        <h1>Wescley Júnior — Desenvolvedor de Software &amp; Engenharia de Computação</h1>
        <p className="lead">
          Sou <strong>{ENTITY.name}</strong>, estudante de{' '}
          <strong>Engenharia de Computação na UFCI/MG (antigo CEFET-MG)</strong>, estagiário em
          desenvolvimento na <strong>EloGroup</strong>, desenvolvedor de software (Python, Java, C
          e web), e atuo como <strong>Diretor de Projetos na Commit Jr.</strong>
        </p>
        <div className="hero-actions">
          <Link to="/projetos" className="btn btn-primary">
            Ver projetos
          </Link>
          <Link to="/contato" className="btn btn-secondary">
            Contato
          </Link>
          <Link to="/sobre" className="btn btn-secondary">
            Biografia completa
          </Link>
           <HeroProfiles />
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
              Java, Python e Linguagem C na graduação da UFCI/MG (antigo CEFET-MG).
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

      <FeaturedProjects isEn={false} />
      <RecentArticles isEn={false} />
    </article>
  );
}
