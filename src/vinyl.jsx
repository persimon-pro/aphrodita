import React, { Component, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Canvas, useFrame } from '@react-three/fiber';
import { MathUtils } from 'three';

const host = document.getElementById('vinyl-scene');
const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');

// The artwork and CSS vinyl stay visible if WebGL is unsupported or lost.
class SceneBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() { host.classList.remove('is-ready'); }
  render() { return this.state.failed ? null : this.props.children; }
}

function Vinyl({ active }) {
  const group = useRef();
  const disc = useRef();
  useFrame(({ pointer, clock }, delta) => {
    if (!group.current || !active) return;
    const dt = Math.min(delta, .05);
    group.current.rotation.x = MathUtils.damp(group.current.rotation.x, -.12 + pointer.y * .14, 3, dt);
    group.current.rotation.y = MathUtils.damp(group.current.rotation.y, -.24 + pointer.x * .22, 3, dt);
    group.current.position.y = Math.sin(clock.elapsedTime * .55) * .035;
    disc.current.rotation.z -= dt * .14;
  });
  return <group ref={group} rotation={[-.12, -.24, 0]}>
    <group ref={disc}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.65, 1.65, .055, 96]} />
        <meshPhysicalMaterial color="#141314" metalness={.65} roughness={.3} clearcoat={1} />
      </mesh>
      {Array.from({ length: 28 }, (_, i) => <mesh key={i} position={[0, 0, .03]}>
        <torusGeometry args={[.64 + i * .034, .0028, 3, 96]} />
        <meshStandardMaterial color={i % 3 ? '#363234' : '#5c4c49'} metalness={.85} roughness={.35} />
      </mesh>)}
      <mesh position={[0, 0, .035]}><ringGeometry args={[.045, .58, 64]} /><meshStandardMaterial color="#a53846" roughness={.75} /></mesh>
      <mesh position={[0, 0, .04]}><ringGeometry args={[.13, .14, 64]} /><meshBasicMaterial color="#e1ba97" /></mesh>
      <mesh position={[.21, .25, .041]}><planeGeometry args={[.19, .025]} /><meshBasicMaterial color="#e1ba97" /></mesh>
      <mesh position={[0, 0, .045]}><circleGeometry args={[.043, 32]} /><meshBasicMaterial color="#110e0f" /></mesh>
    </group>
  </group>;
}

function Scene() {
  const [active, setActive] = useState(false);
  useEffect(() => {
    let visible = false;
    const sync = () => setActive(visible && !document.hidden && !motionQuery.matches && !document.documentElement.classList.contains('motion-paused'));
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }, { threshold: .05 });
    observer.observe(host);
    document.addEventListener('visibilitychange', sync);
    document.addEventListener('site-motion-change', sync);
    motionQuery.addEventListener('change', sync);
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', sync); document.removeEventListener('site-motion-change', sync); motionQuery.removeEventListener('change', sync); };
  }, []);
  return <Canvas dpr={[1, 1.5]} camera={{ position: [0, 0, 5], fov: 45 }} frameloop={active ? 'always' : 'demand'} gl={{ alpha: true, antialias: true, powerPreference: 'low-power' }}
    onCreated={({ gl }) => {
      host.classList.add('is-ready');
      gl.domElement.addEventListener('webglcontextlost', () => host.classList.remove('is-ready'));
      gl.domElement.addEventListener('webglcontextrestored', () => host.classList.add('is-ready'));
    }}>
    <ambientLight intensity={1.5} />
    <directionalLight position={[-3, 4, 5]} intensity={5} color="#ffe1bd" />
    <pointLight position={[3, -2, 3]} intensity={30} color="#be334f" />
    <Vinyl active={active} />
  </Canvas>;
}

export function mountVinyl() {
  if (!host || motionQuery.matches || navigator.connection?.saveData) return;
  const test = document.createElement('canvas');
  const gl = test.getContext('webgl2');
  if (!gl) return;
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  createRoot(host).render(<SceneBoundary><Scene /></SceneBoundary>);
}
