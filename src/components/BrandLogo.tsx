import React from 'react';

interface BrandLogoProps {
  size?: number;
}

/**
 * The Kairo mark (same as public/kairo-logo.svg): amber tile, white stem and two
 * tinted blades. Shares its tile and construction with the Vaulty and Nexo marks.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 36 }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 128 128"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className="shrink-0"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="kairo-tile" x1="20" y1="4" x2="108" y2="124" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#C2600C" />
          <stop offset="100%" stopColor="#7A3208" />
        </linearGradient>
      </defs>
      <rect x="4" y="4" width="120" height="120" rx="28" fill="url(#kairo-tile)" />
      <g transform="translate(12 12.8) scale(0.8)">
        <polygon points="18,108 46,108 54,20 26,20" fill="#FFFFFF" />
        <polygon points="82,20 112,20 66,66 40,66" fill="#FDE68A" />
        <polygon points="56,70 84,70 112,108 82,108" fill="#FCD34D" />
      </g>
    </svg>
  );
};
