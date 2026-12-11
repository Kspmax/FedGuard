'use client';

import { createContext, useContext, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

const DepthContext = createContext({ x: 0, y: 0 });

export function DepthStage({ children, className, spotlight = false, ...props }) {
  const stageRef = useRef(null);
  const [coords, setCoords] = useState({ x: 0, y: 0 });

  function handleMouseMove(e) {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setCoords({ x: nx, y: ny });
  }

  function handleMouseLeave() {
    setCoords({ x: 0, y: 0 });
  }

  return (
    <DepthContext.Provider value={coords}>
      <div
        ref={stageRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={cn('relative', spotlight && 'overflow-hidden', className)}
        {...props}
      >
        {children}
      </div>
    </DepthContext.Provider>
  );
}

export function DepthLayer({ children, depth = 10, className, style, ...props }) {
  const { x, y } = useContext(DepthContext);
  const tx = (x * depth).toFixed(2);
  const ty = (y * depth).toFixed(2);

  return (
    <div
      className={cn('transition-transform duration-200 ease-out will-change-transform', className)}
      style={{
        transform: `translate3d(${tx}px, ${ty}px, 0)`,
        ...style,
      }}
      {...props}
    >
      {children}
    </div>
  );
}

export function TiltDepthCard({
  children,
  maxTilt = 4,
  scaleOnHover = 1.01,
  className,
  style,
  ...props
}) {
  const cardRef = useRef(null);
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, hovered: false });

  function handleMouseMove(e) {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setTilt({
      rx: -ny * maxTilt,
      ry: nx * maxTilt,
      hovered: true,
    });
  }

  function handleMouseLeave() {
    setTilt({ rx: 0, ry: 0, hovered: false });
  }

  return (
    <div
      ref={cardRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className={cn('transition-transform duration-200 ease-out will-change-transform', className)}
      style={{
        transform: tilt.hovered
          ? `perspective(900px) rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) scale(${scaleOnHover})`
          : 'perspective(900px) rotateX(0deg) rotateY(0deg) scale(1)',
        ...style,
      }}
      {...props}
    >
      {children}
    </div>
  );
}
