/**
 * Creates the Audit Note on/off capsule switch with no framework dependency.
 * Suitable for a Manifest V3 popup, side panel, options page, or content UI.
 */
export function createCapsuleSwitch({
  checked = false,
  onLabel = '已开启',
  offLabel = '已关闭',
  ariaLabel,
  disabled = false,
  onChange,
} = {}) {
  const control = document.createElement('button');
  control.type = 'button';
  control.className = 'an-capsule-switch';
  control.setAttribute('role', 'switch');

  const onText = document.createElement('span');
  onText.className = 'an-capsule-switch__label an-capsule-switch__label--on';
  onText.textContent = onLabel;

  const offText = document.createElement('span');
  offText.className = 'an-capsule-switch__label an-capsule-switch__label--off';
  offText.textContent = offLabel;

  control.append(onText, offText);

  function setChecked(nextChecked, { emit = false } = {}) {
    const next = Boolean(nextChecked);
    control.dataset.checked = String(next);
    control.setAttribute('aria-checked', String(next));
    control.setAttribute('aria-label', ariaLabel ?? (next ? onLabel : offLabel));

    if (emit) {
      onChange?.(next, control);
      control.dispatchEvent(new CustomEvent('capsulechange', {
        bubbles: true,
        detail: { checked: next },
      }));
    }
  }

  control.disabled = disabled;
  control.addEventListener('click', () => {
    if (!control.disabled) setChecked(control.dataset.checked !== 'true', { emit: true });
  });

  setChecked(checked);
  return { element: control, setChecked };
}
