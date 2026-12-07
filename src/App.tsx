import { BookHeart, HeartHandshake, LineChart, MessagesSquare, Shapes, ShieldCheck, UserPlus } from 'lucide-react';
import { useMemo, useState } from 'react';
import { RepositoriesProvider } from './data/context';
import { createMemoryRepositories, DEMO_PATIENT_ID, DEMO_PSYCHOLOGIST_ID, isDemoLinked } from './data/memory';
import { can, type Resource, type Viewer } from './domain/access';
import { ViewerProvider } from './state/viewer';
import { ConversationPage } from './ui/pages/ConversationPage';
import { EvolutionPage } from './ui/pages/EvolutionPage';
import { NotebookPage } from './ui/pages/NotebookPage';
import { PrivacyPage } from './ui/pages/PrivacyPage';
import { PatientLogPage } from './ui/pages/PatientLogPage';
import { SchemaBuilderPage } from './ui/pages/SchemaBuilderPage';
import { SignupPage } from './ui/pages/SignupPage';
import { ChoiceGroup } from './ui/cells';
import { AppShell, type NavItem } from './ui/templates/AppShell';

type PageKey = 'registrar' | 'caderno' | 'conversa' | 'evolucao' | 'quadro' | 'privacidade' | 'cadastro';
type Role = Viewer['role'];

/**
 * Cada página declara o recurso que precisa ler. O menu mostra só o que a
 * política de acesso permite: o paciente nunca vê Evolução nem Quadro.
 */
const PAGES: ReadonlyArray<NavItem<PageKey> & { readonly requires: Resource | 'paciente' | 'livre' }> = [
  { key: 'registrar', label: 'Registrar', icon: HeartHandshake, requires: 'paciente' },
  { key: 'caderno', label: 'Caderno', icon: BookHeart, requires: { kind: 'caderno_diario', patientId: DEMO_PATIENT_ID } },
  { key: 'conversa', label: 'Conversa', icon: MessagesSquare, requires: { kind: 'mensagem', patientId: DEMO_PATIENT_ID, psychologistId: DEMO_PSYCHOLOGIST_ID, author: 'paciente' } },
  { key: 'evolucao', label: 'Evolução', icon: LineChart, requires: { kind: 'evolucao', patientId: DEMO_PATIENT_ID } },
  { key: 'quadro', label: 'Quadro', icon: Shapes, requires: { kind: 'quadro', ownerId: DEMO_PSYCHOLOGIST_ID } },
  { key: 'privacidade', label: 'Privacidade', icon: ShieldCheck, requires: 'livre' },
  { key: 'cadastro', label: 'Cadastro', icon: UserPlus, requires: 'livre' },
];

const VIEWERS: Record<Role, Viewer> = {
  paciente: { role: 'paciente', id: DEMO_PATIENT_ID },
  psicologo: { role: 'psicologo', id: DEMO_PSYCHOLOGIST_ID, crpStatus: 'verificado' },
};

const allowed = (viewer: Viewer, requires: Resource | 'paciente' | 'livre'): boolean =>
  requires === 'livre' ? true : requires === 'paciente' ? viewer.role === 'paciente' : can(viewer, 'ler', requires, isDemoLinked);

/**
 * Demonstração sem login: a troca "Ver como" simula as duas contas. Com
 * autenticação real, o papel vem da sessão e não há troca.
 */
export function App() {
  const repos = useMemo(() => createMemoryRepositories(), []);
  const [role, setRole] = useState<Role>('paciente');
  const [page, setPage] = useState<PageKey>('registrar');
  const viewer = VIEWERS[role];
  const items = PAGES.filter((p) => allowed(viewer, p.requires));
  const current = items.some((i) => i.key === page) ? page : (items[0]?.key ?? 'cadastro');

  const switchRole = (next: Role) => {
    setRole(next);
    setPage(next === 'paciente' ? 'registrar' : 'evolucao');
  };

  return (
    <RepositoriesProvider value={repos}>
      <ViewerProvider viewer={viewer} isLinked={isDemoLinked}>
        <AppShell
          items={items}
          active={current}
          onNavigate={setPage}
          fullBleed={current === 'quadro'}
          navHeader={
            <ChoiceGroup<Role> legend="Ver como (demonstração)" value={role} onChange={switchRole} options={[
              { value: 'paciente', label: 'Paciente' }, { value: 'psicologo', label: 'Psicóloga' },
            ]} />
          }
        >
          {current === 'registrar' && <PatientLogPage />}
          {current === 'caderno' && <NotebookPage />}
          {current === 'conversa' && <ConversationPage />}
          {current === 'evolucao' && <EvolutionPage />}
          {current === 'quadro' && <SchemaBuilderPage />}
          {current === 'privacidade' && <PrivacyPage />}
          {current === 'cadastro' && <SignupPage />}
        </AppShell>
      </ViewerProvider>
    </RepositoriesProvider>
  );
}
