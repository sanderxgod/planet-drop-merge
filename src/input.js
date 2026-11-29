// input.js — ввод мыши и тача (pointer events).
// Мышь: движение — прицел, клик — сброс.
// Тач: нажатие — начало прицеливания, перетаскивание — прицел, отпускание — сброс.

export function attachInput(canvas, handlers) {
  let touchId = null;

  function onPointerDown(e) {
    e.preventDefault();
    if (typeof handlers.pointerDown === 'function') handlers.pointerDown();
    if (e.pointerType === 'mouse') {
      if (typeof handlers.aim === 'function') handlers.aim(e.clientX, e.clientY);
      if (typeof handlers.drop === 'function') handlers.drop(e.clientX, e.clientY);
    } else {
      touchId = e.pointerId;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (typeof handlers.aim === 'function') handlers.aim(e.clientX, e.clientY);
    }
  }

  function onPointerMove(e) {
    if (e.pointerType === 'mouse') {
      if (typeof handlers.aim === 'function') handlers.aim(e.clientX, e.clientY);
    } else if (touchId === e.pointerId) {
      if (typeof handlers.aim === 'function') handlers.aim(e.clientX, e.clientY);
    }
  }

  function onPointerUp(e) {
    if (e.pointerType === 'mouse') return;
    if (touchId === e.pointerId) {
      touchId = null;
      try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
      if (typeof handlers.drop === 'function') handlers.drop(e.clientX, e.clientY);
    }
  }

  function onPointerCancel(e) {
    if (touchId === e.pointerId) {
      touchId = null;
      try { canvas.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
    }
  }

  function onContextMenu(e) {
    e.preventDefault();
  }

  canvas.addEventListener('pointerdown', onPointerDown, { passive: false });
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerup', onPointerUp);
  canvas.addEventListener('pointercancel', onPointerCancel);
  canvas.addEventListener('contextmenu', onContextMenu);
}

export default { attachInput };
