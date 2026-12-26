/** Symboles 2D d'architecture paysage et jardin, en mètres dans un repère centré. */
const n = (v: number) => +v.toFixed(3);
const rect = (x: number, y: number, w: number, h: number, c = 'fd', r = 0) =>
  `<rect class="${c}" x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}"${r ? ` rx="${n(r)}"` : ''}/>`;
const circle = (x: number, y: number, r: number, c = 'fd') =>
  `<circle class="${c}" cx="${n(x)}" cy="${n(y)}" r="${n(r)}"/>`;
const line = (a: number, b: number, c: number, d: number, cls = 'fd') =>
  `<path class="${cls}" d="M${n(a)} ${n(b)}L${n(c)} ${n(d)}"/>`;

export function gardenItemSymbol(kind: string, w: number, d: number): string | null {
  const x = -w / 2;
  const y = -d / 2;
  const base = (r = 0.03) => rect(x, y, w, d, 'fu', r);

  switch (kind) {
    case 'ext-abri-bois':
      return base(0.02) + line(x, 0, -x, 0) + line(x, y, -x, 0) + line(x, -y, -x, 0) + rect(-0.55, -y - 0.04, 1.1, 0.08, 'fu');
    case 'ext-pergola': {
      const posts = [-1, 1]
        .flatMap((a) => [-1, 1].map((b) => rect(a * (w / 2 - 0.08) - 0.06, b * (d / 2 - 0.08) - 0.06, 0.12, 0.12, 'fu')))
        .join('');
      const count = Math.max(4, Math.round(w / 0.35));
      const slats = Array.from({ length: count }, (_, i) => {
        const sx = x + ((i + 0.5) * w) / count;
        return line(sx, y + 0.08, sx, -y - 0.08);
      }).join('');
      return rect(x, y, w, d, 'fu-up', 0.02) + slats + posts;
    }
    case 'ext-carport': {
      const posts = [-1, 1]
        .flatMap((a) => [-1, 1].map((b) => rect(a * (w / 2 - 0.12) - 0.07, b * (d / 2 - 0.12) - 0.07, 0.14, 0.14, 'fu')))
        .join('');
      return rect(x, y, w, d, 'fu-up', 0.03) + line(x, y, -x, -y) + line(-x, y, x, -y) + posts;
    }
    case 'ext-serre':
      return (
        rect(x, y, w, d, 'fu-up', 0.02) +
        line(x, 0, -x, 0) +
        Array.from({ length: 4 }, (_, i) => line(x + ((i + 1) * w) / 5, y, x + ((i + 1) * w) / 5, -y)).join('') +
        rect(-0.38, -y - 0.04, 0.76, 0.08, 'fu')
      );
    case 'ext-abri-buches':
      return base(0.02) + line(x, 0, -x, 0) + Array.from({ length: 6 }, (_, i) => circle(x + 0.18 + (i * (w - 0.36)) / 5, 0, 0.09)).join('');
    case 'ext-spa':
      return (
        base(0.12) +
        rect(x + 0.14, y + 0.14, w - 0.28, d - 0.28, 'fd', 0.22) +
        [-1, 1].flatMap((a) => [-1, 1].map((b) => circle(a * (w * 0.24), b * (d * 0.24), 0.11))).join('')
      );
    case 'ext-transat':
      return base(0.04) + line(x + 0.04, y + d * 0.34, -x - 0.04, y + d * 0.34) + rect(x + 0.08, y + 0.08, w - 0.16, d * 0.2, 'fd', 0.04);
    case 'ext-parasol': {
      const r = Math.min(w, d) / 2;
      const oct = Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return `${n(Math.cos(a) * r)},${n(Math.sin(a) * r)}`;
      }).join(' ');
      const spokes = Array.from({ length: 8 }, (_, i) => {
        const a = (i / 8) * Math.PI * 2;
        return line(0, 0, Math.cos(a) * r, Math.sin(a) * r);
      }).join('');
      return `<polygon class="fu-up" points="${oct}"/>` + spokes + circle(0, 0, 0.08, 'fu');
    }
    case 'ext-salon-jardin':
      return (
        rect(x, y, w, d * 0.44, 'fu', 0.06) +
        rect(x + 0.12, y + 0.06, w - 0.24, d * 0.16, 'fd', 0.03) +
        rect(-0.55, y + d * 0.56, 1.1, d * 0.36, 'fu', 0.04) +
        rect(x + 0.08, y + d * 0.56, 0.58, d * 0.36, 'fu', 0.04) +
        rect(-x - 0.66, y + d * 0.56, 0.58, d * 0.36, 'fu', 0.04)
      );
    case 'ext-table-jardin':
      return (
        rect(x, y + 0.1, w, d - 0.2, 'fu', 0.03) +
        [-0.32, 0, 0.32].flatMap((k) => [rect(w * k - 0.18, y - 0.14, 0.36, 0.2, 'fd', 0.03), rect(w * k - 0.18, -y - 0.06, 0.36, 0.2, 'fd', 0.03)]).join('')
      );
    case 'ext-barbecue':
      return base(0.02) + rect(-0.34, y + 0.06, 0.68, d - 0.12, 'fd', 0.04) + line(x + 0.26, y, x + 0.26, -y) + line(-x - 0.26, y, -x - 0.26, -y);
    case 'ext-douche-solaire':
      return base(0.03) + circle(0, -0.05, 0.08, 'fu') + line(0, -0.05, 0, 0.12);
    case 'ext-arbre': {
      const r = Math.min(w, d) / 2;
      return (
        circle(0, 0, r * 0.96, 'fu') +
        circle(-r * 0.24, -r * 0.18, r * 0.45) +
        circle(r * 0.28, -r * 0.12, r * 0.4) +
        circle(0, r * 0.28, r * 0.44) +
        circle(0, 0, r * 0.14, 'fu')
      );
    }
    case 'ext-sapin': {
      const r = Math.min(w, d) / 2;
      const star = Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        const rr = i % 2 === 0 ? r : r * 0.62;
        return `${n(Math.cos(a) * rr)},${n(Math.sin(a) * rr)}`;
      }).join(' ');
      return `<polygon class="fu" points="${star}"/>` + circle(0, 0, r * 0.42) + circle(0, 0, r * 0.12, 'fu');
    }
    case 'ext-olivier': {
      const r = Math.min(w, d) / 2;
      return circle(0, 0, r * 0.88, 'fu') + circle(0, 0, r * 0.56) + line(-r * 0.55, 0, r * 0.55, 0) + line(0, -r * 0.55, 0, r * 0.55);
    }
    case 'ext-buisson': {
      const r = Math.min(w, d) / 2;
      return circle(-r * 0.25, 0, r * 0.58, 'fu') + circle(r * 0.28, -r * 0.15, r * 0.52, 'fu') + circle(r * 0.1, r * 0.25, r * 0.48, 'fu');
    }
    case 'ext-potager':
      return (
        base(0.02) +
        rect(x + 0.08, y + 0.08, w - 0.16, d - 0.16, 'fd') +
        [-0.22, 0, 0.22].map((dy) => line(x + 0.14, dy, -x - 0.14, dy)).join('')
      );
    case 'ext-voiture':
    case 'ext-suv': {
      const ws = kind === 'ext-suv' ? 0.22 : 0.18;
      return (
        base(0.24) +
        rect(x + w * 0.24, y + 0.14, w * 0.52, d - 0.28, 'fd', 0.1) +
        line(x + w * 0.36, y + 0.15, x + w * 0.36, -y - 0.15) +
        line(x + w * (1 - ws - 0.1), y + 0.15, x + w * (1 - ws - 0.1), -y - 0.15) +
        rect(x + w * 0.28, y - 0.08, 0.16, 0.1, 'fu', 0.03) +
        rect(x + w * 0.28, -y - 0.02, 0.16, 0.1, 'fu', 0.03)
      );
    }
    case 'ext-velo':
      return (
        rect(x + 0.06, -0.04, 0.52, 0.08, 'fu', 0.03) +
        rect(-x - 0.58, -0.04, 0.52, 0.08, 'fu', 0.03) +
        line(x + 0.32, 0, -x - 0.32, 0) +
        line(-x - 0.42, y + 0.04, -x - 0.42, -y - 0.04)
      );
    case 'ext-etabli':
      return base(0.02) + rect(x + 0.08, y + 0.06, w - 0.16, d - 0.12) + line(x, y + 0.08, -x, y + 0.08);
    case 'ext-boite-lettres':
      return base(0.02) + line(x + 0.05, 0, -x - 0.05, 0);
    case 'ext-recup-eau':
      return base(0.06) + circle(0, 0, Math.min(w, d) * 0.22);
    case 'ext-cache-poubelle':
      return base(0.02) + line(0, y, 0, -y) + circle(-w / 4, 0, 0.16) + circle(w / 4, 0, 0.16);
    case 'ext-borne-lum':
      return base(0.03) + circle(0, 0, Math.min(w, d) * 0.28);
    case 'ext-balancoire':
      return (
        line(x + 0.08, y, x + 0.08, -y) +
        line(-x - 0.08, y, -x - 0.08, -y) +
        line(x + 0.04, 0, -x - 0.04, 0) +
        rect(-0.75, -0.14, 0.45, 0.28, 'fu', 0.04) +
        rect(0.3, -0.14, 0.45, 0.28, 'fu', 0.04)
      );
    case 'ext-trampoline': {
      const r = Math.min(w, d) / 2;
      return circle(0, 0, r, 'fu') + circle(0, 0, r * 0.78) + line(-r * 0.3, 0, r * 0.3, 0) + line(0, -r * 0.3, 0, r * 0.3);
    }
    default:
      return null;
  }
}
