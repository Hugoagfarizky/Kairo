import React from 'react';

interface BrandLogoProps {
  size?: number;
}

/**
 * Kairo Geometric Parallel Mark — sleek minimalist company emblem.
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({ size = 36 }) => {
  return (
    <div
      className="rounded-[12px] inline-flex items-center justify-center shrink-0"
      style={{
        width: size,
        height: size,
        background: 'var(--accent-solid)',
        color: 'var(--accent-solid-text)',
      }}
      aria-hidden="true"
    >
      <svg
        width={Math.round(size * 0.62)}
        height={Math.round(size * 0.62)}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {/* Left slanted architectural stem */}
        <path
          d="M7.8 4.5H12.2L11 27.5H6.6L7.8 4.5Z"
          fill="currentColor"
        />
        {/* Upper parallel diagonal blade */}
        <path
          d="M20.2 4.5H26L16.4 15.6H11.6L20.2 4.5Z"
          fill="currentColor"
        />
        {/* Lower parallel diagonal blade with subtle tonal contrast */}
        <path
          d="M14.4 16.6H19.4L26.4 27.5H20.6L14.4 16.6Z"
          fill="currentColor"
          fillOpacity="0.62"
        />
      </svg>
    </div>
  );
};
