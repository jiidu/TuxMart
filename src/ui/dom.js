/** Creates an element; children may be elements or plain text. */
export function element(tag, properties = {}, ...children) {
  const { dataset, style, ...rest } = properties;
  const result = Object.assign(document.createElement(tag), rest);
  Object.assign(result.dataset, dataset);
  for (const [name, value] of Object.entries(style ?? {})) result.style.setProperty(name, value);
  result.append(...children);
  return result;
}

export function cssColor(color) {
  return `#${color.toString(16).padStart(6, '0')}`;
}
