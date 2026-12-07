import React from 'react';
import { PoolShapeType } from '../../types';

interface PoolShapeIconProps {
  shape: PoolShapeType | string;
  size?: number;
  className?: string;
}

export const PoolShapeIcon: React.FC<PoolShapeIconProps> = ({
  shape,
  size = 24,
  className = '',
}) => {
  const renderGeometry = () => {
    switch (shape) {
      case 'cuadrada':
        return <rect x="5" y="5" width="14" height="14" rx="1.5" />;
      case 'circular':
        return <circle cx="12" cy="12" r="7.5" />;
      case 'ovalada':
        return <ellipse cx="12" cy="12" rx="9" ry="5.5" />;
      case 'triangulo':
        return <polygon points="12,4 20.5,19 3.5,19" strokeLinejoin="round" />;
      case 'l_shape':
        return <path d="M4 5 H11 V13 H20 V19 H4 Z" strokeLinejoin="round" />;
      case 'forma_t':
        return <path d="M4 5 H20 V10 H15 V19 H9 V10 H4 Z" strokeLinejoin="round" />;
      case 'u_shape':
        return <path d="M4 5 H9 V14 H15 V5 H20 V19 H4 Z" strokeLinejoin="round" />;
      case 'rinon':
        return (
          <path d="M4 12 C4 7.5 8 5.5 11.5 7.5 C13.5 8.6 14.5 7.5 16.5 7 C19.5 6.4 21 9 21 12.5 C21 16.5 17 18.5 13 17 C10.8 16.2 9.5 17.5 7.2 17.5 C5 17.5 4 15.2 4 12 Z" />
        );
      case 'romana':
        return (
          <path d="M5 7 H15 A5 5 0 0 1 15 17 H5 Z" strokeLinejoin="round" />
        );
      case 'grecian':
        return (
          <polygon
            points="6,6 18,6 20,8 20,16 18,18 6,18 4,16 4,8"
            strokeLinejoin="round"
          />
        );
      case 'teardrop':
        return (
          <path d="M12 3.5 C14.5 7.5 18.5 11 18.5 14.5 A6.5 6.5 0 1 1 5.5 14.5 C5.5 11 9.5 7.5 12 3.5 Z" />
        );
      case 'yin_yang':
        return (
          <>
            <circle cx="12" cy="12" r="7.5" />
            <path d="M12 4.5 A3.75 3.75 0 0 1 12 12 A3.75 3.75 0 0 0 12 19.5" fill="none" />
          </>
        );
      case 'eight':
        return (
          <path d="M7.5 7 A4.5 4.5 0 0 1 12 10.5 A4.5 4.5 0 1 1 12 13.5 A4.5 4.5 0 1 1 7.5 7 Z" />
        );
      case 'rectangular':
      default:
        return <rect x="3" y="6.5" width="18" height="11" rx="1.5" />;
    }
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      fillOpacity="0.1"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {renderGeometry()}
    </svg>
  );
};

export default PoolShapeIcon;
