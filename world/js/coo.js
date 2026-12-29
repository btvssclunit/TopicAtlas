// The koel's call as it sounds: 呜呜呜, first middle-sized, then big, then small. Only what is shown changes; the text itself stays the same for reading aloud.
export function coo(el) {
  if (!el || !el.textContent.includes('呜呜呜')) return; const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT), L = []; while (w.nextNode()) if (w.currentNode.data.includes('呜呜呜') && !w.currentNode.parentElement.closest('.coo')) L.push(w.currentNode);
  for (const n of L) { const f = document.createDocumentFragment(); n.data.split('呜呜呜').forEach((t, i) => { if (i) { const s = document.createElement('span'); s.className = 'coo'; s.innerHTML = '<i>呜</i><i>呜</i><i>呜</i>'; f.append(s); } f.append(t); }); n.replaceWith(f); }
}
