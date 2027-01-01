// 江戸前 Edomae — hands: small truths about pointers, wheels and keys that both views need. Pure: no DOM, no imports.

/** how far a wheel turned, in pixels: some mice count in lines (three to a notch), a few in pages */
export function wheelPx(e, page = 800) { const k = e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? page : 1; return [(e.deltaX || 0) * k, (e.deltaY || 0) * k]; }
/** the longer of the two ways a wheel can go */
export function wheelWalk(e, page) { const [x, y] = wheelPx(e, page); return Math.abs(x) > Math.abs(y) ? x : y; }
/** the mouse button was let go somewhere we were not told about (outside the window) */
export const letGo = e => e.pointerType === 'mouse' && e.buttons === 0;
/** a key pressed for the browser: back, forward, larger, smaller */
export const browserKey = e => !!(e.ctrlKey || e.metaKey || e.altKey);
