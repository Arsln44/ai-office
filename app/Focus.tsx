import { Html } from "@react-three/drei";
import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import { Color, Group, PointLight, ShaderMaterial } from "three";
import type { team } from "./store";

export function Focus({
  agent,
  selected,
}: {
  agent: (typeof team)[number];
  selected: boolean;
}) {
  const halo = useRef<Group>(null);
  const shader = useRef<ShaderMaterial>(null);
  const lamp = useRef<PointLight>(null);
  const age = useRef(0);
  const uniforms = useMemo(
    () => ({ tint: { value: new Color(agent.color) }, strength: { value: 0 } }),
    [agent.color],
  );
  useFrame(({ clock }, dt) => {
    age.current += Math.min(0.08, dt);
    const enter = 1 - Math.pow(1 - Math.min(1, age.current / 0.32), 3);
    const pulse = Math.sin(clock.elapsedTime * 2.45);
    halo.current!.scale.setScalar(
      (0.48 + 0.52 * enter) * (selected ? 1 + 0.028 * pulse : 0.89),
    );
    shader.current!.uniforms.strength.value =
      enter * (selected ? 0.92 + 0.08 * pulse : 0.48);
    lamp.current!.intensity = enter * (selected ? 5.8 : 1.65);
  });
  return (
    <>
      <group ref={halo} position-y={0.13}>
        <mesh rotation-x={-Math.PI / 2} raycast={() => {}}>
          <planeGeometry args={[3.5, 3.5]} />
          <shaderMaterial
            ref={shader}
            transparent
            depthWrite={false}
            uniforms={uniforms}
            vertexShader={`
varying vec2 vUv;
void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`}
            fragmentShader={`
varying vec2 vUv;
uniform vec3 tint;
uniform float strength;
void main(){
float d=abs(length(vUv-.5)-.345);
float line=1.-smoothstep(.008,.022,d);
float glow=exp(-d*24.);
vec3 light=tint*2.1+vec3(.06);
gl_FragColor=vec4(mix(light,vec3(1.),line*.47),strength*min(1.,line+.86*glow));
#include <colorspace_fragment>
}`}
          />
        </mesh>
      </group>
      <pointLight
        ref={lamp}
        position={[0, 3.85, 0.63]}
        distance={4.4}
        color="#fff3d9"
      />
      {selected && (
        <Html
          center
          position={[0, 3.85, 0]}
          zIndexRange={[4, 3]}
          style={{ pointerEvents: "none" }}
        >
          <div className="agent-label">
            <span style={{ background: agent.color }} />
            {agent.name}
            <em>{agent.role}</em>
          </div>
        </Html>
      )}
    </>
  );
}
