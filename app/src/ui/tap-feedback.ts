// What a tap feels like: the button springs back, and the phone gives a very light vibration.
// Vibration, where the phone allows it:
// Android: the Vibration API. iPhone: it has no such API, but toggling a system switch gives a
// light tick (iOS 18 up to about 26.4; newer versions ignore it, which is harmless).

const PRESSABLE = 'button, a[href], select, label:has(input[type="file"])';
/** Milliseconds: short enough to feel like a tick, not a buzz. */
const LIGHT = 12;

function switchTick() {
  const label = document.createElement('label');
  label.ariaHidden = 'true';
  label.style.display = 'none';
  const input = document.createElement('input');
  input.type = 'checkbox';
  input.setAttribute('switch', '');
  label.append(input);
  document.head.append(label);
  label.click();
  label.remove();
}

export function lightTap() {
  // iPhones have no vibrate, although the types say it is always there.
  const phone: Partial<Navigator> = navigator;
  if (phone.vibrate) phone.vibrate(LIGHT);
  else if (navigator.maxTouchPoints > 0 && 'switch' in HTMLInputElement.prototype) switchTick();
}

/**
 * Springs back from the pressed size (base.css). The :active style alone is not enough: a quick
 * tap ends before it is ever drawn.
 */
function springBack(element: Element) {
  if (element.matches('select') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const pressed = getComputedStyle(element).getPropertyValue('--press') || '0.95';
  element.animate([{ scale: pressed }, { scale: 1.015, offset: 0.6 }, { scale: 1 }], {
    duration: 260,
    easing: 'ease-out',
  });
}

/** One listener for the whole app, so new buttons get it too. It never changes what a tap does. */
export function startTapFeedback() {
  document.addEventListener(
    'click',
    (event) => {
      // Clicks made by code (also the one in switchTick) are not taps.
      if (!event.isTrusted || !(event.target instanceof Element)) return;
      const pressed = event.target.closest(PRESSABLE);
      if (!pressed) return;
      lightTap();
      springBack(pressed);
    },
    { capture: true },
  );
  // iPhones show the pressed look (:active) only when the page listens for touches.
  document.addEventListener('touchstart', () => {}, { passive: true });
}
