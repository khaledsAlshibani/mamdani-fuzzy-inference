import { infer } from './inference-engine.ts';
import { defaults, scale } from './knowledge-base/index.ts';
import { mountBackground } from './ui/background.ts';
import { createElement, createIcon } from './ui/dom.ts';
import { animateCardEntrance, animateResultReveal } from './ui/motion.ts';
import { createInputForm, createResultView } from './ui/views.ts';

type FieldName = 'speed' | 'capacity';

const appCard = document.querySelector<HTMLElement>('#app');
if (!appCard) throw new Error('Missing application container: #app');

const noticeBanner = createElement('div', 'notice');
noticeBanner.setAttribute('role', 'status');
noticeBanner.hidden = true;

const resultArea = createElement('div', 'result-area');
resultArea.id = 'result';
resultArea.hidden = true;

function showNotice(message: string, isError = false): void {
  noticeBanner.hidden = !message;
  noticeBanner.classList.toggle('is-error', isError);
  if (!message) {
    noticeBanner.replaceChildren();
    return;
  }
  noticeBanner.replaceChildren(createIcon('alertCircle'), createElement('span', '', message));
}

function setFieldError(name: FieldName, message: string): void {
  const input = name === 'speed' ? formElements.speedInput : formElements.capacityInput;
  const errorElement = name === 'speed' ? formElements.speedError : formElements.capacityError;
  if (message) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
  errorElement.textContent = message;
}

function validateField(input: HTMLInputElement): string {
  const value = input.valueAsNumber;
  if (input.validity.badInput) return 'Enter a valid number.';
  if (input.value === '') return 'Enter a value.';
  if (!Number.isFinite(value) || value < 0 || value > scale) {
    return `Enter a value from 0 to ${scale.toLocaleString('en-US')}.`;
  }
  return '';
}

function calculate(focusFirstError: boolean, animateUpdate: boolean): void {
  const fields: readonly [FieldName, HTMLInputElement][] = [
    ['speed', formElements.speedInput],
    ['capacity', formElements.capacityInput],
  ];

  let firstErrorField: HTMLInputElement | undefined;
  for (const [name, input] of fields) {
    const message = validateField(input);
    setFieldError(name, message);
    if (message && !firstErrorField) firstErrorField = input;
  }

  if (firstErrorField) {
    resultArea.hidden = true;
    showNotice('Correct the highlighted input before calculating risk.', true);
    if (focusFirstError) firstErrorField.focus();
    return;
  }

  const result = infer({
    speed: formElements.speedInput.valueAsNumber,
    capacity: formElements.capacityInput.valueAsNumber,
  });

  showNotice('');
  resultArea.hidden = false;
  resultArea.replaceChildren(...createResultView(result));
  if (animateUpdate) animateResultReveal(resultArea);
}

function useSlideValues(animateUpdate = true): void {
  formElements.speedInput.value = String(defaults.speed);
  formElements.capacityInput.value = String(defaults.capacity);
  calculate(false, animateUpdate);
}

const formElements = createInputForm(
  () => calculate(true, true),
  () => useSlideValues(true),
  (name) => {
    setFieldError(name, '');
    resultArea.hidden = true;
    showNotice('Inputs changed. Select Calculate risk to update the result.');
  },
);

appCard.append(formElements.form, noticeBanner, resultArea);
mountBackground();
useSlideValues(false);
animateCardEntrance(appCard);
