import React, { useEffect, useState } from 'react';
import { AccesoUsuarioModal, type UserSession } from './components/AccesoUsuarioModal';
import {
  type WorkspaceSectionId,
} from './config/integration';
import { persistenceService, setWorkspaceScope } from './services/persistence';
import ExistingAppWorkspace from './ExistingAppWorkspace';

const VALID_WORKSPACE_SECTIONS: WorkspaceSectionId[] = [
  'dashboard',
  'chat',
  'investigacion',
  'biblioteca',
  'documentos',
  'redactor',
  'expedientes',
  'herramientas',
  'automatizaciones',
  'modulos',
  'configuracion',
  'audit',
];

function parseSectionFromLocation(): WorkspaceSectionId {
  if (typeof window === 'undefined') {
    return 'dashboard';
  }
  const pathname = window.location.pathname.replace(/\/+$/, '');
  if (pathname === '/audit' || pathname === '/docs' || pathname === '/auditoria') {
    return 'audit';
  }
  const hash = window.location.hash;
  if (!hash || hash === '#/' || hash === '#/inicio' || hash === '#/app-existente') {
    return 'dashboard';
  }
  if (hash.startsWith('#/plataforma/')) {
    const seg = hash.replace('#/plataforma/', '') as WorkspaceSectionId;
    if (VALID_WORKSPACE_SECTIONS.includes(seg)) {
      return seg;
    }
    return 'dashboard';
  }
  if (hash.startsWith('#/')) {
    const seg = hash.replace('#/', '') as WorkspaceSectionId;
    if (VALID_WORKSPACE_SECTIONS.includes(seg)) {
      return seg;
    }
  }
  // Hash ancla dentro de Inicio (#arquitectura, #modulos, #lexia-ai, etc.)
  return 'dashboard';
}

export default function App() {
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = persistenceService.readSync<'light' | 'dark'>('theme', 'light');
    return saved === 'dark' ? 'dark' : 'light';
  });

  const [currentUser, setCurrentUser] = useState<UserSession | null>(() => {
    const stored = persistenceService.readSync<UserSession | null>('session', null);
    if (stored?.email) setWorkspaceScope(stored.email);
    return stored;
  });

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [workspaceSection, setWorkspaceSection] = useState<WorkspaceSectionId>(() =>
    parseSectionFromLocation()
  );

  useEffect(() => {
    let active = true;
    void persistenceService.hydrate<UserSession>('session').then((remoteUser) => {
      if (active && remoteUser && remoteUser.email) {
        setWorkspaceScope(remoteUser.email);
        setCurrentUser(remoteUser);
      }
    });
    void persistenceService.hydrate<'light' | 'dark'>('theme').then((remoteTheme) => {
      if (active && (remoteTheme === 'dark' || remoteTheme === 'light')) {
        setTheme(remoteTheme);
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    persistenceService.write('theme', theme);
  }, [theme]);

  useEffect(() => {
    const onRouteChange = () => {
      const hash = window.location.hash;
      const next = parseSectionFromLocation();
      setWorkspaceSection(next);
      if (hash && !hash.startsWith('#/')) {
        const targetId = hash.replace('#', '');
        setTimeout(() => {
          document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
        }, 50);
      }
    };
    window.addEventListener('hashchange', onRouteChange);
    window.addEventListener('popstate', onRouteChange);
    return () => {
      window.removeEventListener('hashchange', onRouteChange);
      window.removeEventListener('popstate', onRouteChange);
    };
  }, []);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleSelectSection = (section: WorkspaceSectionId) => {
    setWorkspaceSection(section);
    if (section === 'audit') {
      window.history.pushState(null, '', '/audit');
    } else {
      const targetHash = section === 'dashboard' ? '#/inicio' : `#/${section}`;
      if (window.location.pathname !== '/') {
        window.history.pushState(null, '', `/${targetHash}`);
      } else {
        window.location.hash = targetHash;
      }
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    persistenceService.remove('session');
    setWorkspaceScope('default');
    setCurrentUser(null);
  };

  return (
    <>
      <ExistingAppWorkspace
        activeSection={workspaceSection}
        onSelectSection={handleSelectSection}
        theme={theme}
        onToggleTheme={handleToggleTheme}
        currentUser={currentUser}
        onOpenAuthModal={() => setShowAuthModal(true)}
        onLogout={handleLogout}
      />

      {showAuthModal && (
        <AccesoUsuarioModal
          theme={theme}
          onLoginSuccess={(user) => {
            setCurrentUser(user);
            setShowAuthModal(false);
          }}
          onClose={() => setShowAuthModal(false)}
        />
      )}
    </>
  );
}
