import React from 'react';

interface VeyraLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'full' | 'icon';
  theme?: 'dark' | 'light' | 'auto';
}

export const VeyraLogo: React.FC<VeyraLogoProps> = ({
  className = '',
  size = 'md',
  variant = 'full',
  theme = 'auto'
}) => {
  const heights = {
    sm: 'h-6',
    md: 'h-8',
    lg: 'h-10',
    xl: 'h-14'
  };

  const markSizes = {
    sm: 'w-6 h-6',
    md: 'w-8 h-8',
    lg: 'w-10 h-10',
    xl: 'w-14 h-14'
  };

  const iconColor = theme === 'dark' ? 'fill-white' : theme === 'light' ? 'fill-black' : 'fill-current';

  return (
    <div className={`inline-flex items-center gap-2.5 font-bold tracking-tight select-none ${className}`}>
      {/* Veyra Geometric Folded V Ribbon Mark */}
      <svg
        className={`${markSizes[size]} ${iconColor} transition-colors duration-200`}
        viewBox="0 0 100 100"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-label="Veyra Mark"
      >
        <path
          d="M 12 20 L 34 20 C 37 20 40 22 42 25 L 50 48 L 58 25 C 60 22 63 20 66 20 L 88 20 C 91 20 93 23 91 26 L 58 84 C 54 91 46 91 42 84 L 9 26 C 7 23 9 20 12 20 Z"
          className="fill-current"
        />
        {/* Subtle ribbon gradient overlay path */}
        <path
          d="M 50 48 L 58 25 C 60 22 63 20 66 20 L 88 20 L 58 84 C 56 87.5 52.5 89.5 49 89 C 51.5 83 50 60 50 48 Z"
          fill="black"
          fillOpacity="0.22"
        />
      </svg>

      {variant === 'full' && (
        <span
          className={`font-sans tracking-tight leading-none ${
            size === 'sm' ? 'text-lg' : size === 'md' ? 'text-2xl' : size === 'lg' ? 'text-3xl' : 'text-5xl'
          }`}
          style={{ fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif' }}
        >
          veyra
        </span>
      )}
    </div>
  );
};
