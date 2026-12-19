"use client";

import { useId } from "react";

interface AppLogoProps {
  size?: number;
  className?: string;
}

/**
 * Custom 2D flat/duotone brand logo for ICE-TEA Note:
 * Warm amber-tea rounded badge + minimal stylized iced-tea glass
 * with floating ice cubes, angled straw, and a fresh emerald tea leaf.
 */
export function AppLogo({ size = 34, className = "" }: AppLogoProps) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const bgGradId = `icetea-bg-${uid}`;
  const teaGradId = `icetea-liq-${uid}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-label="ICE-TEA Note Logo"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient
          id={bgGradId}
          x1="4"
          y1="4"
          x2="44"
          y2="44"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#f59e0b" />
          <stop offset="55%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient
          id={teaGradId}
          x1="15"
          y1="21"
          x2="33"
          y2="40"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0%" stopColor="#fde68a" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#78350f" stopOpacity="0.45" />
        </linearGradient>
      </defs>

      {/* Rounded Square Warm Tea Badge */}
      <rect x="2" y="2" width="44" height="44" rx="12" fill={`url(#${bgGradId})`} />
      <rect
        x="2.75"
        y="2.75"
        width="42.5"
        height="42.5"
        rx="11.25"
        stroke="#ffffff"
        strokeOpacity="0.24"
        strokeWidth="1.5"
      />

      {/* Angled Straw */}
      <path
        d="M27.5 14.5L31 8.5L35 9.5"
        stroke="#fef3c7"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Tea Liquid Duotone Fill */}
      <path
        d="M15.6 22.5H32.4L30.5 37.2C30.35 38.25 29.45 39 28.4 39H19.6C18.55 39 17.65 38.25 17.5 37.2L15.6 22.5Z"
        fill={`url(#${teaGradId})`}
      />

      {/* Floating Ice Cubes */}
      <rect
        x="17.5"
        y="20.2"
        width="6.4"
        height="6.4"
        rx="1.6"
        transform="rotate(-12 17.5 20.2)"
        fill="#ffffff"
        fillOpacity="0.88"
      />
      <rect
        x="24.8"
        y="23.2"
        width="5.8"
        height="5.8"
        rx="1.5"
        transform="rotate(14 24.8 23.2)"
        fill="#ffffff"
        fillOpacity="0.65"
      />

      {/* Crisp Tapered Iced-Tea Glass Outline */}
      <path
        d="M13.8 14.5H34.2L31.1 37.3C30.92 38.55 29.85 39.5 28.58 39.5H19.42C18.15 39.5 17.08 38.55 16.9 37.3L13.8 14.5Z"
        stroke="#ffffff"
        strokeWidth="2"
        strokeLinejoin="round"
      />

      {/* Subtle Notebook Note Lines on Glass */}
      <path
        d="M19.5 33.2H28.5M20.8 36H26.4"
        stroke="#ffffff"
        strokeOpacity="0.6"
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      {/* Fresh Emerald Mint / Tea Leaf Accent */}
      <path
        d="M32.5 15.8C33.2 11.4 36.8 9.2 40.6 10.2C40.1 14.2 37.2 17.1 32.5 15.8Z"
        fill="#34d399"
        stroke="#ffffff"
        strokeOpacity="0.7"
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  );
}
