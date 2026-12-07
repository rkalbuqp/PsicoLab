import { HeartHandshake, LineChart, Shapes, UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { RepositoriesProvider } from './data/context';
import { createMemoryRepositories } from './data/memory';
import { EvolutionPage } from './ui/pages/EvolutionPage';
import { PatientLogPage } from './ui/pages/PatientLogPage';
import { SchemaBuilderPage } from './ui/pages/SchemaBuilderPage';
import { SignupPage } from './ui/pages/SignupPage';
import { AppShell, type NavItem } from './ui/templates/AppShell';

type PageKey = 'registrar' | 'evolucao' | 'quadro' | 'cadastro';

const NAV: ReadonlyArray<NavItem<PageKey>> = [
  { key: 'registrar', label: 'Registrar', icon: HeartHandshake },
  { key: 'evolucao', label: 'Evolução', icon: LineChart },
  { key: 'quadro', label: 'Quadro', icon: Shapes },
  { key: 'cadastro', label: 'Cadastro', icon: UserPlus },
];

/**
 * Navegação de demonstração sem login: reúne telas do paciente e do
 * psicólogo. Com autenticação, o papel do usuário decide o menu.
 */
export function App() {
  const repos = useMemo(() => createMemoryRepositories(), []);
  const [page, setPage] = useState<PageKey>('registrar');

  return (
    <RepositoriesProvider value={repos}>
      <AppShell items={NAV} active={page} onNavigate={setPage} fullBleed={page === 'quadro'}>
        {page === 'registrar' && <PatientLogPage />}
        {page === 'evolucao' && <EvolutionPage />}
        {page === 'quadro' && <SchemaBuilderPage />}
        {page === 'cadastro' && <SignupPage />}
      </AppShell>
    </RepositoriesProvider>
  );
}
