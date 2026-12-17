type ElementChild = Node | string;

export function createElement<TagName extends keyof HTMLElementTagNameMap>(
  tagName: TagName,
  className?: string,
  ...children: ElementChild[]
): HTMLElementTagNameMap[TagName] {
  const element = document.createElement(tagName);
  if (className) element.className = className;
  element.append(...children);
  return element;
}

export function createButton(
  className: string,
  onClick?: () => void,
  ...children: ElementChild[]
): HTMLButtonElement {
  const button = createElement('button', className, ...children);
  button.type = 'button';
  if (onClick) button.addEventListener('click', onClick);
  return button;
}

const SVG_NAMESPACE = 'http://www.w3.org/2000/svg';

export function createSvgElement<TagName extends keyof SVGElementTagNameMap>(
  tagName: TagName,
  attributes: Record<string, string | number> = {},
  ...children: (SVGElement | string)[]
): SVGElementTagNameMap[TagName] {
  const element = document.createElementNS(SVG_NAMESPACE, tagName);
  for (const [key, value] of Object.entries(attributes)) {
    element.setAttribute(key, String(value));
  }
  element.append(...children);
  return element;
}

// Lucide stroke paths use a 24 × 24 viewBox.
const ICON_PATHS = {
  activity: ['M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2'],
  alertCircle: ['M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z', 'M12 8v4', 'M12 16h.01'],
  arrowRight: ['M5 12h14', 'm12 5 7 7-7 7'],
  circleCheck: ['M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0', 'M9 12l2 2 4-4'],
  fileText: [
    'M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z',
    'M14 2v4a2 2 0 0 0 2 2h4',
    'M10 9H8',
    'M16 13H8',
    'M16 17H8',
  ],
  lightbulb: [
    'M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5',
    'M9 18h6',
    'M10 22h4',
  ],
  listChecks: ['m3 17 2 2 4-4', 'm3 7 2 2 4-4', 'M13 6h8', 'M13 12h8', 'M13 18h8'],
  rotateCcw: ['M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8', 'M3 3v5h5'],
} as const;

export type IconName = keyof typeof ICON_PATHS;

export function createIcon(name: IconName): SVGSVGElement {
  const svg = createSvgElement('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' });
  svg.classList.add('icon');
  for (const pathData of ICON_PATHS[name]) {
    svg.append(createSvgElement('path', { d: pathData }));
  }
  return svg;
}
