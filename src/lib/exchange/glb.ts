import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import type { Phase, Project } from '../model/types';
import { HouseScene } from '../three/scene';

/** Maison entière, toits et meubles compris, en mètres : un seul fichier GLB, textures incluses. */
export async function projectGlb(p: Project, phase: Phase): Promise<Uint8Array> {
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-400px;top:0;width:64px;height:64px;pointer-events:none';
  document.body.append(host);
  let scene: HouseScene | null = null;
  try {
    scene = new HouseScene(host);
    const house = await scene.house(p, phase);
    house.name = p.name;
    const out = await new GLTFExporter().parseAsync(house, { binary: true, onlyVisible: true });
    return new Uint8Array(out as ArrayBuffer);
  } finally {
    scene?.dispose();
    host.remove();
  }
}
