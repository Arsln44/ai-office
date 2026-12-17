import { useLayoutEffect, useRef } from "react";
import {
  Color,
  CylinderGeometry,
  InstancedMesh,
  Object3D,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
const shapes = {
  plank: new RoundedBoxGeometry(1, 1, 1, 1, 0.013),
  box: new RoundedBoxGeometry(1, 1, 1, 1, 0.11),
  orb: new SphereGeometry(0.5, 14, 10),
  tube: new CylinderGeometry(0.5, 0.5, 1, 20),
  pine: new CylinderGeometry(0.09, 0.5, 1, 14),
  ring: new TorusGeometry(0.42, 0.065, 6, 20),
  light: new SphereGeometry(0.5, 8, 6),
};
type Kind = keyof typeof shapes;
type Item = [
  number,
  number,
  number,
  number,
  number,
  number,
  string,
  number,
  number,
  number,
];
export class Parts {
  batches = new Map<Kind, Item[]>();
  add(
    k: Kind,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    rz = 0,
    rx = 0,
    ry = 0,
  ) {
    const row = this.batches.get(k) || [];
    row.push([x, y, z, w, h, d, c, rz, rx, ry]);
    this.batches.set(k, row);
  }
  box = (...p: [number, number, number, number, number, number, string]) =>
    this.shape(...p);
  orb = (...p: [number, number, number, number, number, number, string]) =>
    this.shape(...p, "orb");
  tube = (...p: [number, number, number, number, number, number, string]) =>
    this.shape(...p, "tube");
  shape(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    c: string,
    kind: Kind = "box",
  ) {
    this.add(kind, x, y, z, w, h, d, c);
  }
}
function Batch({ kind, items }: { kind: Kind; items: Item[] }) {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const obj = new Object3D(),
      mesh = ref.current!;
    items.forEach(([x, y, z, w, h, d, c, rz, rx, ry], i) => {
      obj.position.set(x, y, z);
      obj.scale.set(w, h, d);
      obj.rotation.set(rx, ry, rz);
      obj.updateMatrix();
      mesh.setMatrixAt(i, obj.matrix);
      mesh.setColorAt(i, new Color(c));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.instanceColor!.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, [items]);
  return (
    <instancedMesh
      castShadow={kind !== "light" && kind !== "plank"}
      receiveShadow
      ref={ref}
      args={[shapes[kind], undefined, items.length]}
    >
      {kind === "light" ? <meshBasicMaterial /> : <meshLambertMaterial />}
    </instancedMesh>
  );
}
export function Model({ parts }: { parts: Parts }) {
  return (
    <>
      {Array.from(parts.batches, ([kind, items]) => (
        <Batch key={kind} kind={kind} items={items} />
      ))}
    </>
  );
}
