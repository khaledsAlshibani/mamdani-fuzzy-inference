import type { FiredRule, InferenceResult } from '../types.ts';
import { createButton, createElement, createIcon, createSvgElement, type IconName } from './dom.ts';

export interface InputFormElements {
  form: HTMLFormElement;
  speedInput: HTMLInputElement;
  capacityInput: HTMLInputElement;
  speedError: HTMLElement;
  capacityError: HTMLElement;
}

const formatTwo = (value: number): string => value.toFixed(2);
const formatFour = (value: number): string => value.toFixed(4);

function createResultSection(iconName: IconName, title: string, content: HTMLElement): HTMLElement {
  const heading = createElement('h3', 'section-title', createIcon(iconName), title);
  return createElement('section', 'section', heading, content);
}

/** Builds the speed and battery capacity input form. */
export function createInputForm(
  onSubmit: () => void,
  onUseSlideValues: () => void,
  onFieldInput: (name: 'speed' | 'capacity') => void,
): InputFormElements {
  const title = createElement('h2', 'title', 'Inputs');
  const lead = createElement('p', 'lead', 'Estimate a normalized risk score from speed and battery capacity.');

  const speedLabel = createElement('label', '', 'Speed ', createElement('span', 'unit', '(m/hr)'));
  speedLabel.htmlFor = 'speed';
  const speedInput = createElement('input');
  speedInput.id = 'speed';
  speedInput.name = 'speed';
  speedInput.type = 'number';
  speedInput.min = '0';
  speedInput.max = '1000';
  speedInput.step = 'any';
  speedInput.inputMode = 'decimal';
  speedInput.required = true;
  speedInput.setAttribute('aria-describedby', 'range-hint speed-error');
  const speedError = createElement('p', 'field-error');
  speedError.id = 'speed-error';
  speedError.setAttribute('aria-live', 'polite');

  const capacityLabel = createElement('label', '', 'Battery capacity ', createElement('span', 'unit', '(mAh)'));
  capacityLabel.htmlFor = 'capacity';
  const capacityInput = createElement('input');
  capacityInput.id = 'capacity';
  capacityInput.name = 'capacity';
  capacityInput.type = 'number';
  capacityInput.min = '0';
  capacityInput.max = '1000';
  capacityInput.step = 'any';
  capacityInput.inputMode = 'decimal';
  capacityInput.required = true;
  capacityInput.setAttribute('aria-describedby', 'range-hint capacity-error');
  const capacityError = createElement('p', 'field-error');
  capacityError.id = 'capacity-error';
  capacityError.setAttribute('aria-live', 'polite');

  speedInput.addEventListener('input', () => onFieldInput('speed'));
  capacityInput.addEventListener('input', () => onFieldInput('capacity'));

  const fields = createElement(
    'div',
    'fields',
    createElement('div', 'field', speedLabel, speedInput, speedError),
    createElement('div', 'field', capacityLabel, capacityInput, capacityError),
  );

  const hint = createElement(
    'p',
    'meta',
    'Enter values from 0 to 1,000 for each input. The model divides each by 1,000.',
  );
  hint.id = 'range-hint';

  const submitButton = createButton('primary', undefined, createIcon('arrowRight'), 'Calculate risk');
  submitButton.type = 'submit';

  const slideButton = createButton('ghost', onUseSlideValues, createIcon('rotateCcw'), 'Use slide values');
  slideButton.id = 'slide-case';

  const actions = createElement('div', 'actions', submitButton, slideButton);

  const form = createElement('form', '', title, lead, fields, hint, actions);
  form.id = 'inputs';
  form.noValidate = true;
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    onSubmit();
  });

  return { form, speedInput, capacityInput, speedError, capacityError };
}

function createChartFigure(result: InferenceResult): HTMLElement {
  const [left, width, top, bottom] = [38, 344, 16, 120];
  const mapX = (risk: number) => left + risk * width;
  const mapY = (degree: number) => bottom - degree * (bottom - top);

  const curvePath = result.curve
    .map(({ risk, degree }, index) => `${index === 0 ? 'M' : 'L'}${mapX(risk).toFixed(1)},${mapY(degree).toFixed(1)}`)
    .join(' ');
  const areaPath = `${curvePath} L${mapX(1)},${bottom} L${mapX(0)},${bottom} Z`;
  const centroidX = mapX(result.centroid).toFixed(1);

  const svg = createSvgElement('svg', {
    class: 'chart-svg',
    viewBox: '0 0 400 164',
    role: 'img',
    'aria-labelledby': 'curve-title curve-description',
  });

  const titleNode = createSvgElement('title', { id: 'curve-title' }, 'Aggregated output and centroid');
  const descNode = createSvgElement(
    'desc',
    { id: 'curve-description' },
    `The membership envelope ranges from zero to one. The dashed line is the normalized risk score, ${formatFour(result.centroid)}.`,
  );
  svg.append(titleNode, descNode);

  for (const tick of [0, 0.5, 1]) {
    const y = mapY(tick);
    svg.append(
      createSvgElement('path', { class: tick === 0 ? 'axis-base' : 'grid', d: `M${left},${y}H${mapX(1)}` }),
      createSvgElement('text', { x: left - 8, y: y + 3.5, 'text-anchor': 'end' }, String(tick)),
    );
  }

  svg.append(
    createSvgElement('path', { class: 'area', d: areaPath }),
    createSvgElement('path', { class: 'curve', d: curvePath }),
    createSvgElement('path', { class: 'centroid-line', d: `M${centroidX},${top}V${bottom}` }),
  );

  for (const tick of [0, 0.25, 0.5, 0.75, 1]) {
    svg.append(
      createSvgElement('text', { x: mapX(tick), y: bottom + 18, 'text-anchor': 'middle' }, String(tick)),
    );
  }

  svg.append(
    createSvgElement('text', { x: left + width / 2, y: 158, 'text-anchor': 'middle' }, 'Normalized risk (z)'),
  );

  const legend = createElement(
    'span',
    'legend',
    createElement('span', 'key', createElement('i', 'key-line'), 'Aggregated curve'),
    createElement('span', 'key', createElement('i', 'key-centroid'), `Centroid (${formatFour(result.centroid)})`),
  );

  const caption = createElement(
    'figcaption',
    '',
    createElement('span', '', 'Membership envelope'),
    legend,
  );

  return createElement('figure', 'figure', caption, svg);
}

function createRuleTraceItem(rule: FiredRule, result: InferenceResult): HTMLElement {
  const { when, then, strength } = rule;
  const speedDegree = result.memberships.speed[when.speed];
  const capacityDegree = result.memberships.capacity[when.capacity];
  const summary = `min(${formatTwo(speedDegree)}, ${formatTwo(capacityDegree)}) = ${formatTwo(strength)} → risk = ${then.risk} (${when.speed}/${when.capacity})`;
  const conclusion = createElement('span', 'conclusion', createIcon('arrowRight'), summary);
  const body = createElement('div', 'rule-body', createElement('p', '', rule.explanation), conclusion);
  return createElement('li', strength === 0 ? 'is-inactive' : '', createElement('code', 'rule-id', rule.id), body);
}

/** Builds the full Mamdani inference result view. */
export function createResultView(result: InferenceResult): HTMLElement[] {
  const badge = createElement('p', 'badge', createIcon('circleCheck'), 'Center of area');
  const title = createElement('h2', 'result-title', 'Normalized risk score');

  const scoreOutput = createElement('output', '', formatFour(result.centroid));
  scoreOutput.id = 'score';
  scoreOutput.htmlFor.value = 'speed capacity';
  scoreOutput.setAttribute('aria-label', 'Normalized risk score');
  scoreOutput.setAttribute('aria-live', 'polite');

  const scoreBox = createElement('div', 'score', scoreOutput, createElement('span', '', ' / 1'));
  const resultHead = createElement('div', 'result-head', createElement('div', '', badge, title), scoreBox);
  const scaledLead = createElement(
    'p',
    'lead',
    `Corresponding risk index on the original 0–100 scale: ${result.scaledScore.toFixed(2)} / 100.`,
  );

  const chartSection = createResultSection('activity', 'Aggregated risk membership', createChartFigure(result));

  const breakdownList = createElement(
    'ul',
    'well',
    createElement(
      'li',
      '',
      createElement(
        'div',
        'item-row',
        createElement('span', 'item-name', 'Speed'),
        createElement('span', 'meta', `${result.inputs.speed} m/hr → ${formatTwo(result.normalized.speed)}`),
      ),
      createElement(
        'span',
        'item-values',
        `Low ${formatTwo(result.memberships.speed.low)} · Medium ${formatTwo(result.memberships.speed.medium)} · High ${formatTwo(result.memberships.speed.high)}`,
      ),
    ),
    createElement(
      'li',
      '',
      createElement(
        'div',
        'item-row',
        createElement('span', 'item-name', 'Battery capacity'),
        createElement('span', 'meta', `${result.inputs.capacity} mAh → ${formatTwo(result.normalized.capacity)}`),
      ),
      createElement(
        'span',
        'item-values',
        `Low ${formatTwo(result.memberships.capacity.low)} · Medium ${formatTwo(result.memberships.capacity.medium)} · High ${formatTwo(result.memberships.capacity.high)}`,
      ),
    ),
    createElement(
      'li',
      '',
      createElement(
        'div',
        'item-row',
        createElement('span', 'item-name', 'Output clipping levels'),
        createElement('span', 'meta', 'max–min aggregation'),
      ),
      createElement(
        'span',
        'item-values',
        `Low ${formatTwo(result.caps.low)} · Normal ${formatTwo(result.caps.normal)} · High ${formatTwo(result.caps.high)}`,
      ),
    ),
  );
  const breakdownSection = createResultSection('listChecks', 'Fuzzification and clipping', breakdownList);

  const activeRules = result.rules.filter((rule) => rule.strength > 0);
  const inactiveRules = result.rules.filter((rule) => rule.strength === 0);

  const activeTrace = createElement('ol', 'trace', ...activeRules.map((rule) => createRuleTraceItem(rule, result)));
  const rulesContainer = createElement('div', '', activeTrace);

  if (inactiveRules.length > 0) {
    const inactiveTrace = createElement('ol', 'trace', ...inactiveRules.map((rule) => createRuleTraceItem(rule, result)));
    const summary = createElement(
      'summary',
      '',
      `Show ${inactiveRules.length} inactive rules (0.00 strength)`,
    );
    rulesContainer.append(createElement('details', 'rule-details', summary, inactiveTrace));
  }

  const rulesSection = createResultSection('lightbulb', 'Why this score? (Active rules)', rulesContainer);

  const assumptionsCallout = createElement(
    'div',
    'callout',
    createIcon('fileText'),
    createElement(
      'div',
      '',
      createElement('p', 'callout-label', 'Model assumptions'),
      createElement(
        'p',
        '',
        'The supplied slide provides 200 m/hr, 500 mAh, ÷ 1,000 scaling, and the output sketch. Input membership functions, output breakpoints, and the 9-rule matrix are illustrative assumptions, not instructor-confirmed answers or real-world probabilities.',
      ),
    ),
  );

  const resultBody = createElement(
    'div',
    'result-body',
    chartSection,
    breakdownSection,
    rulesSection,
    assumptionsCallout,
  );

  return [resultHead, scaledLead, addScrollFades(resultBody)];
}

/** Fades each edge that has more content beyond it. */
function addScrollFades(scrollArea: HTMLElement): HTMLElement {
  const updateFades = () => {
    const { scrollTop, scrollHeight, clientHeight } = scrollArea;
    scrollArea.classList.toggle('fade-top', scrollTop > 1);
    scrollArea.classList.toggle('fade-bottom', scrollTop + clientHeight < scrollHeight - 1);
  };
  scrollArea.addEventListener('scroll', updateFades, { passive: true });
  new ResizeObserver(updateFades).observe(scrollArea);
  return scrollArea;
}
