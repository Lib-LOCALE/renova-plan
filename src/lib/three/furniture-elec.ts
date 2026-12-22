import type { DrawCtx } from './furniture';

const paint = (c: string) => `paint:${c}`;

/** Plaques murales, interrupteurs, prises, éclairage et bouches VMC en 3D. */
export function buildElecItem(ctx: DrawCtx): boolean {
  const { it, w, d, h, hw, hd, color, rb, cyl, frontDisc } = ctx;
  const kind = it.kind;
  if (!kind.startsWith('elec-')) return false;

  const back = -hd - 0.016; // léger retour pour plaquer la plaque contre le mur sans jeu
  const frame = paint('#e4e7ea');
  const dark = paint('#1e2228');
  const metal = paint('#8e959b');
  const cover = paint('#cfd5dc');
  const warm = paint('#fff4d8');

  if (
    kind === 'elec-prise' ||
    kind === 'elec-prise-double' ||
    kind === 'elec-prise-triple' ||
    kind === 'elec-prise-quadruple' ||
    kind === 'elec-prise-plan' ||
    kind === 'elec-prise-usb' ||
    kind === 'elec-prise-ip44' ||
    kind === 'elec-prise-32a'
  ) {
    rb(-hw, hw, back, hd - 0.008, 0, h, frame, 0.006);
    rb(-hw + 0.006, hw - 0.006, hd - 0.01, hd, 0.006, h - 0.006, color, 0.005);
    const count = kind === 'elec-prise-quadruple' ? 4 : kind === 'elec-prise-triple' ? 3 : kind === 'elec-prise-double' || kind === 'elec-prise-plan' ? 2 : 1;
    const slots =
      count === 1 ? [0] : count === 2 ? [-w * 0.24, w * 0.24] : count === 3 ? [-w * 0.31, 0, w * 0.31] : [-w * 0.36, -w * 0.12, w * 0.12, w * 0.36];
    if (kind === 'elec-prise-ip44') {
      rb(-hw + 0.01, hw - 0.01, hd - 0.004, hd + 0.012, 0.01, h - 0.01, cover, 0.008);
      rb(-hw + 0.018, hw - 0.018, hd + 0.01, hd + 0.016, h * 0.18, h * 0.26, paint('#4c7ba3'), 0.002);
      return true;
    }
    if (kind === 'elec-prise-32a') {
      rb(-0.032, 0.032, hd - 0.002, hd + 0.008, h * 0.18, h * 0.82, paint('#dfe3e6'), 0.004);
      rb(-0.018, 0.018, hd + 0.006, hd + 0.01, h * 0.32, h * 0.68, dark, 0.002);
      return true;
    }
    for (const sx of slots) {
      frontDisc(sx, h * 0.5, hd + 0.002, 0.021, paint('#cfd3d7'));
      frontDisc(sx, h * 0.5, hd + 0.004, 0.017, paint('#e8ebee'));
      frontDisc(sx - 0.007, h * 0.5, hd + 0.006, 0.0032, dark, 10);
      frontDisc(sx + 0.007, h * 0.5, hd + 0.006, 0.0032, dark, 10);
      frontDisc(sx, h * 0.5 + 0.009, hd + 0.006, 0.0028, metal, 10);
    }
    if (kind === 'elec-prise-usb') {
      rb(-0.014, -0.003, hd + 0.002, hd + 0.006, h * 0.12, h * 0.24, dark, 0.001);
      rb(0.003, 0.014, hd + 0.002, hd + 0.006, h * 0.12, h * 0.24, dark, 0.001);
    }
    return true;
  }

  if (kind === 'elec-prise-plan-angle') {
    rb(-hw, hw, -hd, hd, 0, h, color, 0.01);
    for (const sy of [0.06, 0.12, 0.18]) frontDisc(0, sy, hd + 0.002, 0.018, dark, 12);
    return true;
  }

  if (kind === 'elec-prise-escamotable') {
    cyl(0, 0, hw, 0, h, color);
    cyl(0, 0, hw * 0.72, h, h + 0.005, metal);
    return true;
  }

  if (kind === 'elec-sortie-cable') {
    rb(-hw, hw, back, hd - 0.006, 0, h, frame, 0.006);
    rb(-hw + 0.006, hw - 0.006, hd - 0.008, hd, 0.006, h - 0.006, color, 0.005);
    frontDisc(0, h * 0.45, hd + 0.004, 0.012, dark, 12);
    rb(-0.006, 0.006, hd + 0.002, hd + 0.014, h * 0.18, h * 0.42, dark, 0.003);
    return true;
  }

  if (kind === 'elec-inter' || kind === 'elec-inter-double' || kind === 'elec-va-et-vient' || kind === 'elec-inter-temoin' || kind === 'elec-inter-detecteur' || kind === 'elec-variateur' || kind === 'elec-volet') {
    rb(-hw, hw, back, hd - 0.008, 0, h, frame, 0.006);
    rb(-hw + 0.006, hw - 0.006, hd - 0.01, hd, 0.006, h - 0.006, color, 0.005);
    if (kind === 'elec-inter-double') {
      rb(-0.025, -0.002, hd - 0.002, hd + 0.008, 0.02, h - 0.02, paint('#ffffff'), 0.002);
      rb(0.002, 0.025, hd - 0.002, hd + 0.008, 0.02, h - 0.02, paint('#ffffff'), 0.002);
    } else if (kind === 'elec-inter-temoin') {
      rb(-0.023, 0.023, hd - 0.002, hd + 0.008, 0.02, h - 0.02, paint('#ffffff'), 0.003);
      frontDisc(0, h * 0.5, hd + 0.009, 0.007, paint('#3b82f6'), 10);
    } else if (kind === 'elec-inter-detecteur') {
      frontDisc(0, h * 0.5, hd + 0.008, 0.024, paint('#dfe4e8'), 14);
      frontDisc(0, h * 0.5, hd + 0.012, 0.016, paint('#eef2f5'), 12);
    } else if (kind === 'elec-variateur') {
      frontDisc(0, h * 0.5, hd + 0.006, 0.022, paint('#d8dce0'));
      frontDisc(0, h * 0.5, hd + 0.012, 0.015, paint('#f2f3f4'));
    } else if (kind === 'elec-volet') {
      rb(-0.026, -0.01, hd - 0.001, hd + 0.007, 0.02, h - 0.02, paint('#ffffff'), 0.002);
      rb(-0.007, 0.007, hd - 0.001, hd + 0.007, 0.02, h - 0.02, paint('#eceef0'), 0.002);
      rb(0.01, 0.026, hd - 0.001, hd + 0.007, 0.02, h - 0.02, paint('#ffffff'), 0.002);
    } else {
      rb(-0.023, 0.023, hd - 0.002, hd + 0.008, 0.02, h - 0.02, paint('#ffffff'), 0.003);
      if (kind === 'elec-va-et-vient') rb(-0.008, 0.008, hd + 0.007, hd + 0.01, h * 0.5 - 0.002, h * 0.5 + 0.002, metal, 0.001);
    }
    return true;
  }

  if (kind === 'elec-rj45') {
    rb(-hw, hw, back, hd - 0.006, 0, h, frame, 0.006);
    rb(-hw + 0.006, hw - 0.006, hd - 0.008, hd, 0.006, h - 0.006, color, 0.005);
    rb(-0.012, 0.012, hd - 0.001, hd + 0.004, h * 0.35, h * 0.65, dark, 0.001);
    rb(-0.005, 0.005, hd + 0.001, hd + 0.005, h * 0.28, h * 0.37, dark, 0.001);
    return true;
  }

  if (kind === 'elec-tv') {
    rb(-hw, hw, back, hd - 0.006, 0, h, frame, 0.006);
    rb(-hw + 0.006, hw - 0.006, hd - 0.008, hd, 0.006, h - 0.006, color, 0.005);
    frontDisc(0, h * 0.5, hd + 0.006, 0.011, metal, 14);
    frontDisc(0, h * 0.5, hd + 0.009, 0.005, dark, 12);
    return true;
  }

  if (kind === 'elec-thermostat') {
    rb(-hw, hw, back, hd, 0, h, color, 0.008);
    rb(-hw + 0.014, hw - 0.014, hd - 0.002, hd + 0.003, h * 0.28, h * 0.84, paint('#202b36'), 0.003);
    rb(-hw + 0.022, hw - 0.022, hd + 0.002, hd + 0.004, h * 0.45, h * 0.72, paint('#6ec0d8'), 0.002);
    return true;
  }

  if (kind === 'elec-borne-irve') {
    rb(-hw, hw, back, hd, 0, h, color, 0.02);
    rb(-hw + 0.03, hw - 0.03, hd - 0.002, hd + 0.008, h * 0.72, h * 0.80, paint('#3b82f6'), 0.004);
    frontDisc(0, h * 0.36, hd + 0.008, 0.038, dark, 16);
    return true;
  }

  if (kind === 'elec-suspension') {
    cyl(0, 0, 0.01, h * 0.45, h + 0.14, paint('#24272c'));
    cyl(0, 0, hw, 0, h * 0.55, color);
    cyl(0, 0, hw * 0.78, -0.004, 0.01, warm);
    return true;
  }

  if (kind === 'elec-rail-spots') {
    rb(-hw, hw, -0.025, 0.025, h - 0.035, h, color, 0.005);
    for (const sx of [-0.34, 0, 0.34]) {
      cyl(sx, 0, 0.038, 0.02, h - 0.035, color);
      cyl(sx, 0, 0.028, 0.012, 0.025, warm);
    }
    return true;
  }

  if (kind === 'elec-applique') {
    rb(-hw * 0.48, hw * 0.48, back, -hd + 0.03, h * 0.18, h * 0.82, paint('#3b4046'), 0.008);
    rb(-hw, hw, -hd + 0.03, hd, 0, h, warm, 0.02);
    return true;
  }

  if (kind === 'elec-plafonnier') {
    cyl(0, 0, hw, 0, h, color);
    cyl(0, 0, hw * 0.84, -0.004, 0.01, warm);
    return true;
  }

  if (kind === 'elec-spot') {
    cyl(0, 0, hw, 0, h, paint('#d8dce0'));
    cyl(0, 0, hw * 0.62, -0.003, 0.006, warm);
    return true;
  }

  if (kind === 'elec-vmc') {
    cyl(0, 0, hw, 0.008, h, color);
    cyl(0, 0, hw * 0.65, 0, 0.012, paint('#d5d9dc'));
    cyl(0, 0, hw * 0.42, -0.006, 0.008, color);
    return true;
  }

  return false;
}
