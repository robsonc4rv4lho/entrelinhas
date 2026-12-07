import React from "react";

interface SkeletonProps {
  className?: string;
  style?: React.CSSProperties;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className, style }) => (
  <div
    aria-hidden="true"
    className={className}
    style={{
      background: "linear-gradient(90deg, var(--surface, #1d1b26) 25%, rgba(255,255,255,.08) 50%, var(--surface, #1d1b26) 75%)",
      backgroundSize: "200% 100%",
      animation: "entrelinhas-skeleton-shimmer 1.5s ease-in-out infinite",
      ...style,
    }}
  />
);

if (typeof document !== "undefined" && !document.getElementById("entrelinhas-skeleton-style")) {
  const style = document.createElement("style");
  style.id = "entrelinhas-skeleton-style";
  style.textContent = "@keyframes entrelinhas-skeleton-shimmer { 0% { background-position: 200% 0; } 100% { background-position: -200% 0; } }";
  document.head.appendChild(style);
}
