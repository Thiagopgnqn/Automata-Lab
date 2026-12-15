import { Fragment } from 'react';
import { BLANK_SYMBOL } from '../../engine/core/types';

interface MonoTextProps {
  text: string;
  extraNames?: string[];
  className?: string;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Renderiza un texto corrido envolviendo nombres de estado (`q0`, `q_fin`, etc.),
 * símbolos del alfabeto (`ƀ`, letras sueltas en mayúscula, movimientos `I`/`D`/`P`,
 * conjuntos `Σ = {...}`, pares `(q0, Z)` y etiquetas `B;F,D`) en `JetBrains Mono`.
 */
export function MonoText({ text, extraNames = [], className }: MonoTextProps) {
  const cleanedExtras = Array.from(
    new Set(extraNames.map((n) => n.trim()).filter((n) => n.length >= 2)),
  ).sort((a, b) => b.length - a.length);

  const wordBoundaryLeft = '(?<![A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9_])';
  const wordBoundaryRight = '(?![A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9_])';

  const extraPattern =
    cleanedExtras.length > 0
      ? `${wordBoundaryLeft}(?:${cleanedExtras.map(escapeRegExp).join('|')})${wordBoundaryRight}|`
      : '';

  // Detecta tokens de estado (q0, q_fin o nombres propios del programa con límite de palabra),
  // símbolos de cinta, pares y notación formal sin capturar palabras comunes como "que" o "Máquina".
  const tokenRegex = new RegExp(
    `(${extraPattern}MT\\s*=\\s*\\([^)]+\\)|δ\\([^)]+\\)|\\([^(),\\s]+,\\s*[^(),\\s]+\\)|[A-Z${BLANK_SYMBOL}];[A-Z${BLANK_SYMBOL}],[IDP]|"[^"]+"|${wordBoundaryLeft}q(?:[0-9]+[A-Za-z0-9_]*|_[A-Za-z0-9_]+)${wordBoundaryRight}|\\{[^{}]+\\}|${BLANK_SYMBOL}|(?<![A-Za-zÁÉÍÓÚÜÑáéíóúüñ])[A-Z](?![A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9]))`,
    'g',
  );

  const parts = text.split(tokenRegex);

  return (
    <span className={className}>
      {parts.map((part, idx) => {
        if (!part) {
          return null;
        }
        // Solo los grupos capturados (índices impares tras split con grupo único) son tokens mono.
        const isToken = idx % 2 === 1;
        if (!isToken) {
          return <Fragment key={idx}>{part}</Fragment>;
        }
        return (
          <span
            key={idx}
            style={{
              fontFamily: 'var(--font-mono)',
              fontWeight: 600,
              fontSize: '0.94em',
            }}
          >
            {part}
          </span>
        );
      })}
    </span>
  );
}
