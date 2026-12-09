import React, { useState } from 'react';

interface LogoProps {
  className?: string;
  variant?: 'full' | 'icon'; // 'full' includes text, 'icon' is just the graphic
}

const Logo: React.FC<LogoProps> = ({ className = '', variant = 'full' }) => {
  const [imgError, setImgError] = useState(false);
  const baseUrl = (
    (import.meta as unknown as { env?: { BASE_URL?: string } })?.env?.BASE_URL || './'
  ).replace(/\/?$/, '/');
  const logoPath = `${baseUrl}logo.png`; // Path to your uploaded file

  // If the image loads successfully, show it.
  if (!imgError) {
    return (
      <img
        src={logoPath}
        alt="MedSunPool Logo"
        className={className}
        onError={() => setImgError(true)}
      />
    );
  }

  // FALLBACK SVG: Recreates the MedSunPool brand identity if the JPG is missing
  return (
    <div className={`flex items-center justify-center ${className}`} aria-label="MedSunPool Logo">
      <svg
        viewBox="0 0 300 150"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="w-full h-full"
      >
        {/* Background shape for Icon variant if needed, generally transparent */}

        {/* Pool Waves (Cyan) */}
        <path
          d="M20 100 C 50 100, 50 85, 80 85 C 110 85, 110 100, 140 100 C 170 100, 170 85, 200 85 C 230 85, 230 100, 260 100"
          stroke="#17A2B8"
          strokeWidth="8"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M20 120 C 50 120, 50 105, 80 105 C 110 105, 110 120, 140 120 C 170 120, 170 105, 200 105 C 230 105, 230 120, 260 120"
          stroke="#17A2B8"
          strokeWidth="8"
          strokeLinecap="round"
          strokeOpacity="0.6"
          fill="none"
        />

        {/* Bridge / Arch (Navy) */}
        <path
          d="M70 80 Q 140 20 210 80"
          stroke="#1B3A5F"
          strokeWidth="8"
          strokeLinecap="round"
          fill="none"
        />

        {/* Ladder (Navy) */}
        <line x1="125" y1="35" x2="125" y2="90" stroke="#1B3A5F" strokeWidth="6" />
        <line x1="155" y1="35" x2="155" y2="90" stroke="#1B3A5F" strokeWidth="6" />
        <line x1="125" y1="50" x2="155" y2="50" stroke="#1B3A5F" strokeWidth="5" />
        <line x1="125" y1="65" x2="155" y2="65" stroke="#1B3A5F" strokeWidth="5" />
        <line x1="125" y1="80" x2="155" y2="80" stroke="#1B3A5F" strokeWidth="5" />

        {/* Text (Only for full variant) */}
        {variant === 'full' && (
          <>
            <text
              x="140"
              y="75"
              textAnchor="middle"
              fill="#1B3A5F"
              fontFamily="Arial, Helvetica, sans-serif"
              fontWeight="900"
              fontSize="42"
              style={{ textShadow: '2px 2px 0px white' }}
            >
              MEDSUN
            </text>
            <text
              x="140"
              y="145"
              textAnchor="middle"
              fill="#1B3A5F"
              fontFamily="Arial, Helvetica, sans-serif"
              fontWeight="bold"
              fontSize="16"
              letterSpacing="2"
            >
              POOL, S.L.
            </text>
          </>
        )}
      </svg>
    </div>
  );
};

export default Logo;
