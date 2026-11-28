import React from 'react';

interface LogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showText?: boolean;
  showTagline?: boolean;
}

export const Logo: React.FC<LogoProps> = ({
  className = '',
  size = 'md',
  showText = true,
  showTagline = true,
}) => {
  const sizeMap = {
    sm: { icon: 26, textClass: 'text-base', degreeClass: 'text-[9px] px-1 py-0.2', containerClass: 'gap-2' },
    md: { icon: 36, textClass: 'text-xl', degreeClass: 'text-[11px] px-1.5 py-0.5', containerClass: 'gap-2.5' },
    lg: { icon: 48, textClass: 'text-2xl', degreeClass: 'text-xs px-2 py-0.5', containerClass: 'gap-3' },
    xl: { icon: 72, textClass: 'text-4xl', degreeClass: 'text-sm px-2.5 py-1', containerClass: 'gap-4' },
  };

  const { icon: iconSize, textClass, degreeClass, containerClass } = sizeMap[size];

  return (
    <div className={`flex items-center ${containerClass} ${className}`} id="medcare360-logo">
      {/* Precision Vector Emblem: 360 Degree Orbital Care Ring + Clinical Cross + Pulse */}
      <svg
        width={iconSize}
        height={iconSize}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 transition-transform duration-200 hover:rotate-45"
      >
        <defs>
          <linearGradient id="orbitGrad" x1="10" y1="10" x2="90" y2="90" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0284c7" />
            <stop offset="50%" stopColor="#0d9488" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
          <linearGradient id="coreCross" x1="30" y1="30" x2="70" y2="70" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
        </defs>

        {/* 360-degree Continuous Orbital Ring */}
        <circle
          cx="50"
          cy="50"
          r="42"
          stroke="url(#orbitGrad)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="220 30"
        />

        {/* Orbital Node Indicator at Top-Right */}
        <circle cx="79.7" cy="20.3" r="4.5" fill="#0d9488" />
        <circle cx="20.3" cy="79.7" r="3" fill="#0284c7" />

        {/* Minimal Clinical Shield Core */}
        <rect x="36" y="24" width="28" height="52" rx="4" fill="#0284c7" fillOpacity="0.1" />
        
        {/* Medical Cross Geometry */}
        <path
          d="M 44 32 H 56 V 44 H 68 V 56 H 56 V 68 H 44 V 56 H 32 V 44 H 44 Z"
          fill="#0284c7"
        />

        {/* Dynamic Vitals EKG Line overlay */}
        <path
          d="M 33 50 L 42 50 L 46 41 L 52 59 L 56 46 L 60 50 L 67 50"
          stroke="#ffffff"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      {/* Brand Identity Typography */}
      {showText && (
        <div className="flex flex-col justify-center leading-none">
          <div className="flex items-center gap-1.5">
            <span className={`font-extrabold tracking-tight ${textClass} text-slate-900 dark:text-white`}>
              MedCare<span className="text-teal-600 dark:text-teal-400">360</span>
            </span>
            <span className={`font-mono font-semibold tracking-wider text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800 rounded ${degreeClass}`}>
              360°
            </span>
          </div>

          {showTagline && (
            <p className="text-[10px] font-medium tracking-wider text-slate-500 dark:text-slate-400 uppercase mt-1">
              Universal Digital Health Network
            </p>
          )}
        </div>
      )}
    </div>
  );
};
