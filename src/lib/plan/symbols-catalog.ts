/** Symboles 2D dédiés : électricité NF C 15-100, cuisine modulaire et salle de bain. */
const n = (v: number) => +v.toFixed(3);
const rect = (x: number, y: number, w: number, h: number, c = 'fd', r = 0) =>
  `<rect class="${c}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${r ? ` rx="${n(r)}"` : ''}/>`;
const circle = (x: number, y: number, r: number, c = 'fd') => `<circle class="${c}" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/>`;
const line = (a: number, b: number, c: number, d: number, cls = 'fd') => `<path class="${cls}" d="M${n(a)} ${n(b)}L${n(c)} ${n(d)}"/>`;
const label = (x: number, y: number, text: string) => `<text class="el-t" x="${n(x)}" y="${n(y)}">${text}</text>`;

/** Renvoie le symbole SVG centré (en mètres), ou null si l'article est géré par symbols.ts. */
export function catalogItemSymbol(kind: string, w: number, d: number): string | null {
  const x = -w / 2;
  const y = -d / 2;

  // ---------- Électricité (NF C 15-100) ----------
  if (kind.startsWith('elec-')) {
    const wy = y; // bord mural (-d/2) ; +y pointe vers la pièce
    const sy = wy + 0.14;
    if (kind === 'elec-prise' || kind === 'elec-prise-double' || kind === 'elec-prise-triple' || kind === 'elec-prise-quadruple' || kind === 'elec-prise-plan' || kind === 'elec-prise-usb' || kind === 'elec-prise-ip44' || kind === 'elec-prise-32a') {
      const r = 0.085;
      const base =
        `<path class="el" d="M0 ${n(wy)}V${n(sy - r)}"/>` +
        `<path class="el-f" d="M${n(-r)} ${n(sy)}A${n(r)} ${n(r)} 0 0 1 ${n(r)} ${n(sy)}"/>` +
        `<path class="el" d="M0 ${n(sy - r)}V${n(sy - r - 0.055)}M${n(-0.045)} ${n(sy - r - 0.055)}H${n(0.045)}"/>`;
      if (kind === 'elec-prise-double') return base + label(0.16, sy - 0.02, '×2');
      if (kind === 'elec-prise-triple') return base + label(0.17, sy - 0.02, '×3');
      if (kind === 'elec-prise-quadruple') return base + label(0.18, sy - 0.02, '×4');
      if (kind === 'elec-prise-plan') return base + label(0, sy + 0.08, '115');
      if (kind === 'elec-prise-usb') return base + label(0, sy + 0.08, 'USB');
      if (kind === 'elec-prise-ip44') return base + label(0, sy + 0.08, 'IP44');
      if (kind === 'elec-prise-32a') return `<path class="el" d="M0 ${n(wy)}V${n(sy - r)}"/>` + rect(-r, sy - r, r * 2, r * 2, 'el-f', 0.01) + label(0, sy + 0.01, '32A');
      return base;
    }
    if (kind === 'elec-prise-plan-angle') {
      return rect(-0.075, -0.075, 0.15, 0.15, 'el-f', 0.015) + label(0, 0, '×3');
    }
    if (kind === 'elec-prise-escamotable') {
      return circle(0, 0, 0.075, 'el-f') + circle(0, 0, 0.04, 'el');
    }
    if (kind === 'elec-sortie-cable') {
      return line(0, wy, 0, sy - 0.04, 'el') + circle(0, sy, 0.04, 'el-f') + `<path class="el" d="M-0.06 ${n(sy + 0.04)}Q0 ${n(sy + 0.11)} 0.06 ${n(sy + 0.04)}"/>`;
    }
    if (kind === 'elec-inter' || kind === 'elec-inter-double' || kind === 'elec-va-et-vient' || kind === 'elec-inter-temoin' || kind === 'elec-inter-detecteur' || kind === 'elec-variateur' || kind === 'elec-volet') {
      const sw = line(0, wy, 0, sy - 0.05, 'el') + circle(0, sy, 0.055, 'el-f');
      if (kind === 'elec-inter') return sw + `<path class="el" d="M0.035 ${n(sy - 0.04)}L0.14 ${n(sy + 0.09)}L0.175 ${n(sy + 0.055)}"/>`;
      if (kind === 'elec-inter-double')
        return (
          sw +
          `<path class="el" d="M0.035 ${n(sy - 0.04)}L0.14 ${n(sy + 0.09)}L0.175 ${n(sy + 0.055)}M-0.035 ${n(sy - 0.04)}L-0.14 ${n(sy + 0.09)}L-0.175 ${n(sy + 0.055)}"/>`
        );
      if (kind === 'elec-va-et-vient')
        return (
          sw +
          `<path class="el" d="M0.035 ${n(sy - 0.04)}L0.14 ${n(sy + 0.09)}L0.175 ${n(sy + 0.055)}M-0.035 ${n(sy + 0.04)}L-0.12 ${n(sy + 0.14)}L-0.155 ${n(sy + 0.11)}"/>`
        );
      if (kind === 'elec-inter-temoin')
        return sw + `<path class="el" d="M0.035 ${n(sy - 0.04)}L0.14 ${n(sy + 0.09)}L0.175 ${n(sy + 0.055)}"/>` + circle(0, sy, 0.022, 'el');
      if (kind === 'elec-inter-detecteur')
        return sw + `<path class="el" d="M-0.08 ${n(sy + 0.09)}A0.11 0.11 0 0 0 0.08 ${n(sy + 0.09)}M-0.12 ${n(sy + 0.14)}A0.17 0.17 0 0 0 0.12 ${n(sy + 0.14)}"/>`;
      if (kind === 'elec-variateur')
        return sw + `<path class="el" d="M-0.09 ${n(sy + 0.09)}L0.1 ${n(sy - 0.09)}M0.04 ${n(sy - 0.09)}H0.1V${n(sy - 0.03)}"/>` + label(0, sy + 0.14, 'VAR');
      return sw + `<path class="el" d="M-0.045 ${n(sy + 0.09)}L0 ${n(sy + 0.02)}L0.045 ${n(sy + 0.09)}ZM-0.045 ${n(sy + 0.13)}L0 ${n(sy + 0.2)}L0.045 ${n(sy + 0.13)}Z"/>`;
    }
    if (kind === 'elec-rj45') return line(0, wy, 0, sy - 0.08, 'el') + rect(-0.085, sy - 0.08, 0.17, 0.16, 'el-f', 0.015) + label(0, sy, 'RJ');
    if (kind === 'elec-tv') return line(0, wy, 0, sy - 0.08, 'el') + rect(-0.085, sy - 0.08, 0.17, 0.16, 'el-f', 0.015) + label(0, sy, 'TV');
    if (kind === 'elec-thermostat') return line(0, wy, 0, sy - 0.08, 'el') + rect(-0.09, sy - 0.08, 0.18, 0.15, 'el-f', 0.02) + label(0, sy, 'T°');
    if (kind === 'elec-borne-irve') return rect(-0.12, wy, 0.24, 0.20, 'el-f', 0.02) + label(0, wy + 0.10, 'VE');
    if (kind === 'elec-suspension') {
      const r = Math.min(w, d) * 0.48;
      return circle(0, 0, r, 'el-f') + circle(0, 0, r * 0.52, 'el') + line(-r * 0.7, -r * 0.7, r * 0.7, r * 0.7, 'el') + line(-r * 0.7, r * 0.7, r * 0.7, -r * 0.7, 'el');
    }
    if (kind === 'elec-rail-spots') {
      return line(x + 0.04, 0, -x - 0.04, 0, 'el') + [-0.34, 0, 0.34].map((sx) => circle(sx, 0, 0.055, 'el-f') + circle(sx, 0, 0.026, 'el')).join('');
    }
    if (kind === 'elec-applique') {
      const r = 0.085;
      return line(0, wy, 0, sy - r, 'el') + circle(0, sy, r, 'el-f') + line(-r * 0.7, sy - r * 0.7, r * 0.7, sy + r * 0.7, 'el') + line(-r * 0.7, sy + r * 0.7, r * 0.7, sy - r * 0.7, 'el');
    }
    if (kind === 'elec-plafonnier') {
      const r = Math.min(w, d) * 0.48;
      return circle(0, 0, r, 'el-f') + line(-r * 0.7, -r * 0.7, r * 0.7, r * 0.7, 'el') + line(-r * 0.7, r * 0.7, r * 0.7, -r * 0.7, 'el');
    }
    if (kind === 'elec-spot') {
      const r = Math.min(w, d) * 0.55;
      return circle(0, 0, r, 'el-f') + circle(0, 0, r * 0.48, 'el');
    }
    if (kind === 'elec-vmc') {
      const r = Math.min(w, d) * 0.52;
      return circle(0, 0, r, 'el-f') + circle(0, 0, r * 0.42, 'el') + line(-r, 0, r, 0, 'el');
    }
  }

  // ---------- Cuisine (Delinia iD / GoodHome) ----------
  if (kind.startsWith('cui-')) {
    const base = (c = 'fu', r = 0.01) => rect(x, y, w, d, c, r);
    if (kind === 'cui-angle-90') {
      const arm = 0.60;
      return (
        `<path class="fu" d="M${n(x)} ${n(y)}H${n(-x)}V${n(y + arm)}H${n(x + arm)}V${n(-y)}H${n(x)}Z"/>` +
        line(x + arm - 0.05, y + arm - 0.05, -x, y + arm - 0.05) +
        line(x + arm - 0.05, y + arm - 0.05, x + arm - 0.05, -y)
      );
    }
    if (kind === 'cui-haut-angle') {
      const arm = 0.35;
      return `<path class="fu-up" d="M${n(x)} ${n(y)}H${n(-x)}V${n(y + arm)}H${n(x + arm)}V${n(-y)}H${n(x)}Z"/>`;
    }
    if (kind === 'cui-angle-106' || kind === 'cui-angle-120') {
      return base() + line(x, -y - 0.04, -x, -y - 0.04) + line(x + 0.46, y, x + 0.46, -y);
    }
    if (kind.startsWith('cui-bas-tiroirs-')) {
      return base() + line(x, -y - 0.05, -x, -y - 0.05) + line(x, -y - 0.11, -x, -y - 0.11) + line(-w * 0.15, -y - 0.025, w * 0.15, -y - 0.025);
    }
    if (kind.startsWith('cui-bas-evier-')) {
      const two = kind === 'cui-bas-evier-120';
      const bowls = two
        ? rect(x + 0.08, y + 0.11, w * 0.36, d - 0.22, 'fd', 0.04) + rect(x + w * 0.50, y + 0.11, w * 0.36, d - 0.22, 'fd', 0.04) + circle(0, y + 0.08, 0.025)
        : rect(x + 0.08, y + 0.11, w - 0.16, d - 0.22, 'fd', 0.04) + circle(0, y + 0.08, 0.025) + circle(0, 0, 0.022);
      return base() + bowls + line(x, -y - 0.04, -x, -y - 0.04);
    }
    if (kind === 'cui-bas-four-60') {
      return base() + line(x, -y - 0.04, -x, -y - 0.04) + rect(x + 0.06, y + 0.08, w - 0.12, d - 0.18, 'fd', 0.02);
    }
    if (kind === 'cui-bas-poubelle-60') {
      return base() + line(x, -y - 0.04, -x, -y - 0.04) + rect(x + 0.06, y + 0.10, w / 2 - 0.08, d - 0.22, 'fd', 0.02) + rect(0.02, y + 0.10, w / 2 - 0.08, d - 0.22, 'fd', 0.02);
    }
    if (kind.startsWith('cui-bas-')) {
      const sep = w >= 0.8 ? line(0, -y - 0.04, 0, -y) : '';
      return base() + line(x, -y - 0.04, -x, -y - 0.04) + sep;
    }
    if (kind.startsWith('cui-haut-') || kind === 'cui-etagere-120') {
      return base('fu-up') + (w >= 0.8 ? line(0, y, 0, -y) : '');
    }
    if (kind.startsWith('cui-col-') || kind === 'cui-demi-col-60') {
      return base() + line(x, y, -x, -y) + line(-x, y, x, -y) + (kind === 'cui-col-four-60' ? rect(x + 0.08, -y - 0.12, w - 0.16, 0.08) : '');
    }
    if (kind === 'cui-plaque-domino-30') {
      return rect(x, y, w, d, 'fu-up', 0.015) + circle(0, -d * 0.22, 0.07) + circle(0, d * 0.22, 0.06);
    }
    if (kind === 'cui-plaque-ind-3f-60') {
      return rect(x, y, w, d, 'fu-up', 0.015) + circle(-w * 0.24, -d * 0.20, 0.085) + circle(-w * 0.24, d * 0.20, 0.075) + circle(w * 0.20, 0, 0.11);
    }
    if (kind === 'cui-plaque-ind-4f-60' || kind === 'cui-plaque-vitro-60' || kind === 'cui-plaque-mixte-60') {
      const b = [-1, 1].flatMap((a) => [-1, 1].map((c) => circle(a * w * 0.24, c * d * 0.22, 0.08))).join('');
      const cross = kind === 'cui-plaque-mixte-60' ? line(-w * 0.34, -d * 0.22, -w * 0.14, -d * 0.22) + line(-w * 0.34, d * 0.22, -w * 0.14, d * 0.22) : '';
      return rect(x, y, w, d, 'fu-up', 0.015) + b + cross;
    }
    if (kind === 'cui-plaque-ind-flex-80') {
      return rect(x, y, w, d, 'fu-up', 0.015) + rect(x + 0.06, y + 0.07, 0.20, d - 0.14, 'fd', 0.02) + rect(-x - 0.26, y + 0.07, 0.20, d - 0.14, 'fd', 0.02) + circle(0, 0, 0.095);
    }
    if (kind === 'cui-plaque-aspirante-80') {
      const b = [-1, 1].flatMap((a) => [-1, 1].map((c) => circle(a * w * 0.30, c * d * 0.22, 0.08))).join('');
      return rect(x, y, w, d, 'fu-up', 0.015) + b + rect(-0.07, -0.14, 0.14, 0.28, 'sa', 0.02);
    }
    if (kind === 'cui-plaque-gaz-4f-60' || kind === 'cui-plaque-gaz-5f-75') {
      const cross = (cx: number, cy: number, r: number) => circle(cx, cy, r) + line(cx - r, cy, cx + r, cy) + line(cx, cy - r, cx, cy + r);
      const pts = [-1, 1].flatMap((a) => [-1, 1].map((c) => cross(a * w * 0.27, c * d * 0.23, 0.075))).join('');
      return rect(x, y, w, d, 'fu-up', 0.015) + pts + (kind === 'cui-plaque-gaz-5f-75' ? cross(0, 0, 0.095) : '');
    }
    if (kind === 'cui-plaque-60' || kind === 'cui-plaque-80' || kind === 'cui-cuisiniere-90') {
      const burners = [-1, 1].flatMap((a) => [-1, 1].map((b) => circle((a * w) / 4.5, (b * d) / 4.6, Math.min(w, d) * 0.13))).join('');
      return base() + burners + (kind === 'cui-cuisiniere-90' ? circle(0, 0, 0.09) : '');
    }
    if (kind === 'cui-lv-60' || kind === 'cui-lv-45' || kind === 'cui-cave-vin-30') {
      return base() + line(x, y, -x, -y) + line(-x, y, x, -y) + line(x, -y - 0.05, -x, -y - 0.05);
    }
    if (kind === 'cui-frigo-60' || kind === 'cui-frigo-us') {
      return base() + line(x, y, -x, -y) + line(-x, y, x, -y) + (kind === 'cui-frigo-us' ? line(0, -y - 0.08, 0, -y) : '');
    }
    if (kind === 'cui-hotte-ilot-cyl-40') {
      return circle(0, 0, w / 2, 'fu-up') + circle(0, 0, w * 0.22);
    }
    if (kind === 'cui-hotte-ilot-90' || kind === 'cui-hotte-plafond-90') {
      return base('fu-up') + rect(x + 0.08, y + 0.08, w - 0.16, d - 0.16);
    }
    if (kind.startsWith('cui-hotte-')) {
      return base('fu-up') + rect(-0.14, y + 0.02, 0.28, Math.min(0.22, d - 0.04), 'fd', 0.01);
    }
    if (kind.startsWith('cui-ilot-') || kind === 'cui-peninsule-180') {
      return base('fu', 0.02) + rect(x + 0.06, y + 0.06, w - 0.12, d - 0.30, 'fd', 0.01) + line(x, -y - 0.22, -x, -y - 0.22);
    }
  }

  // ---------- Salle de bain (Sensea / Brico Dépôt) ----------
  if (kind.startsWith('sdb-')) {
    const base = (c = 'fu', r = 0.01) => rect(x, y, w, d, c, r);
    if (kind.startsWith('sdb-bac-qdr-') || kind === 'sdb-cabine-qdr-90') {
      const glass = kind === 'sdb-cabine-qdr-90' ? `<path class="fd" d="M${n(x)} ${n(-y - 0.02)}A${n(w - 0.02)} ${n(d - 0.02)} 0 0 0 ${n(-x - 0.02)} ${n(y)}"/>` : '';
      return `<path class="fu" d="M${n(x)} ${n(y)}H${n(-x)}A${n(w)} ${n(d)} 0 0 1 ${n(x)} ${n(-y)}Z"/>` + glass + circle(x + 0.16, y + 0.16, 0.045);
    }
    if (kind.startsWith('sdb-bac-')) {
      return base() + circle(0, 0, 0.045) + line(x, y, -x, -y) + line(-x, y, x, -y);
    }
    if (kind.startsWith('sdb-italienne-')) {
      return base() + circle(x + 0.22, 0, 0.045) + line(x, y, -x, -y) + line(-x, y, x, -y) + rect(x, -y - 0.04, w * 0.72, 0.04, 'sa');
    }
    if (kind.startsWith('sdb-cabine-')) {
      return base() + circle(0, 0, 0.045) + line(x, y, -x, -y) + line(-x, y, x, -y) + rect(x + 0.03, y + 0.03, w - 0.06, d - 0.06);
    }
    if (kind.startsWith('sdb-paroi-') || kind === 'sdb-porte-douche-90' || kind === 'sdb-pare-baignoire') {
      return rect(x, y, w, Math.max(d, 0.03), 'fu') + line(x, 0, -x, 0, 'sa');
    }
    if (kind === 'sdb-baignoire-angle-130') {
      return `<path class="fu" d="M${n(x)} ${n(y)}H${n(-x)}A${n(w)} ${n(d)} 0 0 1 ${n(x)} ${n(-y)}Z"/>` + circle(x + 0.24, y + 0.24, 0.035);
    }
    if (kind === 'sdb-baignoire-ilot-170') {
      return `<ellipse class="fu" cx="0" cy="0" rx="${n(w * 0.49)}" ry="${n(d * 0.48)}"/>` + `<ellipse class="fd" cx="0" cy="0" rx="${n(w * 0.40)}" ry="${n(d * 0.36)}"/>` + circle(0, 0, 0.03);
    }
    if (kind.startsWith('sdb-baignoire-')) {
      return base('fu', 0.06) + rect(x + 0.08, y + 0.08, w - 0.16, d - 0.16, 'fd', 0.16) + circle(x + 0.24, 0, 0.03);
    }
    if (kind.startsWith('sdb-double-vasque-')) {
      const cls = 'fu';
      return (
        base(cls, 0.02) +
        `<ellipse class="fd" cx="${n(-w * 0.25)}" cy="${n(d * 0.05)}" rx="${n(w * 0.17)}" ry="${n(d * 0.28)}"/>` +
        `<ellipse class="fd" cx="${n(w * 0.25)}" cy="${n(d * 0.05)}" rx="${n(w * 0.17)}" ry="${n(d * 0.28)}"/>` +
        circle(-w * 0.25, y + 0.08, 0.02) +
        circle(w * 0.25, y + 0.08, 0.02)
      );
    }
    if (kind.startsWith('sdb-vasque-') || kind === 'sdb-lave-mains-40') {
      const cls = kind.startsWith('sdb-vasque-susp-') ? 'fu-up' : 'fu';
      return base(cls, 0.02) + `<ellipse class="fd" cx="0" cy="${n(d * 0.05)}" rx="${n(w * 0.32)}" ry="${n(d * 0.30)}"/>` + circle(0, y + 0.07, 0.02);
    }
    if (kind.startsWith('sdb-miroir-') || kind.startsWith('sdb-armoire-miroir-')) {
      return rect(x, y, w, Math.max(d, 0.05), 'fu-up') + line(x + 0.03, y + 0.02, -x - 0.03, y + 0.02);
    }
    if (kind.startsWith('sdb-colonne-') || kind === 'sdb-demi-col-35') {
      return base(kind === 'sdb-colonne-30' ? 'fu-up' : 'fu') + line(x, y, -x, -y);
    }
    if (kind === 'sdb-wc-suspendu') {
      return rect(x, y, w, 0.18, 'fu', 0.01) + `<ellipse class="fu" cx="0" cy="${n(d * 0.16)}" rx="${n(w * 0.36)}" ry="${n(d * 0.34)}"/>`;
    }
    if (kind === 'sdb-wc-compact') {
      return rect(x + 0.02, y, w - 0.04, d * 0.26, 'fu', 0.02) + `<ellipse class="fu" cx="0" cy="${n(d * 0.15)}" rx="${n(w * 0.45)}" ry="${n(d * 0.34)}"/>`;
    }
    if (kind === 'sdb-bidet') {
      return `<ellipse class="fu" cx="0" cy="${n(d * 0.06)}" rx="${n(w * 0.45)}" ry="${n(d * 0.44)}"/>` + circle(0, y + 0.1, 0.025);
    }
    if (kind.startsWith('sdb-seche-serv-')) {
      return base('fu-up') + line(x + 0.04, 0, -x - 0.04, 0, 'sa') + circle(x + 0.04, 0, 0.02) + circle(-x - 0.04, 0, 0.02);
    }
  }

  return null;
}
