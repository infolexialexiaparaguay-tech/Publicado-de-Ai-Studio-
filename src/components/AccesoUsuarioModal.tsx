import React, { useState } from 'react';
import { useParaguayClock } from './ContactRealtimeSection';

export interface UserSession {
  nombre: string;
  matricula: string;
  email: string;
  rol: 'Abogado Matriculado' | 'Estudiante de Derecho' | 'Operador de Justicia' | 'Particular';
  loginTimestamp: string;
}

interface AuthModalProps {
  onLoginSuccess: (user: UserSession) => void;
  onClose?: () => void;
}

export const AccesoUsuarioModal: React.FC<AuthModalProps> = ({ onLoginSuccess, onClose }) => {
  const { timeStr, dateStr } = useParaguayClock();

  const [mode, setMode] = useState<'login' | 'demo'>('login');
  const [nombre, setNombre] = useState('');
  const [matricula, setMatricula] = useState('');
  const [email, setEmail] = useState('');
  const [rol, setRol] = useState<UserSession['rol']>('Abogado Matriculado');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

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

      try {
        localStorage.setItem('lexia_user_session', JSON.stringify(sessionData));
      } catch (err) {
        console.warn('LocalStorage error:', err);
      }

      setIsLoading(false);
      onLoginSuccess(sessionData);
    }, 300);
  };

  const handleDemoAccess = (tipoRol: UserSession['rol']) => {
    setIsLoading(true);
    setTimeout(() => {
      const demoUser: UserSession = {
        nombre: tipoRol === 'Abogado Matriculado' ? 'Perfil Profesional (Demo)' : 'Perfil Consulta (Demo)',
        matricula: 'DEMO-LOCAL',
        email: 'sesion-local@lexiaparaguay.local',
        rol: tipoRol,
        loginTimestamp: `${dateStr} ${timeStr} (PY)`,
      };

      try {
        localStorage.setItem('lexia_user_session', JSON.stringify(demoUser));
      } catch {}

      setIsLoading(false);
      onLoginSuccess(demoUser);
    }, 250);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md">
      <div className="relative w-full max-w-[500px] bg-[#0f172a] text-white rounded-[24px] border border-slate-700/80 shadow-2xl overflow-hidden p-6 sm:p-8 max-h-[92vh] overflow-y-auto">
        <div className="relative z-10 flex items-center justify-between border-b border-slate-800 pb-4 mb-5">
          <div className="text-[11px] font-semibold tracking-wider uppercase text-[#C0C5CC] font-mono-tech">
            Sesión de Espacio de Trabajo · PY
          </div>

          <div className="flex items-center gap-2">
            <div className="text-[11px] font-mono-tech text-slate-300 bg-slate-900 px-2.5 py-1 rounded-md border border-slate-700">
              {timeStr || '12:00:00'} PY
            </div>
            {onClose && (
              <button
                type="button"
                onClick={onClose}
                aria-label="Cerrar ventana de acceso"
                className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 flex items-center justify-center text-sm cursor-pointer"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        <div className="relative z-10 text-center mb-6">
          <div className="flex items-center justify-center gap-3 mb-2">
            <img
              src="/assets/aistudio/IMG_20261030_214428_63322ba5.png"
              alt="LexIAParaguay"
              className="h-14 w-auto object-contain mx-auto rounded-lg"
            />
          </div>
          <h2 className="font-serif-display text-2xl font-semibold text-white tracking-tight">
            Perfil de Acceso al Espacio Jurídico
          </h2>
          <p className="text-xs text-slate-300 mt-1.5 max-w-sm mx-auto leading-relaxed">
            Configura tu sesión local de trabajo para personalizar tus escritos y expedientes en este navegador.
          </p>
        </div>

        <div className="relative z-10 flex bg-slate-900/90 p-1 rounded-xl border border-slate-800 mb-5">
          <button
            type="button"
            onClick={() => setMode('login')}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
              mode === 'login'
                ? 'bg-[#1d4ed8] text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Identificación profesional
          </button>
          <button
            type="button"
            onClick={() => setMode('demo')}
            className={`flex-1 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
              mode === 'demo'
                ? 'bg-[#1d4ed8] text-white'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Acceso demostrativo
          </button>
        </div>

        {mode === 'login' && (
          <form onSubmit={handleSubmit} className="relative z-10 space-y-3.5">
            {error && (
              <div className="p-3 rounded-xl bg-red-950/80 border border-red-500/70 text-red-200 text-xs">
                {error}
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 uppercase tracking-wide mb-1">
                Nombre y Apellido <span className="text-red-400">*</span>
              </label>
              <input
                type="text"
                required
                value={nombre}
                onChange={(e) => setNombre(e.target.value)}
                placeholder="Ej: Abg. Nombre y Apellido"
                className="w-full h-11 px-3.5 rounded-xl bg-white text-slate-900 placeholder-slate-400 border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 uppercase tracking-wide mb-1">
                  Matrícula CSJ (Opcional)
                </label>
                <input
                  type="text"
                  value={matricula}
                  onChange={(e) => setMatricula(e.target.value)}
                  placeholder="N° de matrícula"
                  className="w-full h-11 px-3.5 rounded-xl bg-white text-slate-900 placeholder-slate-400 border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm font-mono-tech"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-300 uppercase tracking-wide mb-1">
                  Rol / Perfil
                </label>
                <select
                  value={rol}
                  onChange={(e) => setRol(e.target.value as UserSession['rol'])}
                  className="w-full h-11 px-3 rounded-xl bg-white text-slate-900 border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs font-medium cursor-pointer"
                >
                  <option value="Abogado Matriculado">Abogado Matriculado</option>
                  <option value="Operador de Justicia">Operador de Justicia</option>
                  <option value="Estudiante de Derecho">Estudiante de Derecho</option>
                  <option value="Particular">Particular / Cliente</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 uppercase tracking-wide mb-1">
                Correo Electrónico <span className="text-red-400">*</span>
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="profesional@estudio.com.py"
                className="w-full h-11 px-3.5 rounded-xl bg-white text-slate-900 placeholder-slate-400 border border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-11 mt-2 rounded-lg bg-white text-[#0A1F3D] hover:bg-slate-100 font-semibold text-sm transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {isLoading ? 'Guardando perfil local...' : 'Ingresar al Espacio Jurídico'}
            </button>
          </form>
        )}

        {mode === 'demo' && (
          <div className="relative z-10 space-y-3 py-2">
            <p className="text-xs text-slate-300 text-center mb-3">
              Elige un perfil demostrativo local (los datos permanecen únicamente en este navegador):
            </p>

            <button
              type="button"
              onClick={() => handleDemoAccess('Abogado Matriculado')}
              disabled={isLoading}
              className="w-full p-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 flex items-center justify-between text-left transition cursor-pointer"
            >
              <div>
                <div className="font-semibold text-sm text-white">Perfil Profesional (Demo)</div>
                <div className="text-xs text-slate-400">Sesión demostrativa · Abogado Matriculado</div>
              </div>
              <span className="text-blue-300 text-xs font-semibold">Usar perfil →</span>
            </button>

            <button
              type="button"
              onClick={() => handleDemoAccess('Particular')}
              disabled={isLoading}
              className="w-full p-3.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 flex items-center justify-between text-left transition cursor-pointer"
            >
              <div>
                <div className="font-semibold text-sm text-white">Perfil Consulta (Demo)</div>
                <div className="text-xs text-slate-400">Sesión demostrativa · Consulta general</div>
              </div>
              <span className="text-emerald-300 text-xs font-semibold">Usar perfil →</span>
            </button>
          </div>
        )}

        <div className="relative z-10 mt-6 pt-4 border-t border-slate-800 text-center text-[11px] text-slate-400 leading-snug">
          Nota transparente: esta sesión se almacena localmente en tu navegador. La autenticación en la nube (Firebase / Supabase) puede activarse desde Configuración cuando cargues las credenciales del proyecto.
        </div>
      </div>
    </div>
  );
};
