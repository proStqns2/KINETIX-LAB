import { type CSSProperties, type PointerEvent, useCallback, useState } from 'react';
import { pointerPercent, tiltDegrees } from './spring';

export interface PointerGlowProps {
  onPointerMove: (event: PointerEvent<HTMLElement>) => void;
  onPointerLeave: () => void;
  style: CSSProperties;
}

/** Halo et inclinaison qui suivent le pointeur, via deux variables CSS. */
export function usePointerGlow(options: { tilt?: boolean; maxTilt?: number } = {}): PointerGlowProps {
  const { tilt = false, maxTilt = 7 } = options;
  const [style, setStyle] = useState<CSSProperties>({});

  const onPointerMove = useCallback(
    (event: PointerEvent<HTMLElement>) => {
      const rect = event.currentTarget.getBoundingClientRect();
      const next: Record<string, string> = {
        '--k-pointer-x': `${pointerPercent(event.clientX - rect.left, rect.width)}%`,
        '--k-pointer-y': `${pointerPercent(event.clientY - rect.top, rect.height)}%`,
      };
      if (tilt) {
        next['--k-tilt-x'] = `${tiltDegrees(event.clientY - rect.top, rect.height, maxTilt)}deg`;
        next['--k-tilt-y'] = `${tiltDegrees(event.clientX - rect.left, rect.width, maxTilt)}deg`;
      }
      setStyle(next as CSSProperties);
    },
    [tilt, maxTilt],
  );

  const onPointerLeave = useCallback(() => {
    setStyle({
      '--k-tilt-x': '0deg',
      '--k-tilt-y': '0deg',
    } as CSSProperties);
  }, []);

  return { onPointerMove, onPointerLeave, style };
}
