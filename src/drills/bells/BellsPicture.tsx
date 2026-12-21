import React from 'react';

// The welcome tile's picture: a ship's bell on its bracket, with the lanyard.
// Decorative, like the compass ones in ../compass/GamePictures.
export const BellsPicture: React.FC = () => (
  <svg viewBox="0 0 200 200" aria-hidden="true" focusable="false">
    <g
      stroke="var(--ct-brass)"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
    >
      <path d="M58 22H142" strokeWidth="6" />
      <path d="M100 22V34" />
      <circle cx="100" cy="42" r="8" />
      <path
        d="M100 50C124 50 134 66 136 92C138 118 144 130 156 140H44C56 130 62 118 64 92C66 66 76 50 100 50Z"
        fill="var(--ct-panel)"
      />
      <path d="M44 140H156V150H44Z" fill="var(--ct-panel)" />
      <path d="M66 86H134M61 116H139" strokeWidth="2" opacity="0.7" />
      <circle cx="100" cy="158" r="9" fill="var(--ct-gold)" />
      <path d="M100 167V190M94 190H106" />
    </g>
  </svg>
);
