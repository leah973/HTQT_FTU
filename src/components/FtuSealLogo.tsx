import React from 'react';
import type { Language } from '../lib/i18n';

interface FtuSealLogoProps {
  language?: Language;
  compact?: boolean;
  onClick?: () => void;
}

export const FtuSealLogo: React.FC<FtuSealLogoProps> = ({
  language = 'vi',
  compact = false,
  onClick,
}) => {
  const Wrapper = onClick ? 'button' : 'div';
  const alt =
    language === 'en'
      ? 'Foreign Trade University – Office of International Affairs'
      : 'Trường Đại học Ngoại thương – Phòng Hợp tác Quốc tế';

  return (
    <Wrapper
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`flex items-center shrink-0 text-left ${onClick ? 'cursor-pointer' : ''}`}
    >
      <img
        src="/assets/aistudio/image_0e34d6b7.png"
        alt={alt}
        className={`${
          compact ? 'h-10 sm:h-12' : 'h-12 sm:h-14 md:h-[60px]'
        } w-auto max-w-[340px] sm:max-w-[420px] object-contain select-none`}
      />
    </Wrapper>
  );
};
