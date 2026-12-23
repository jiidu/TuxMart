/** Creates an element; children may be elements or plain text. */
export function element(tag, properties = {}, ...children) {
  const { dataset, style, ...rest } = properties;
  const result = Object.assign(document.createElement(tag), rest);
  Object.assign(result.dataset, dataset);
  for (const [name, value] of Object.entries(style ?? {})) result.style.setProperty(name, value);
  result.append(...children);
  return result;
}

export function formatTime(seconds) {
  const minutes = Math.floor(seconds / 60);
  const rest = (seconds - minutes * 60).toFixed(1).padStart(4, '0');
  return `${minutes}.${rest.replace('.', ',')}`;
}

export function cssColor(color) {
  return `#${color.toString(16).padStart(6, '0')}`;
}
