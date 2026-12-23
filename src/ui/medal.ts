import type { Medal } from '../core';

const COLOURS: Record<Medal, readonly [string, string]> = {
  bronze: ['#e2a672', '#a8693a'],
  silver: ['#dbe3ee', '#93a2ba'],
  gold: ['#ffd166', '#cf9526'],
  panda: ['#a5d66b', '#3f7440'],
};

/** A medal with the panda's face on it, as SVG. */
export function medalIcon(medal: Medal): string {
  const [face, rim] = COLOURS[medal];
  return `<svg viewBox="0 0 48 60" aria-hidden="true">
<path d="M12 0h10l6 18H18zM36 0H26l-6 18h10z" fill="#e5484d"/>
<circle cx="24" cy="38" r="20" fill="${rim}"/><circle cx="24" cy="37" r="17" fill="${face}"/>
<g fill="#23212b"><circle cx="15" cy="28" r="4.5"/><circle cx="33" cy="28" r="4.5"/></g>
<circle cx="24" cy="38" r="11" fill="#fff"/>
<g fill="#23212b"><ellipse cx="19.8" cy="36.5" rx="2.8" ry="3.6" transform="rotate(25 19.8 36.5)"/>
<ellipse cx="28.2" cy="36.5" rx="2.8" ry="3.6" transform="rotate(-25 28.2 36.5)"/><ellipse cx="24" cy="40.6" rx="1.7" ry="1.2"/></g>
<g fill="#fff"><circle cx="20.2" cy="36" r="1"/><circle cx="27.8" cy="36" r="1"/></g></svg>`;
}
