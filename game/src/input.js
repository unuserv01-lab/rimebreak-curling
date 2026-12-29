// Keyboard and mouse. Input only translates events into game actions
// through the handler object main.js provides; it owns no game state.

import { H, SHEET, W, clamp } from './config.js';

export function attachInput(canvas, game) {
  const toDesign = (event) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) / rect.width * W,
      y: (event.clientY - rect.top) / rect.height * H,
    };
  };

  let draggingPower = false;
  let aiming = false;

  canvas.addEventListener('pointerdown', (event) => {
    game.unlockAudio();
    const p = toDesign(event);
    const button = game.hitButton(p.x, p.y);
    if (button) {
      if (button.id === 'power') {
        draggingPower = true;
        game.setPowerFromX(p.x, button);
      } else {
        game.press(button.id);
      }
      return;
    }
    if (game.state.phase === 'slide') {
      game.setSweepHeld(true);
      return;
    }
    if (game.state.phase === 'aim' && p.y > SHEET.top && p.y < SHEET.bottom) {
      aiming = true;
      game.aimAt(p.x, p.y);
    }
    if (game.state.showHelp) game.press('help');
  });

  canvas.addEventListener('pointermove', (event) => {
    const p = toDesign(event);
    if (draggingPower) {
      const bar = game.state.buttons.find((b) => b.id === 'power');
      if (bar) game.setPowerFromX(p.x, bar);
    } else if (aiming) {
      game.aimAt(p.x, p.y);
    }
  });

  const release = () => {
    draggingPower = false;
    aiming = false;
    game.setSweepHeld(false);
  };
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointerleave', release);

  window.addEventListener('keydown', (event) => {
    const key = event.key.toLowerCase();
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(key)) {
      event.preventDefault();
    }
    if (event.repeat && key !== 'arrowleft' && key !== 'arrowright' &&
        key !== 'arrowup' && key !== 'arrowdown') return;
    game.unlockAudio();
    game.key(key, event.shiftKey, true);
  });

  window.addEventListener('keyup', (event) => {
    game.key(event.key.toLowerCase(), event.shiftKey, false);
  });
}

export function powerFromBar(x, bar) {
  return clamp((x - bar.x) / bar.w, 0.02, 1);
}
