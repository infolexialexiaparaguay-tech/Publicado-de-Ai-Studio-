import React, { useState } from 'react';
import { OFFICIAL_LOGOS } from '../data/institutionalContent';
import { useParaguayClock } from './ContactRealtimeSection';
import { persistenceService, setWorkspaceScope } from '../services/persistence';

export interface UserSession {
  nombre: string;
  matricula: string;
  email: string;
  rol: 'Abogado Matriculado' | 'Estudiante de Derecho' | 'Operador de Justicia' | 'Particular';
  loginTimestamp: string;
}

interface AuthModalProps {
  theme?: 'light' | 'dark';
  onLoginSuccess: (user: UserSession) => void;
  onClose?: () => void;
}

export const AccesoUsuarioModal: React.FC<AuthModalProps> = ({
  theme = 'light',
  onLoginSuccess,
  onClose,
}) => {
  const { timeStr, dateStr } = useParaguayClock();

  const [mode, setMode] = useState<'login' | 'demo'>('login');
  const [nombre, setNombre] = useState('');
  const [matricula, setMatricula] = useState('');
  const [email, setEmail] = useState('');
  const [rol, setRol] = useState<UserSession['rol']>('Abogado Matriculado');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const logoSrc = theme === 'dark' ? OFFICIAL_LOGOS.dark : OFFICIAL_LOGOS.light;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nombre.trim()) {
      setError('Por favor, ingresá tu nombre completo.');
      return;
    }
    if (!email.trim() || !email.includes('@')) {
      setError('Por favor, ingresá un correo electrónico válido.');
      return;
    }

    setIsLoading(true);
    setError('');

    setTimeout(() => {
      const sessionData: UserSession = {
        nombre: nombre.trim(),
        matricula: matricula.trim() || 'Sin matrícula registrada',
        email: email.trim(),
        rol,
        loginTimestamp: `${dateStr} ${timeStr} (PY)`,
      };

      setWorkspaceScope(sessionData.email);
      persistenceService.write('session', sessionData);

      setIsLoading(false);
      onLoginSuccess(sessionData);
    }, 300);
  };

  const handleDemoAccess = (tipoRol: UserSession['rol']) => {
    setIsLoading(true);
    setTimeout(() => {
      const demoUser: UserSession = {
        nombre:
          tipoRol === 'Abogado Matriculado'
            ? 'Perfil Profesional (Demo)'
            : 'Perfil Consulta (Demo)',
        matricula: 'DEMO-LOCAL',
        email: 'sesion-local@lexiaparaguay.local',
        rol: tipoRol,
        loginTimestamp: `${dateStr} ${timeStr} (PY)`,
      };

      setWorkspaceScope(demoUser.email);
      persistenceService.write('session', demoUser);

      setIsLoading(false);
      onLoginSuccess(demoUser);
    }, 250);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-md">
      <div className="relative w-full max-w-[500px] lex-card rounded-[28px] text-[var(--text)] overflow-hidden p-6 sm:p-8 max-h-[92vh] overflow-y-auto">
        <div className="flex items-center justify-between border-b border-[var(--border)] pb-4 mb-5">
          <div className="text-[11px] font-semibold tracking-wider uppercase lex-gold-text font-mono-tech">
            Sesión de Espacio Jurídico · PY
          </div>

          <div className="flex items-center gap-2">
            <div className="text-[11px] font-mono-tech text-[var(--text-2)] bg-[var(--surface-2)] px-2.5 py-1 rounded-lg border border-[var(--border)]">
              {timeStr || '12:00:00'} PY
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar ventana de acceso"
                className="w-9 h-9 rounded-xl bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--border-2)] text-[var(--text-2)] flex items-center justify-center text-sm cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        <div className="text-center mb-6">
          <div className="flex items-center justify-center mb-3">
            <div className="h-16 w-16 rounded-2xl overflow-hidden border border-[var(--border)] bg-white dark:bg-[#05070F] p-1 shadow-sm">
              <img
                src={logoSrc}
                alt="LEXPY · LexIAParaguay"
                className="h-full w-full object-contain"
              />
            </div>
          </div>
          <h2 className="font-serif-display text-2xl font-semibold text-[var(--text)] tracking-tight">
            Perfil de Acceso al Espacio Jurídico
          </h2>
          <p className="text-xs text-[var(--text-2)] mt-1.5 max-w-sm mx-auto leading-relaxed">
            Configura tu sesión local de trabajo para personalizar tus escritos y expedientes en
            este navegador.
          </p>
        </div>

        <div className="flex bg-[var(--surface-2)] p-1 rounded-2xl border border-[var(--border)] mb-5">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              mode === 'login'
                ? 'bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F]'
                : 'text-[var(--text-2)] hover:text-[var(--text)]'
            }`}
          >
            Identificación profesional
          </button>
          <button
            type="button"
            onClick={() => setMode('demo')}
            className={`flex-1 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer ${
              mode === 'demo'
                ? 'bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F]'
                : 'text-[var(--text-2)] hover:text-[var(--text)]'
            }`}
          >
            Acceso demostrativo
          </button>
        </div>

        {mode === 'login' && (
          <form onSubmit={handleSubmit} className="space-y-3.5">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 dark:bg-red-950/60 border border-red-300 dark:border-red-600/60 text-red-800 dark:text-red-200 text-xs">
                {error}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-3)] uppercase tracking-wide mb-1">
                Nombre y Apellido <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej: Abg. Nombre y Apellido"
                className="w-full h-11 px-3.5 rounded-xl bg-[var(--surface-2)] text-[var(--text)] placeholder-[var(--text-3)] border border-[var(--border)] focus:outline-none focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-3)] uppercase tracking-wide mb-1">
                  Matrícula CSJ (Opcional)
                </label>
                <input
                  type="text"
                  value={matricula}
                  onChange={(e) => setMatricula(e.target.value)}
                  placeholder="N° de matrícula"
                  className="w-full h-11 px-3.5 rounded-xl bg-[var(--surface-2)] text-[var(--text)] placeholder-[var(--text-3)] border border-[var(--border)] focus:outline-none focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-sm font-mono-tech"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[var(--text-3)] uppercase tracking-wide mb-1">
                  Rol / Perfil
                </label>
                <select
                  value={rol}
                  onChange={(e) => setRol(e.target.value as UserSession['rol'])}
                  className="w-full h-11 px-3 rounded-xl bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] focus:outline-none focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-xs font-medium cursor-pointer"
                >
                  <option value="Abogado Matriculado">Abogado Matriculado</option>
                  <option value="Operador de Justicia">Operador de Justicia</option>
                  <option value="Estudiante de Derecho">Estudiante de Derecho</option>
                  <option value="Particular">Particular / Cliente</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[var(--text-3)] uppercase tracking-wide mb-1">
                Correo Electrónico <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="profesional@estudio.com.py"
                className="w-full h-11 px-3.5 rounded-xl bg-[var(--surface-2)] text-[var(--text)] placeholder-[var(--text-3)] border border-[var(--border)] focus:outline-none focus:border-[#2F5FFF] dark:focus:border-[#D6B25E] text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 mt-2 rounded-xl bg-[#0B1020] dark:bg-[#D6B25E] text-white dark:text-[#05070F] hover:opacity-90 font-semibold text-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? 'Guardando perfil local...' : 'Ingresar al Espacio Jurídico'}
            </button>
          </form>
        )}

        {mode === 'demo' && (
          <div className="space-y-3 py-2">
            <p className="text-xs text-[var(--text-2)] text-center mb-3">
              Elige un perfil demostrativo local (los datos permanecen únicamente en este navegador):
            </p>

            <button
              type="button"
              onClick={() => handleDemoAccess('Abogado Matriculado')}
              disabled={isLoading}
              className="w-full p-4 rounded-2xl bg-[var(--surface-2)] hover:border-[#2F5FFF] dark:hover:border-[#D6B25E] border border-[var(--border)] flex items-center justify-between text-left transition cursor-pointer"
            >
              <div>
                <div className="font-semibold text-sm text-[var(--text)]">
                  Perfil Profesional (Demo)
                </div>
                <div className="text-xs text-[var(--text-3)]">
                  Sesión demostrativa · Abogado Matriculado
                </div>
              </div>
              <span className="text-[#2F5FFF] dark:text-[#E7C878] text-xs font-semibold">
                Usar perfil →
              </span>
            </button>

            <button
              type="button"
              onClick={() => handleDemoAccess('Particular')}
              disabled={isLoading}
              className="w-full p-4 rounded-2xl bg-[var(--surface-2)] hover:border-[#2F5FFF] dark:hover:border-[#D6B25E] border border-[var(--border)] flex items-center justify-between text-left transition cursor-pointer"
            >
              <div>
                <div className="font-semibold text-sm text-[var(--text)]">
                  Perfil Consulta (Demo)
                </div>
                <div className="text-xs text-[var(--text-3)]">
                  Sesión demostrativa · Consulta general
                </div>
              </div>
              <span className="text-emerald-700 dark:text-emerald-300 text-xs font-semibold">
                Usar perfil →
              </span>
            </button>
          </div>
        )}

        <div className="mt-6 pt-4 border-t border-[var(--border)] text-center text-[11px] text-[var(--text-3)] leading-snug">
          Nota transparente: tu sesión se guarda mediante la capa abstracta de persistencia
          (respaldo local inmediato y sincronización automática con Supabase si el entorno tiene
          credenciales configuradas).
        </div>
      </div>
    </div>
  );
};
