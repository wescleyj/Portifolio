import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { AlternateUrlProvider } from './config/i18n';
import { HomePage } from './pages/HomePage';
import { SobrePage } from './pages/SobrePage';
import { ProjetosPage } from './pages/ProjetosPage';
import { ProjectPage } from './pages/ProjectPage';
import { BlogPage } from './pages/BlogPage';
import { BlogPostPage } from './pages/BlogPostPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ContatoPage } from './pages/ContatoPage';

const BlogStudioPage = lazy(() =>
  import('./pages/BlogStudioPage').then((m) => ({ default: m.BlogStudioPage })),
);

export function App() {
  return (
    <AlternateUrlProvider>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/sobre" element={<SobrePage />} />
          <Route path="/projetos" element={<ProjetosPage />} />
          <Route path="/projetos/:slug" element={<ProjectPage />} />
          <Route path="/blog" element={<BlogPage />} />
          <Route path="/blog/:slug" element={<BlogPostPage />} />
          <Route path="/contato" element={<ContatoPage />} />
          <Route path="/en" element={<HomePage />} />
          <Route path="/en/about" element={<SobrePage />} />
          <Route path="/en/projects" element={<ProjetosPage />} />
          <Route path="/en/projects/:slug" element={<ProjectPage />} />
          <Route path="/en/blog" element={<BlogPage />} />
          <Route path="/en/blog/:slug" element={<BlogPostPage />} />
          <Route path="/en/contact" element={<ContatoPage />} />
          <Route path="/_studio-wj9x4k2m" element={
              <Suspense fallback={null}>
                <BlogStudioPage />
              </Suspense>
            }
          />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Layout>
    </AlternateUrlProvider>
  );
}
