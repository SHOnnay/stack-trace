// The incident's system strip as the eye last saw it: measured from the live SVG, in the incident stage's
// coordinates (that stage is pinned at the viewport origin when the trace chapter takes over, so these are
// also screen coordinates for the trace). Shared by the incident (where its cursor goes last) and the trace
// (which redraws the strip in exactly the same place before swallowing it).
export function measureStrip(doc = document) {
  const sec = doc.getElementById('incident'); if (!sec) return null;
  const st = sec.querySelector('.stage').getBoundingClientRect(), svg = sec.querySelector('.inc__sys');
  const rel = r => ({ x: r.left - st.left, y: r.top - st.top, w: r.width, h: r.height });
  const scale = svg.getBoundingClientRect().width / 1200; // viewBox is 1200 wide
  const nodes = [...svg.querySelectorAll('.node')].map(g => ({
    ...rel(g.querySelector('rect').getBoundingClientRect()),
    name: g.querySelector('text')?.textContent || '', bad: g.classList.contains('bad'), ext: g.classList.contains('ext'),
  }));
  const links = [...svg.querySelectorAll('.link')].map(l => ({ ...rel(l.getBoundingClientRect()), bad: l.classList.contains('bad') }));
  const pile = [...svg.querySelectorAll('.pile')].filter(r => +r.getAttribute('opacity') > 0.5).map(r => rel(r.getBoundingClientRect()));
  const xm = rel(svg.querySelector('.x').getBoundingClientRect());
  const ly = links.length ? links[0].y + links[0].h / 2 : xm.y + xm.h / 2;
  const mobile = innerWidth < 700;
  const slot = { w: mobile ? 12 : 16, h: mobile ? 20 : 28 };
  slot.x = xm.x + xm.w / 2 - slot.w / 2; slot.y = ly - (mobile ? 46 : 70);
  return { nodes, links, pile, xm, ly, slot, font: 19 * scale, w: st.width, h: st.height };
}
