import { strToU8, zipSync } from 'fflate';

const CUBE = `o totem
v 0 0 0
v 40 0 0
v 40 0 40
v 0 0 40
v 0 160 0
v 40 160 0
v 40 160 40
v 0 160 40
f 1 2 3 4
f 5 8 7 6
f 1 5 6 2
f 2 6 7 3
f 3 7 8 4
f 4 8 5 1
`;

/** Studio de 5 × 4 m inventé : quatre murs, une pièce, une porte, un canapé et un objet au modèle inclus. */
export function tinySh3d(extra = ''): Uint8Array {
  const wall = (id: string, a: string, b: string, more = '') => {
    const [x, y] = a.split(' ');
    const [u, v] = b.split(' ');
    return `<wall id='${id}' xStart='${x}' yStart='${y}' xEnd='${u}' yEnd='${v}' height='250.0' thickness='20.0' ${more}/>`;
  };
  const xml = `<?xml version='1.0'?>
<home version='6000' name='Studio.sh3d' wallHeight='250.0'>
  <compass x='-100.0' y='50.0' diameter='100.0' northDirection='0.7853982' latitude='0.8526'/>
  <doorOrWindow catalogId='eTeks#door' name='Porte d&apos;entr&#233;e' x='250.0' y='0.0' width='90.0' depth='20.0' height='208.0'/>
  <pieceOfFurniture catalogId='eTeks#sofa' name='Canapé' x='150.0' y='330.0' angle='3.1415927' width='190.0' depth='90.0' height='80.0'/>
  <pieceOfFurniture name='Totem' x='400.0' y='300.0' width='40.0' depth='40.0' height='160.0' model='0' color='FFCC3300'/>
  ${wall('a', '0 0', '500 0')}${wall('b', '500 0', '500 400')}${wall('c', '500 400', '0 400', "leftSideColor='FF88AACC'")}${wall('d', '0 400', '0 0')}
  <room name='Séjour'><point x='10.0' y='10.0'/><point x='490.0' y='10.0'/><point x='490.0' y='390.0'/><point x='10.0' y='390.0'/></room>
  <label x='250.0' y='200.0'><text>Studio &amp; coin nuit</text></label>
  ${extra}
</home>`;
  return zipSync({ 'Home.xml': strToU8(xml), '0': strToU8(CUBE) });
}
