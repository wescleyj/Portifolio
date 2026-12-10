import { Route, Routes } from 'react-router-dom';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { SobrePage } from './pages/SobrePage';
import { ProjetosPage } from './pages/ProjetosPage';
import { BlogPage } from './pages/BlogPage';
import { BlogPostPage } from './pages/BlogPostPage';
import { BlogStudioPage } from './pages/BlogStudioPage';
import { ContatoPage } from './pages/ContatoPage';

export function App() {
  return (
    <Layout>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/sobre" element={<SobrePage />} />
        <Route path="/projetos" element={<ProjetosPage />} />
        <Route path="/blog" element={<BlogPage />} />
        <Route path="/blog/:slug" element={<BlogPostPage />} />
        <Route path="/contato" element={<ContatoPage />} />
        <Route path="/_studio-wj9x4k2m" element={<BlogStudioPage />} />
        <Route path="*" element={<HomePage />} />
      </Routes>
    </Layout>
  );
}
