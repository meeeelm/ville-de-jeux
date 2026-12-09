export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function chip(p) {
  return `<span class="dot" style="background:${p.color}"></span>${esc(p.name)}`;
}
