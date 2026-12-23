import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { App } from './App';
import { SITE_ROUTES } from './config/routes';
import { documentTitle, renderFallbackHeadTags, renderHeadTags, SITE_URL } from './config/seo';
import { caseStudyPath, CASE_STUDIES } from './data/caseStudies';
import { PROJECTS_EN, PROJECTS_PT } from './data/projects';

export { documentTitle, renderFallbackHeadTags, SITE_ROUTES };

/** Linhas sobre as páginas de projeto, acrescentadas ao llms.txt. */
export function renderProjectsLlms(): string {
  if (!CASE_STUDIES.length) return '';
  const lines = CASE_STUDIES.flatMap((study) =>
    ([['pt-BR', PROJECTS_PT], ['en', PROJECTS_EN]] as const).map(([lang, projects]) => {
      const project = projects.find((p) => p.slug === study.slug)!;
      return `- [${project.title}](${SITE_URL}${caseStudyPath(study.slug, lang)}): ${project.summary}`;
    }),
  );
  return `\n## Estudos de caso / Case studies\n\n${lines.join('\n')}\n`;
}

export function render(url: string) {
  const html = renderToString(
    <StrictMode>
      <StaticRouter location={url}>
        <App />
      </StaticRouter>
    </StrictMode>,
  );

  const head = renderHeadTags(url, html);
  return { html, head };
}
