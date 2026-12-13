import { useId } from 'react';

/**
 * BrandMark
 * ---------
 * Precision geometric AVENZA emblem combining a faceted ascending A-prism,
 * orbital trajectory arc, and guiding star apex.
 */
export default function BrandMark({ size = 22 }) {
  const uid = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${uid}-orbit`} x1="4" y1="25" x2="28" y2="7" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38BDF8" stopOpacity="0.15" />
          <stop offset="0.55" stopColor="#38BDF8" />
          <stop offset="1" stopColor="#818CF8" stopOpacity="0.85" />
        </linearGradient>
        <linearGradient id={`${uid}-left`} x1="16" y1="5" x2="8" y2="25" gradientUnits="userSpaceOnUse">
          <stop stopColor="#60A5FA" />
          <stop offset="1" stopColor="#2563EB" />
        </linearGradient>
        <linearGradient id={`${uid}-right`} x1="16" y1="5" x2="24" y2="25" gradientUnits="userSpaceOnUse">
          <stop stopColor="#E0F2FE" />
          <stop offset="0.45" stopColor="#38BDF8" />
          <stop offset="1" stopColor="#0284C7" />
        </linearGradient>
      </defs>

      {/* Orbital trajectory arc */}
      <path
        d="M5.2 21.8C3.2 17.5 4.8 11.4 9.7 7.9C15.1 4.1 22.8 5.2 26.8 10.6C28.1 12.4 28.7 14.5 28.6 16.6"
        stroke={`url(#${uid}-orbit)`}
        strokeWidth="1.65"
        strokeLinecap="round"
      />

      {/* Faceted A-Prism Left Wing */}
      <path
        d="M16 5.2L7.4 25.2H11.9L16 14.6V5.2Z"
        fill={`url(#${uid}-left)`}
      />

      {/* Faceted A-Prism Right Luminous Wing */}
      <path
        d="M16 5.2L24.6 25.2H20.1L16 14.6V5.2Z"
        fill={`url(#${uid}-right)`}
      />

      {/* Precision Bridge Bar */}
      <path
        d="M12.2 19.6H19.8L18.4 22H13.6L12.2 19.6Z"
        fill="#E0F2FE"
        fillOpacity="0.92"
      />

      {/* Guiding Star Node */}
      <circle cx="27.4" cy="11.2" r="2.1" fill="#38BDF8" />
      <circle cx="27.4" cy="11.2" r="0.95" fill="#F8FAFC" />
    </svg>
  );
}
