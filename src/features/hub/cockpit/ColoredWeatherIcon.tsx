'use client';

import React, { useId } from 'react';
import { weatherGlyph } from './weatherGlyph';

export interface ColoredWeatherIconProps {
  code?: number | null;
  size?: number;
  className?: string;
}

/**
 * Icônes météo vectorielles colorées et légèrement animées (Apple Weather / Liquid Glass).
 * Chaque famille WMO possède ses propres dégradés chauds/froids et micro-mouvements CSS.
 */
export function ColoredWeatherIcon({ code = 0, size = 38, className }: ColoredWeatherIconProps) {
  const uid = useId().replace(/:/g, '');
  const family = weatherGlyph(code ?? 0);

  return (
    <span
      className={className}
      style={{
        display: 'inline-grid',
        placeItems: 'center',
        width: size,
        height: size,
        flex: 'none',
      }}
      aria-hidden="true"
    >
      <svg
        width={size}
        height={size}
        viewBox="0 0 48 48"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ overflow: 'visible' }}
      >
        <defs>
          <radialGradient id={`sun-${uid}`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#FFF08A" />
            <stop offset="55%" stopColor="#FFB938" />
            <stop offset="100%" stopColor="#F5821F" />
          </radialGradient>
          <linearGradient id={`cloudLight-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" />
            <stop offset="70%" stopColor="#E6EFF6" />
            <stop offset="100%" stopColor="#C8D9E8" />
          </linearGradient>
          <linearGradient id={`cloudStorm-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#94A8BA" />
            <stop offset="100%" stopColor="#5D7387" />
          </linearGradient>
          <linearGradient id={`rain-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#66C7F4" />
            <stop offset="100%" stopColor="#2176B8" />
          </linearGradient>
          <linearGradient id={`bolt-${uid}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFE45E" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
          <filter id={`glow-${uid}`} x="-25%" y="-25%" width="150%" height="150%">
            <feGaussianBlur stdDeviation="2.2" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {family === 'sun' && (
          <g filter={`url(#glow-${uid})`}>
            <g
              stroke="#FFB627"
              strokeWidth="2.8"
              strokeLinecap="round"
              opacity="0.9"
            >
              <animateTransform
                attributeName="transform"
                type="rotate"
                from="0 24 24"
                to="360 24 24"
                dur="28s"
                repeatCount="indefinite"
              />
              <line x1="24" y1="4.5" x2="24" y2="9.5" />
              <line x1="24" y1="38.5" x2="24" y2="43.5" />
              <line x1="4.5" y1="24" x2="9.5" y2="24" />
              <line x1="38.5" y1="24" x2="43.5" y2="24" />
              <line x1="10.2" y1="10.2" x2="13.8" y2="13.8" />
              <line x1="34.2" y1="34.2" x2="37.8" y2="37.8" />
              <line x1="37.8" y1="10.2" x2="34.2" y2="13.8" />
              <line x1="13.8" y1="34.2" x2="10.2" y2="37.8" />
            </g>
            <circle cx="24" cy="24" r="10.5" fill={`url(#sun-${uid})`}>
              <animate attributeName="r" values="10.3;10.9;10.3" dur="4s" repeatCount="indefinite" />
            </circle>
          </g>
        )}

        {family === 'cloud-sun' && (
          <g>
            <circle cx="31" cy="16" r="8.5" fill={`url(#sun-${uid})`} filter={`url(#glow-${uid})`}>
              <animate attributeName="r" values="8.2;8.9;8.2" dur="4.2s" repeatCount="indefinite" />
            </circle>
            <path
              d="M15 35H34.5C38.6 35 42 31.8 42 27.8C42 24 39.1 21 35.4 20.6C34 15.6 29.4 12 24 12C17.4 12 12 17.3 12 23.8C8.6 24.4 6 27.3 6 30.8C6 33.2 8.2 35 15 35Z"
              fill={`url(#cloudLight-${uid})`}
              stroke="rgba(255,255,255,0.9)"
              strokeWidth="1"
            >
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 0; 1.2 0; 0 0"
                dur="5.5s"
                repeatCount="indefinite"
              />
            </path>
          </g>
        )}

        {family === 'cloud' && (
          <g>
            <path
              d="M18 30H37C40.3 30 43 27.5 43 24.3C43 21.4 40.7 19 37.8 18.7C36.7 14.9 33.2 12 29 12C24.2 12 20.3 15.7 20 20.4C17.3 20.9 15.2 23.2 15.2 26C15.2 28.2 16.4 30 18 30Z"
              fill="#C7D7E5"
              opacity="0.82"
            />
            <path
              d="M13 37H33.5C37.6 37 41 33.8 41 29.8C41 26 38.1 23 34.4 22.6C33 17.6 28.4 14 23 14C16.4 14 11 19.3 11 25.8C7.6 26.4 5 29.3 5 32.8C5 35.2 7.2 37 13 37Z"
              fill={`url(#cloudLight-${uid})`}
              stroke="rgba(255,255,255,0.9)"
              strokeWidth="1"
            >
              <animateTransform
                attributeName="transform"
                type="translate"
                values="0 0; 1.4 0; 0 0"
                dur="6s"
                repeatCount="indefinite"
              />
            </path>
          </g>
        )}

        {family === 'cloud-fog' && (
          <g>
            <path
              d="M13 28H34C37.6 28 40.5 25.2 40.5 21.7C40.5 18.5 38 15.8 34.7 15.4C33.4 11.2 29.5 8 24.8 8C19 8 14.4 12.6 14.4 18.2C11.4 18.8 9 21.3 9 24.4C9 26.4 10.6 28 13 28Z"
              fill={`url(#cloudLight-${uid})`}
            />
            <g stroke="#8AA4B8" strokeWidth="2.8" strokeLinecap="round" opacity="0.88">
              <line x1="9" y1="33" x2="36" y2="33">
                <animate attributeName="x1" values="9;12;9" dur="4s" repeatCount="indefinite" />
              </line>
              <line x1="13" y1="38.5" x2="39" y2="38.5">
                <animate attributeName="x2" values="39;35;39" dur="4.5s" repeatCount="indefinite" />
              </line>
            </g>
          </g>
        )}

        {(family === 'cloud-drizzle' || family === 'cloud-rain') && (
          <g>
            <path
              d="M13 29H34.5C38.4 29 41.5 26 41.5 22.2C41.5 18.7 38.8 15.8 35.3 15.4C33.9 10.8 29.6 7.5 24.5 7.5C18.3 7.5 13.3 12.4 13.3 18.5C10.1 19 7.5 21.8 7.5 25.1C7.5 27.3 9.4 29 13 29Z"
              fill={family === 'cloud-rain' ? `url(#cloudStorm-${uid})` : `url(#cloudLight-${uid})`}
              stroke="rgba(255,255,255,0.75)"
              strokeWidth="0.9"
            />
            <g stroke={`url(#rain-${uid})`} strokeWidth="2.8" strokeLinecap="round">
              <line x1="16" y1="33" x2="14" y2={family === 'cloud-rain' ? '41' : '38'}>
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values="0 -2; 0 3; 0 -2"
                  dur="1.4s"
                  repeatCount="indefinite"
                />
              </line>
              <line x1="24.5" y1="34" x2="22.5" y2={family === 'cloud-rain' ? '42.5' : '39'}>
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values="0 1; 0 -2.5; 0 1"
                  dur="1.6s"
                  repeatCount="indefinite"
                />
              </line>
              <line x1="33" y1="33" x2="31" y2={family === 'cloud-rain' ? '41' : '38'}>
                <animateTransform
                  attributeName="transform"
                  type="translate"
                  values="0 -1; 0 3; 0 -1"
                  dur="1.5s"
                  repeatCount="indefinite"
                />
              </line>
            </g>
          </g>
        )}

        {family === 'cloud-snow' && (
          <g>
            <path
              d="M13 29H34.5C38.4 29 41.5 26 41.5 22.2C41.5 18.7 38.8 15.8 35.3 15.4C33.9 10.8 29.6 7.5 24.5 7.5C18.3 7.5 13.3 12.4 13.3 18.5C10.1 19 7.5 21.8 7.5 25.1C7.5 27.3 9.4 29 13 29Z"
              fill={`url(#cloudLight-${uid})`}
              stroke="rgba(255,255,255,0.9)"
              strokeWidth="1"
            />
            <g fill="#59B7E8">
              <circle cx="15.5" cy="36" r="2.2">
                <animate attributeName="cy" values="33.5;40;33.5" dur="2.6s" repeatCount="indefinite" />
              </circle>
              <circle cx="24" cy="38.5" r="2.4">
                <animate attributeName="cy" values="36;42;36" dur="2.2s" repeatCount="indefinite" />
              </circle>
              <circle cx="32.5" cy="35.5" r="2.2">
                <animate attributeName="cy" values="33;39.5;33" dur="2.8s" repeatCount="indefinite" />
              </circle>
            </g>
          </g>
        )}

        {family === 'cloud-lightning' && (
          <g>
            <path
              d="M13 28H34.5C38.4 28 41.5 25 41.5 21.2C41.5 17.7 38.8 14.8 35.3 14.4C33.9 9.8 29.6 6.5 24.5 6.5C18.3 6.5 13.3 11.4 13.3 17.5C10.1 18 7.5 20.8 7.5 24.1C7.5 26.3 9.4 28 13 28Z"
              fill={`url(#cloudStorm-${uid})`}
            />
            <polygon
              points="25,25 18.5,35 23.5,35 21.5,43.5 30.5,32.5 25.2,32.5"
              fill={`url(#bolt-${uid})`}
              filter={`url(#glow-${uid})`}
            >
              <animate attributeName="opacity" values="1;0.55;1" dur="1.8s" repeatCount="indefinite" />
            </polygon>
          </g>
        )}
      </svg>
    </span>
  );
}
