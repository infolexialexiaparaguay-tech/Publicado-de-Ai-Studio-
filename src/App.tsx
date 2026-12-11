import React, { useEffect, useState } from 'react';
import { AccesoUsuarioModal, type UserSession } from './components/AccesoUsuarioModal';
import {
  type WorkspaceSectionId,
} from './config/integration';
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
];

function parseSectionFromHash(): WorkspaceSectionId {
  if (typeof window === 'undefined') {
    return 'dashboard';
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
    try {
      const saved = localStorage.getItem('lexiaparaguay_theme');
      if (saved === 'dark' || saved === 'light') return saved;
    } catch {}
    return 'light';
  });

  const [currentUser, setCurrentUser] = useState<UserSession | null>(() => {
    try {
      const stored = localStorage.getItem('lexia_user_session');
      return stored ? (JSON.parse(stored) as UserSession) : null;
    } catch {
      return null;
    }
  });

  const [showAuthModal, setShowAuthModal] = useState(false);
  const [workspaceSection, setWorkspaceSection] = useState<WorkspaceSectionId>(() =>
    parseSectionFromHash()
  );

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('lexiaparaguay_theme', theme);
    } catch {}
  }, [theme]);

  useEffect(() => {
    const onHashChange = () => {
      const hash = window.location.hash;
      const next = parseSectionFromHash();
      setWorkspaceSection(next);
      if (hash && !hash.startsWith('#/')) {
        const targetId = hash.replace('#', '');
        setTimeout(() => {
          document.getElementById(targetId)?.scrollIntoView({ behavior: 'smooth' });
        }, 50);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const handleToggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const handleSelectSection = (section: WorkspaceSectionId) => {
    setWorkspaceSection(section);
    window.location.hash = section === 'dashboard' ? '#/inicio' : `#/${section}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = () => {
    try {
      localStorage.removeItem('lexia_user_session');
    } catch {}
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
