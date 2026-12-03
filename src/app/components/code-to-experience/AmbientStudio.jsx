"use client";
import { useEffect, useRef } from 'react';
import { createAmbientController } from './ambient';
import './ambient.css';

export default function AmbientStudio() {
  const ref = useRef(null);
  useEffect(() => {
    const controller = createAmbientController(ref.current.closest('.cte-site'));
    return () => controller.dispose();
  }, []);
  // Screen-only fallback of the living studio: mapped onto the display with the editor's own homography by the
  // director, and given a source only if the full loop cannot play (see livingStudio.js).
  return <div ref={ref} className="cte-ambient-screen" aria-hidden="true" data-testid="ambient-studio">
    <video className="cte-screen-layer" muted playsInline loop preload="none" disablePictureInPicture tabIndex={-1} />
  </div>;
}

const ACTIVITY = [
  ['EDITOR', 'SOURCE', 'IDEA'], ['CONTROLLER', 'SERVICE', 'REVIEW'],
  ['BUILD', 'CHECK', 'PACKAGE'], ['HOST', 'SERVICE', 'HEALTH'],
  ['BROWSER', 'REQUEST', 'SERVER'], ['ROUTE', 'LOGIC', 'RESPONSE'],
  ['QUERY', 'RECORDS', 'CONNECTION'], ['JSON', 'INTERFACE', 'VIEW'],
  ['CATALOGUE', 'SEARCH', 'DISCOVERY'],
];

export function AmbientActivity({ scene }) {
  return <div className="cte-activity" data-scene={scene} aria-hidden="true">
    <span>ILLUSTRATIVE ACTIVITY</span><div>{ACTIVITY[scene].map((label, i) => <span key={label}><i style={{ '--delay': `${i * -.9}s` }}/>{label}</span>)}</div>
  </div>;
}
