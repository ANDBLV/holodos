import React from "react";

interface IconProps {
  size?: number;
  color?: string;
  filled?: boolean;
  className?: string;
}

const baseProps = (size: number, color: string, className?: string) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: color,
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  className,
  "aria-hidden": true,
});

export function IconCamera({ size = 18, color = "currentColor", className }: IconProps) {
  return (
    <svg {...baseProps(size, color, className)}>
      <path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" />
      <circle cx="12" cy="13" r="3" />
    </svg>
  );
}

export function IconGallery({ size = 18, color = "currentColor", className }: IconProps) {
  return (
    <svg {...baseProps(size, color, className)}>
      <rect x="3" y="3" width="18" height="18" rx="3" />
      <circle cx="9" cy="9" r="1.5" />
      <path d="m21 15-4.5-4.5a2 2 0 0 0-2.8 0L6 18" />
    </svg>
  );
}

export function IconBack({ size = 16, color = "currentColor", className }: IconProps) {
  return (
    <svg {...baseProps(size, color, className)}>
      <path d="m15 18-6-6 6-6" />
    </svg>
  );
}

export function IconChevron({ size = 16, color = "currentColor", className }: IconProps) {
  return (
    <svg {...baseProps(size, color, className)}>
      <path d="m9 18 6-6-6-6" />
    </svg>
  );
}

export function IconX({ size = 14, color = "currentColor", className }: IconProps) {
  return (
    <svg {...baseProps(size, color, className)}>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  );
}

export function IconPlus({ size = 16, color = "currentColor", className }: IconProps) {
  return (
    <svg {...baseProps(size, color, className)}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function IconCheck({ size = 14, color = "currentColor", className }: IconProps) {
  return (
    <svg {...baseProps(size, color, className)}>
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}

export function IconFlame({ size = 15, color = "currentColor", className }: IconProps) {
  return (
    <svg {...baseProps(size, color, className)}>
      <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
    </svg>
  );
}

export function IconClock({ size = 13, color = "currentColor", className }: IconProps) {
  return (
    <svg {...baseProps(size, color, className)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

export function IconStar({ size = 14, color = "currentColor", filled = true, className }: IconProps) {
  return (
    <svg {...baseProps(size, color, className)} fill={filled ? color : "none"}>
      <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
    </svg>
  );
}

export function IconShield({ size = 14, color = "currentColor", className }: IconProps) {
  return (
    <svg {...baseProps(size, color, className)}>
      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

export function IconBag({ size = 14, color = "currentColor", className }: IconProps) {
  return (
    <svg {...baseProps(size, color, className)}>
      <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z" />
      <path d="M3 6h18" />
      <path d="M16 10a4 4 0 0 1-8 0" />
    </svg>
  );
}

export function IconHeart({ size = 15, color = "currentColor", filled = false, className }: IconProps) {
  return (
    <svg {...baseProps(size, color, className)} fill={filled ? color : "none"}>
      <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z" />
    </svg>
  );
}

export function IconSun({ size = 16, color = "currentColor", className }: IconProps) {
  return (
    <svg {...baseProps(size, color, className)}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2m-7.07-14.93 1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

export function IconMoon({ size = 16, color = "currentColor", className }: IconProps) {
  return (
    <svg {...baseProps(size, color, className)}>
      <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
    </svg>
  );
}

export function IconPlay({ size = 13, color = "currentColor", className }: IconProps) {
  return (
    <svg {...baseProps(size, color, className)} fill={color}>
      <polygon points="6 4 20 12 6 20 6 4" />
    </svg>
  );
}

export function IconPause({ size = 13, color = "currentColor", className }: IconProps) {
  return (
    <svg {...baseProps(size, color, className)} fill={color}>
      <rect x="6" y="4" width="4" height="16" rx="1" />
      <rect x="14" y="4" width="4" height="16" rx="1" />
    </svg>
  );
}

export function IconGift({ size = 16, color = "currentColor", className }: IconProps) {
  return (
    <svg {...baseProps(size, color, className)}>
      <rect x="3" y="8" width="18" height="4" rx="1" />
      <path d="M12 8v13" />
      <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
      <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
    </svg>
  );
}

export function IconHome({ size = 18, color = "currentColor", className }: IconProps) {
  return (
    <svg {...baseProps(size, color, className)}>
      <path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />
      <path d="M9 22V12h6v10" />
    </svg>
  );
}

export function IconDownload({ size = 15, color = "currentColor", className }: IconProps) {
  return (
    <svg {...baseProps(size, color, className)}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}
