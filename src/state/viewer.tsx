import { createContext, useContext, type ReactNode } from 'react';
import { can, type Action, type ActiveLinkLookup, type Resource, type Viewer } from '@/domain/access';

interface ViewerContextValue {
  readonly viewer: Viewer;
  readonly can: (action: Action, resource: Resource) => boolean;
}

const ViewerContext = createContext<ViewerContextValue | null>(null);

/** Quem está usando o app e o que pode fazer (mesmas regras das policies do banco). */
export function ViewerProvider({ viewer, isLinked, children }: { viewer: Viewer; isLinked: ActiveLinkLookup; children: ReactNode }) {
  const value: ViewerContextValue = { viewer, can: (action, resource) => can(viewer, action, resource, isLinked) };
  return <ViewerContext.Provider value={value}>{children}</ViewerContext.Provider>;
}

export function useViewer(): ViewerContextValue {
  const value = useContext(ViewerContext);
  if (value === null) throw new Error('useViewer precisa de <ViewerProvider>.');
  return value;
}
