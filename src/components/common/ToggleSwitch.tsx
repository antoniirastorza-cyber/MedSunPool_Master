import React from 'react';

interface ToggleSwitchProps {
  checked?: boolean; // Opcional para evitar warning de controlled/uncontrolled
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  size?: 'sm' | 'md';
}

export const ToggleSwitch: React.FC<ToggleSwitchProps> = ({
  checked = false, // Valor por defecto para evitar undefined
  onChange,
  disabled = false,
  size = 'md',
}) => {
  // Dimensions based on requested CSS
  const isSmall = size === 'sm';
  const widthClass = isSmall ? 'w-[36px]' : 'w-[44px]';
  const heightClass = isSmall ? 'h-[20px]' : 'h-[24px]';
  const sliderSize = isSmall ? 'w-[14px] h-[14px]' : 'w-[18px] h-[18px]';
  const translateClass = isSmall ? 'translate-x-[16px]' : 'translate-x-[20px]';

  return (
    <label
      className={`relative inline-block ${widthClass} ${heightClass} ${disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer'}`}
    >
      <input
        type="checkbox"
        className="opacity-0 w-0 h-0"
        checked={!!checked} // Asegurar que siempre sea booleano
        onChange={e => !disabled && onChange(e.target.checked)}
        disabled={disabled}
      />
      <span
        className={`absolute inset-0 rounded-full transition-colors duration-300 ${checked ? 'bg-[#2FC78B]' : 'bg-[#ff5454]'}`}
      >
        <span
          className={`absolute bg-white rounded-full transition-transform duration-300 bottom-[3px] left-[3px] ${sliderSize} ${checked ? translateClass : 'translate-x-0'}`}
        />
      </span>
    </label>
  );
};
