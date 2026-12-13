// Keyboard + mouse plumbing. Emits semantic actions to main.js so the
// game logic never touches raw DOM events.
export function attachInput(canvas, handlers) {
  const state = { mouseX: 900, mouseY: 200, down: false, keys: new Set() };

  function toGame(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) / rect.width * canvas.width,
      y: (e.clientY - rect.top) / rect.height * canvas.height,
    };
  }
  canvas.addEventListener('mousemove', e => {
    const p = toGame(e);
    state.mouseX = p.x; state.mouseY = p.y;
    handlers.onMove(p.x, p.y);
  });
  canvas.addEventListener('mousedown', e => {
    const p = toGame(e);
    state.down = true;
    handlers.onPress(p.x, p.y);
  });
  window.addEventListener('mouseup', e => {
    if (!state.down) return;
    state.down = false;
    const p = toGame(e);
    handlers.onRelease(p.x, p.y);
  });
  canvas.addEventListener('wheel', e => {
    e.preventDefault();
    handlers.onWheel(Math.sign(e.deltaY));
  }, { passive: false });
  canvas.addEventListener('contextmenu', e => e.preventDefault());

  window.addEventListener('keydown', e => {
    const k = e.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown'].includes(k)) e.preventDefault();
    if (e.repeat) return;
    state.keys.add(k);
    handlers.onKey(k, true);
  });
  window.addEventListener('keyup', e => {
    const k = e.key.toLowerCase();
    state.keys.delete(k);
    handlers.onKey(k, false);
  });
  return state;
}
