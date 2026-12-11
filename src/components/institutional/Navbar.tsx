import React, { useState } from 'react';
import { Menu, Moon, Sun, X, ArrowUpRight, UserCheck } from 'lucide-react';
import { AppEntryIntent } from '../../config/integration';
import { PlatformAction } from './PlatformAction';
import type { UserSession } from '../AccesoUsuarioModal';

interface NavbarProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onPlatformAction: (intent: AppEntryIntent) => void;
  currentUser?: UserSession | null;
  onOpenAuthModal?: () => void;
}

const NAV_LINKS = [
  { href: '#arquitectura', label: 'Ecosistema' },
  { href: '#modulos', label: 'Módulos' },
  { href: '#lexia-ai', label: 'LEXIA AI' },
  { href: '#biblioteca', label: 'Biblioteca' },
  { href: '#infraestructura', label: 'Tecnología' },
];

export const Navbar: React.FC<NavbarProps> = ({
  theme,
  onToggleTheme,
  onPlatformAction,
  currentUser,
  onOpenAuthModal,
}) => {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <header className="sticky top-0 z-40 border-b border-[#E4E7EC] dark:border-[#292D33] bg-white/90 dark:bg-[#111318]/90 backdrop-blur-md transition-colors">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Zone 1: Clean single-line brand wordmark */}
        <a
          href="#inicio"
          className="font-serif-display text-xl sm:text-[22px] font-semibold tracking-tight text-[#0A1F3D] dark:text-white whitespace-nowrap shrink-0 flex items-center gap-2.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A1F3D] dark:focus-visible:ring-[#C0C5CC] rounded"
        >
          <svg
            width="22"
            height="22"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden="true"
            className="text-[#0A1F3D] dark:text-[#C0C5CC] shrink-0"
          >
            <path
              d="M12 3v18M7 21h10M4 7h16M4 7l-2.5 5.5a3 3 0 0 0 5 0L4 7Zm16 0l-2.5 5.5a3 3 0 0 0 5 0L20 7Z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>LEXIAPARAGUAY</span>
        </a>

        {/* Zone 2: 5 concise single-line navigation links */}
        <nav
          aria-label="Navegación principal"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#292D33] dark:text-[#C0C5CC]"
        >
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="whitespace-nowrap shrink-0 py-1 hover:text-[#0A1F3D] dark:hover:text-white hover:underline underline-offset-4 decoration-[#C0C5CC] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A1F3D] rounded"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Theme switcher + Account + Primary action */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
            className="h-10 w-10 inline-flex items-center justify-center rounded-lg border border-[#E4E7EC] dark:border-[#292D33] text-[#292D33] dark:text-[#C0C5CC] hover:bg-[#F6F7F9] dark:hover:bg-[#181B22] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A1F3D]"
          >
            {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          {onOpenAuthModal && (
            <button
              type="button"
              onClick={onOpenAuthModal}
              className="hidden md:inline-flex items-center gap-1.5 px-3 py-2 min-h-[40px] rounded-lg border border-[#E4E7EC] dark:border-[#292D33] text-[#292D33] dark:text-[#C0C5CC] hover:bg-[#F6F7F9] dark:hover:bg-[#181B22] text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="max-w-[120px] truncate">
                {currentUser ? currentUser.nombre : 'Perfil local'}
              </span>
            </button>
          )}

          <PlatformAction
            intent="lexia_ai"
            onFallbackAction={onPlatformAction}
            className="hidden sm:inline-flex items-center gap-2 px-4 py-2 min-h-[40px] rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] text-xs font-semibold tracking-wide hover:bg-[#13325f] dark:hover:bg-[#E4E7EC] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0A1F3D]"
          >
            <span>Ingresar a LEXIA AI</span>
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </PlatformAction>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Cerrar menú' : 'Abrir menú'}
            aria-expanded={mobileOpen}
            className="lg:hidden h-10 w-10 inline-flex items-center justify-center rounded-lg border border-[#E4E7EC] dark:border-[#292D33] text-[#111318] dark:text-white cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-[#E4E7EC] dark:border-[#292D33] bg-white dark:bg-[#111318] px-4 py-4 space-y-2">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              onClick={() => setMobileOpen(false)}
              className="block py-2.5 px-3 rounded-lg text-sm font-medium text-[#292D33] dark:text-[#C0C5CC] hover:bg-[#F6F7F9] dark:hover:bg-[#181B22]"
            >
              {link.label}
            </a>
          ))}
          <div className="pt-2 border-t border-[#E4E7EC] dark:border-[#292D33] flex flex-col gap-2">
            <PlatformAction
              intent="lexia_ai"
              onNavigate={() => setMobileOpen(false)}
              onFallbackAction={(intent) => {
                setMobileOpen(false);
                onPlatformAction(intent);
              }}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-lg bg-[#0A1F3D] dark:bg-white text-white dark:text-[#111318] text-sm font-semibold text-center cursor-pointer flex items-center justify-center"
            >
              Ingresar a LEXIA AI
            </PlatformAction>
            <PlatformAction
              intent="workspace"
              onNavigate={() => setMobileOpen(false)}
              onFallbackAction={(intent) => {
                setMobileOpen(false);
                onPlatformAction(intent);
              }}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-lg border border-[#E4E7EC] dark:border-[#292D33] text-[#111318] dark:text-white text-sm font-medium text-center cursor-pointer flex items-center justify-center"
            >
              Abrir Espacio Jurídico Completo
            </PlatformAction>
          </div>
        </div>
      )}
    </header>
  );
};
