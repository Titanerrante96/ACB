import type { ReactNode } from 'react';

interface LayoutProps {
  route: string;
  onNavigate: (hash: string) => void;
  children: ReactNode;
}

export function Layout({ route, onNavigate, children }: LayoutProps) {
  const isHome = route === '/' || route.startsWith('/asignatura') || route.startsWith('/practica');
  const isProgress = route === '/progreso';

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: 'var(--color-bg)', color: 'var(--color-text)' }}
    >
      <header
        className="sticky top-0 z-20 border-b"
        style={{
          backgroundColor: 'var(--color-surface)',
          borderColor: 'var(--color-border)',
        }}
      >
        <div className="max-w-2xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => onNavigate('#/')}
            className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer"
          >
            <img
              src="./logo-acb.svg"
              alt="Academia de Ciencias Básicas"
              className="w-8 h-8 rounded shrink-0"
            />
            <div className="min-w-0 leading-tight">
              <div
                className="text-sm font-semibold truncate"
                style={{ color: 'var(--color-primary)' }}
              >
                Problemario ITESG
              </div>
              <div
                className="text-[11px] truncate"
                style={{ color: 'var(--color-text-muted)' }}
              >
                Ciencias Básicas
              </div>
            </div>
          </button>

          <nav className="flex items-center gap-1 shrink-0" aria-label="Navegación principal">
            <button
              type="button"
              onClick={() => onNavigate('#/')}
              className="px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors"
              style={{
                backgroundColor: isHome ? 'var(--color-primary-soft)' : 'transparent',
                color: isHome ? 'var(--color-primary)' : 'var(--color-text-muted)',
              }}
            >
              Inicio
            </button>
            <button
              type="button"
              onClick={() => onNavigate('#/progreso')}
              className="px-3 py-1.5 rounded-md text-xs font-medium cursor-pointer transition-colors"
              style={{
                backgroundColor: isProgress ? 'var(--color-primary-soft)' : 'transparent',
                color: isProgress ? 'var(--color-primary)' : 'var(--color-text-muted)',
              }}
            >
              Progreso
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1 w-full max-w-2xl mx-auto px-4 py-5 pb-12">
        {children}
      </main>

      <footer
        className="border-t py-4 px-4 text-center text-xs"
        style={{
          borderColor: 'var(--color-border)',
          color: 'var(--color-text-muted)',
          backgroundColor: 'var(--color-surface)',
        }}
      >
        <p className="m-0">
          Academia de Ciencias Básicas · ITESG · Prototipo local (Modo Invitado)
        </p>
        <p className="m-0 mt-1 text-[11px]">
          Práctica formativa sin valor calificable. Progreso guardado solo en este navegador.
        </p>
      </footer>
    </div>
  );
}
