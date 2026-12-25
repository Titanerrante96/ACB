import { useCallback, useEffect, useState } from 'react';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { PracticePage } from './pages/PracticePage';
import { ProgressPage } from './pages/ProgressPage';
import { SubjectPage } from './pages/SubjectPage';

function parseHash(): string {
  const raw = window.location.hash.replace(/^#/, '');
  if (!raw || !raw.startsWith('/')) return '/';
  return raw;
}

export function App() {
  const [route, setRoute] = useState<string>(() => parseHash());

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash());
      window.scrollTo({ top: 0 });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((hash: string) => {
    if (window.location.hash === hash) {
      setRoute(parseHash());
      return;
    }
    window.location.hash = hash;
  }, []);

  let content = <HomePage onNavigate={navigate} />;

  if (route === '/progreso') {
    content = <ProgressPage onNavigate={navigate} />;
  } else if (route.startsWith('/asignatura/')) {
    const asignaturaId = decodeURIComponent(route.slice('/asignatura/'.length));
    content = <SubjectPage asignaturaId={asignaturaId} onNavigate={navigate} />;
  } else if (route.startsWith('/practica/')) {
    const subtemaId = decodeURIComponent(route.slice('/practica/'.length));
    content = <PracticePage subtemaId={subtemaId} onNavigate={navigate} />;
  }

  return (
    <Layout route={route} onNavigate={navigate}>
      {content}
    </Layout>
  );
}
export default App;
