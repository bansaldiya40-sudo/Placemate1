import type { CSSProperties } from 'react';

interface ConfettiBurstProps {
  /** Incrementing numeric trigger; 0 means inactive */
  burstKey: number;
}

const CONFETTI_PIECES = [
  { tx: '-42px', ty: '-36px', rot: '-48deg', color: '#C8F169', w: 8, h: 5 },
  { tx: '-24px', ty: '-48px', rot: '36deg', color: '#FF7A66', w: 7, h: 7 },
  { tx: '-6px', ty: '-52px', rot: '-25deg', color: '#CFF3E0', w: 9, h: 5 },
  { tx: '14px', ty: '-46px', rot: '62deg', color: '#1F7A5C', w: 6, h: 6 },
  { tx: '34px', ty: '-38px', rot: '40deg', color: '#C8F169', w: 8, h: 5 },
  { tx: '46px', ty: '-18px', rot: '-55deg', color: '#FF7A66', w: 7, h: 5 },
  { tx: '-48px', ty: '-12px', rot: '70deg', color: '#CFF3E0', w: 7, h: 7 },
  { tx: '28px', ty: '14px', rot: '-35deg', color: '#C8F169', w: 6, h: 6 },
  { tx: '-30px', ty: '16px', rot: '45deg', color: '#FF7A66', w: 6, h: 5 },
  { tx: '6px', ty: '-30px', rot: '90deg', color: '#CFF3E0', w: 6, h: 6 },
];

/**
 * Lightweight, CSS-only confetti celebration burst in brand colors
 * (lime, coral, mint, forest). Respects `prefers-reduced-motion`.
 */
export function ConfettiBurst({ burstKey }: ConfettiBurstProps) {
  if (burstKey <= 0) return null;

  return (
    <span
      key={burstKey}
      aria-hidden="true"
      className="pointer-events-none absolute left-5 top-1/2 z-20"
    >
      {CONFETTI_PIECES.map((piece, idx) => {
        const style = {
          '--tx': piece.tx,
          '--ty': piece.ty,
          '--rot': piece.rot,
          width: `${piece.w}px`,
          height: `${piece.h}px`,
          backgroundColor: piece.color,
          border: '1px solid #14213D',
          borderRadius: '2px',
        } as CSSProperties;

        return (
          <span
            key={idx}
            style={style}
            className="buddy-confetti-piece absolute left-0 top-0 block"
          />
        );
      })}
    </span>
  );
}
