/** Symboles 2D top-down des meubles IKEA (dos contre le mur en -y, façade vers la pièce en +y). */
const n = (v: number) => +v.toFixed(3);
const rect = (x: number, y: number, w: number, h: number, c = 'fd', r = 0) =>
  `<rect class="${c}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${r ? ` rx="${n(r)}"` : ''}/>`;
const circle = (x: number, y: number, r: number, c = 'fd') => `<circle class="${c}" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/>`;
const line = (a: number, b: number, c: number, d: number, cls = 'fd') => `<path class="${cls}" d="M${n(a)} ${n(b)}L${n(c)} ${n(d)}"/>`;

export function ikeaItemSymbol(kind: string, w: number, d: number): string | null {
  if (!kind.startsWith('ikea-')) return null;
  const x = -w / 2;
  const y = -d / 2;
  const base = (c = 'fu', r = 0.02) => rect(x, y, w, d, c, r);

  // Canapés d'angle / méridienne en L
  if (kind === 'ikea-kivik-meridienne' || kind === 'ikea-soderhamn-meridienne' || kind === 'ikea-friheten') {
    const chW = kind === 'ikea-kivik-meridienne' ? 0.96 : kind === 'ikea-soderhamn-meridienne' ? 0.93 : 0.90;
    const seatD = 0.95;
    return (
      `<path class="fu" d="M${n(x)} ${n(y)}H${n(-x)}V${n(y + seatD)}H${n(x + chW)}V${n(-y)}H${n(x)}Z"/>` +
      line(x + 0.16, y + 0.22, -x - 0.16, y + 0.22) +
      line(x + 0.16, y + 0.22, x + 0.16, -y - 0.06) +
      line(x + chW, y + 0.22, x + chW, y + seatD) +
      line(-x - 0.16, y + 0.04, -x - 0.16, y + seatD - 0.04)
    );
  }

  // Canapés droits
  if (kind.startsWith('ikea-kivik-') || kind.startsWith('ikea-soderhamn-') || kind.startsWith('ikea-landskrona-') || kind === 'ikea-klippan') {
    const arm = kind === 'ikea-kivik-2' || kind === 'ikea-kivik-3' ? 0.20 : kind === 'ikea-soderhamn-3' ? 0.08 : 0.14;
    const seats = kind.endsWith('-3') ? 3 : 2;
    let seps = '';
    const innerW = w - arm * 2;
    for (let i = 1; i < seats; i++) {
      const sx = x + arm + (innerW * i) / seats;
      seps += line(sx, y + 0.24, sx, -y - 0.04);
    }
    return (
      base('fu', 0.05) +
      rect(x + 0.04, y + 0.04, w - 0.08, 0.20, 'fd', 0.04) +
      rect(x + 0.02, y + 0.24, arm, d - 0.28, 'fd', 0.03) +
      rect(-x - arm - 0.02, y + 0.24, arm, d - 0.28, 'fd', 0.03) +
      seps
    );
  }

  // Fauteuils & repose-pieds
  if (kind === 'ikea-strandmon' || kind === 'ikea-poang' || kind === 'ikea-ekenaset') {
    const ear = kind === 'ikea-strandmon' ? 0.04 : 0.02;
    return (
      base('fu', kind === 'ikea-poang' ? 0.04 : 0.07) +
      rect(x + 0.06, y + 0.05, w - 0.12, 0.20, 'fd', 0.04) +
      rect(x + ear, y + 0.20, 0.10, d - 0.26, 'fd', 0.03) +
      rect(-x - 0.10 - ear, y + 0.20, 0.10, d - 0.26, 'fd', 0.03)
    );
  }
  if (kind === 'ikea-repose-pieds') return base('fu', 0.06) + rect(x + 0.06, y + 0.06, w - 0.12, d - 0.12, 'fd', 0.04);

  // Tables
  if (kind === 'ikea-lisabo-ronde') return circle(0, 0, Math.min(w, d) / 2, 'fu') + circle(0, 0, Math.min(w, d) * 0.38);
  if (kind === 'ikea-stockholm-basse') return `<ellipse class="fu" cx="0" cy="0" rx="${n(w / 2)}" ry="${n(d / 2)}"/>` + `<ellipse class="fd" cx="0" cy="0" rx="${n(w * 0.43)}" ry="${n(d * 0.38)}"/>`;
  if (kind === 'ikea-norden-rabats') return base('fu', 0.02) + line(-0.13, y, -0.13, -y) + line(0.13, y, 0.13, -y);
  if (
    kind === 'ikea-lack-basse' ||
    kind === 'ikea-lack-carree' ||
    kind === 'ikea-fjallbo-basse' ||
    kind === 'ikea-lisabo-140' ||
    kind === 'ikea-ekedalen-120' ||
    kind === 'ikea-morbylanga-220'
  ) {
    return base('fu', 0.02) + rect(x + 0.04, y + 0.04, w - 0.08, d - 0.08);
  }

  // Chaises & banc
  if (kind === 'ikea-odger-chaise' || kind === 'ikea-tobias-chaise' || kind === 'ikea-stefan-chaise') {
    return base('fu', 0.06) + line(x + 0.05, y + 0.08, -x - 0.05, y + 0.08);
  }
  if (kind === 'ikea-ekedalen-banc') return base('fu', 0.02) + line(x + 0.04, 0, -x - 0.04, 0);

  // Rangement & déco
  if (kind.startsWith('ikea-besta-') || kind === 'ikea-fjallbo-tv') {
    const bays = Math.max(2, Math.round(w / 0.6));
    let lines = '';
    for (let i = 1; i < bays; i++) lines += line(x + (w * i) / bays, y, x + (w * i) / bays, -y);
    return base('fu', 0.01) + lines + line(x, -y - 0.04, -x, -y - 0.04);
  }
  if (kind === 'ikea-billy-80' || kind === 'ikea-billy-40' || kind === 'ikea-hemnes-vitrine' || kind === 'ikea-vittsjo') {
    return base('fu', 0.01) + line(x, 0, -x, 0) + (w >= 0.8 ? line(0, y, 0, -y) : '');
  }
  if (kind === 'ikea-kallax-2x2' || kind === 'ikea-kallax-4x4') {
    const cols = kind === 'ikea-kallax-4x4' ? 4 : 2;
    let lines = '';
    for (let i = 1; i < cols; i++) lines += line(x + (w * i) / cols, y, x + (w * i) / cols, -y);
    return base('fu', 0.01) + lines + line(x, -y - 0.04, -x, -y - 0.04);
  }
  if (kind === 'ikea-raskog') return base('fu', 0.04) + rect(x + 0.04, y + 0.04, w - 0.08, d - 0.08, 'fd', 0.02);
  if (kind === 'ikea-hektar-lamp') return circle(0, 0, Math.min(w, d) * 0.45, 'fu') + circle(0, 0, Math.min(w, d) * 0.16);
  if (kind === 'ikea-stoense-tapis') return base('fu', 0.02) + rect(x + 0.09, y + 0.09, w - 0.18, d - 0.18);

  // Chambre
  if (kind.startsWith('ikea-malm-lit-') || kind === 'ikea-hemnes-lit-160') {
    const pw = w / 2 - 0.14;
    return base('fu', 0.03) + line(x, y + 0.56, -x, y + 0.56) + rect(x + 0.08, y + 0.10, pw, 0.36, 'fd', 0.05) + rect(0.06, y + 0.10, pw, 0.36, 'fd', 0.05);
  }
  if (kind === 'ikea-malm-chevet' || kind.startsWith('ikea-malm-commode-') || kind === 'ikea-hemnes-commode-3') {
    return base('fu', 0.01) + line(x, -y - 0.05, -x, -y - 0.05) + (w >= 1.5 ? line(0, y, 0, -y) : '');
  }
  if (kind.startsWith('ikea-pax-')) {
    const doors = Math.max(2, Math.round(w / 0.5));
    let lines = '';
    for (let i = 1; i < doors; i++) lines += line(x + (w * i) / doors, y, x + (w * i) / doors, -y);
    return base('fu', 0.01) + lines + line(x, -y - 0.04, -x, -y - 0.04);
  }

  // Bureau
  if (kind === 'ikea-micke-angle') {
    return `<path class="fu" d="M${n(x)} ${n(y)}H${n(-x)}V${n(y + 0.50)}H${n(x + 0.50)}V${n(-y)}H${n(x)}Z"/>` + rect(x + 0.12, y + 0.08, 0.36, 0.08);
  }
  if (kind.startsWith('ikea-micke-') || kind === 'ikea-alex-bureau' || kind.startsWith('ikea-mittzon-') || kind === 'ikea-lisabo-bureau') {
    return base('fu', 0.015) + rect(-0.20, y + 0.06, 0.40, 0.08) + line(x, -y - 0.04, -x, -y - 0.04);
  }
  if (kind === 'ikea-alex-caisson') return base('fu', 0.01) + line(x, -y - 0.05, -x, -y - 0.05);
  if (kind === 'ikea-markus' || kind === 'ikea-matchspel') {
    return circle(0, 0, Math.min(w, d) * 0.44, 'fu') + rect(x + 0.10, y + 0.04, w - 0.20, 0.10, 'fd', 0.03);
  }

  return null;
}
