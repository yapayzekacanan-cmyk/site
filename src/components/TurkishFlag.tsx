import React from 'react';

interface TurkishFlagProps {
  compact?: boolean;
}

const SLICE_COUNT = 26;

function buildStarPoints(cx: number, cy: number, outerR: number, innerR: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    // 180 deg puts one tip pointing straight left toward the crescent
    const angle = (Math.PI / 180) * (180 + i * 36);
    const r = i % 2 === 0 ? outerR : innerR;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);
    pts.push(`${x.toFixed(2)},${y.toFixed(2)}`);
  }
  return pts.join(' ');
}

const STAR_POINTS = buildStarPoints(175, 100, 25, 9.55);

const FlagGraphic: React.FC = () => (
  <svg
    viewBox="0 0 300 200"
    className="block w-full h-full"
    preserveAspectRatio="none"
    aria-hidden="true"
  >
    <rect width="300" height="200" fill="#E30A17" />
    <circle cx="100" cy="100" r="50" fill="#FFFFFF" />
    <circle cx="112.5" cy="100" r="40" fill="#E30A17" />
    <polygon points={STAR_POINTS} fill="#FFFFFF" />
  </svg>
);

export const TurkishFlag: React.FC<TurkishFlagProps> = ({ compact = false }) => {
  const widthClass = compact ? 'w-[126px] h-[84px]' : 'w-[198px] h-[132px] sm:w-[240px] sm:h-[160px]';
  const poleHeight = compact ? 'h-[104px]' : 'h-[158px] sm:h-[192px]';

  return (
    <div
      className="inline-flex items-start select-none"
      role="img"
      aria-label="Dalgalanan Türk Bayrağı"
    >
      {/* Dignified metallic flagpole */}
      <div className="flex flex-col items-center shrink-0 mr-[-1px] z-10">
        <div
          className="w-3 h-3 rounded-full"
          style={{
            background: 'radial-gradient(circle at 35% 35%, #F8E5A0, #B8860B 72%, #6E4F05 100%)',
          }}
        />
        <div
          className={`w-[5px] ${poleHeight} rounded-b-sm`}
          style={{
            background: 'linear-gradient(90deg, #9CA3AF 0%, #E5E7EB 38%, #6B7280 78%, #374151 100%)',
          }}
        />
      </div>

      {/* Waving flag rendered via GPU-composited vertical slices */}
      <div
        className={`relative ${widthClass} mt-1 overflow-visible`}
        style={{
          filter: 'drop-shadow(0 8px 16px rgba(17, 24, 39, 0.16))',
        }}
      >
        <div className="relative w-full h-full flex">
          {Array.from({ length: SLICE_COUNT }).map((_, i) => {
            const progress = i / (SLICE_COUNT - 1);
            // Hoist side stays anchored; amplitude builds smoothly toward the fly edge
            const ampPx = (0.4 + Math.pow(progress, 1.15) * 5.2).toFixed(2);
            const delaySec = (-i * 0.12).toFixed(3);
            const lightFactor = (1 + progress * 0.08).toFixed(3);
            const sliceWidthPct = 100 / SLICE_COUNT;

            return (
              <div
                key={i}
                className="flag-slice relative h-full overflow-hidden shrink-0"
                style={
                  {
                    width: `calc(${sliceWidthPct}% + 1px)`,
                    marginRight: i === SLICE_COUNT - 1 ? 0 : '-1px',
                    animationDelay: `${delaySec}s`,
                    '--wave-amp': `-${ampPx}px`,
                    '--wave-light': lightFactor,
                  } as React.CSSProperties
                }
              >
                <div
                  className="absolute top-0 bottom-0"
                  style={{
                    width: `${SLICE_COUNT * 100}%`,
                    left: `${-i * 100}%`,
                  }}
                >
                  <FlagGraphic />
                </div>

                {/* Soft continuous fabric fold shading */}
                <div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: `linear-gradient(90deg, rgba(0,0,0,${(
                      Math.max(0, Math.sin(i * 0.52)) * 0.08 * progress
                    ).toFixed(3)}), rgba(255,255,255,${(
                      Math.max(0, -Math.sin(i * 0.52)) * 0.07 * progress
                    ).toFixed(3)}))`,
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Soft diagonal light sheen drifting across fabric */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div
            className="flag-sheen-layer absolute inset-y-0 w-1/3"
            style={{
              background:
                'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.12) 50%, transparent 100%)',
            }}
          />
        </div>
      </div>
    </div>
  );
};
