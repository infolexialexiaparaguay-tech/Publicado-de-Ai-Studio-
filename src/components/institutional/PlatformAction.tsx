import React from 'react';
import { AppEntryIntent } from '../../config/integration';

interface PlatformActionProps {
  intent: AppEntryIntent;
  onFallbackAction: (intent: AppEntryIntent) => void;
  onNavigate?: () => void;
  className?: string;
  children: React.ReactNode;
}

/**
 * Acción unificada de navegación interna hacia el espacio de trabajo jurídico
 * de LEXIAPARAGUAY. Todas las herramientas operan integradas en la misma plataforma.
 */
export const PlatformAction: React.FC<PlatformActionProps> = ({
  intent,
  onFallbackAction,
  onNavigate,
  className = '',
  children,
}) => {
  return (
    <button
      type="button"
      onClick={() => {
        onNavigate?.();
        onFallbackAction(intent);
      }}
      className={className}
    >
      {children}
    </button>
  );
};
