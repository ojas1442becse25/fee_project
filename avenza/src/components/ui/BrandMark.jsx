import { useId } from 'react';

/**
 * BrandMark
 * ---------
 * Distinctive geometric AVENZA emblem combining an orbital halo with a forward-pointing vector compass.
 */
export default function BrandMark({ size = 22 }) {
  const uid = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <circle
        cx="14"
        cy="14"
        r="11.5"
        stroke={`url(#${uid}-ring)`}
        strokeWidth="1.5"
        strokeDasharray="46 14"
        strokeLinecap="round"
      />
      <path
        d="M14 5.2L19.8 20.6L14 17.1L8.2 20.6L14 5.2Z"
        fill={`url(#${uid}-arrow)`}
      />
      <circle cx="14" cy="14.2" r="2.1" fill="#F8FAFC" />
      <defs>
        <linearGradient id={`${uid}-ring`} x1="3" y1="3" x2="25" y2="25" gradientUnits="userSpaceOnUse">
          <stop stopColor="#38BDF8" />
          <stop offset="1" stopColor="#6366F1" />
        </linearGradient>
        <linearGradient id={`${uid}-arrow`} x1="14" y1="5" x2="14" y2="21" gradientUnits="userSpaceOnUse">
          <stop stopColor="#93C5FD" />
          <stop offset="0.55" stopColor="#38BDF8" />
          <stop offset="1" stopColor="#3B82F6" />
        </linearGradient>
      </defs>
    </svg>
  );
}
