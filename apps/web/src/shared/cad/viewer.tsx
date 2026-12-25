import { ContactShadows, Grid, OrbitControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { useEffect, useRef, useState } from 'react';
import type { CadModel, CadPart } from './model';

interface ViewerProps {
  model: CadModel;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  wireframe: boolean;
  exploded?: boolean;
  autoRotate: boolean;
  reducedMotion: boolean;
  resetKey: number;
}

function PartMesh({
  part,
  selected,
  wireframe,
  exploded,
  index,
  onSelect,
}: {
  part: CadPart;
  selected: boolean;
  wireframe: boolean;
  exploded: boolean;
  index: number;
  onSelect: (id: string) => void;
}) {
  const offset: [number, number, number] = exploded ? [part.explode || index * 0.75, 0, 0] : [0, 0, 0];
  const dimensions = part.dimensions;
  return (
    // Les pièces restent sélectionnables au clavier depuis la bibliothèque de la CAO.
    // biome-ignore lint/a11y/noStaticElementInteractions: interaction dans le canvas Three.js
    <mesh
      position={[part.position[0] + offset[0], part.position[1] + offset[1], part.position[2] + offset[2]]}
      rotation={part.rotation}
      scale={part.scale}
      castShadow
      receiveShadow
      onClick={(event) => {
        event.stopPropagation();
        onSelect(part.id);
      }}
    >
      {part.kind === 'box' && (
        <boxGeometry args={[dimensions?.width ?? 1, dimensions?.height ?? 1, dimensions?.depth ?? 1]} />
      )}
      {part.kind === 'cylinder' && (
        <cylinderGeometry
          args={[dimensions?.radius ?? 0.5, dimensions?.radius ?? 0.5, dimensions?.height ?? 1, 32]}
        />
      )}
      {part.kind === 'sphere' && <sphereGeometry args={[dimensions?.radius ?? 0.5, 32, 16]} />}
      <meshStandardMaterial
        color={part.color}
        roughness={0.32}
        metalness={0.28}
        wireframe={wireframe}
        emissive={selected ? '#0ea5e9' : '#000000'}
        emissiveIntensity={selected ? 0.35 : 0}
      />
    </mesh>
  );
}

function CameraRig() {
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    camera.position.set(7, 5, 8);
    camera.lookAt(0, 0.3, 0);
  }, [camera]);
  return null;
}

/** Scène 3D locale : aucune géométrie n’est produite par un modèle de langage. */
export function CadViewer({
  model,
  selectedId,
  onSelect,
  wireframe,
  exploded = false,
  autoRotate,
  reducedMotion,
  resetKey,
}: ViewerProps) {
  const section = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    const element = section.current;
    if (!element || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry?.isIntersecting ?? true), {
      rootMargin: '100px',
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <section
      ref={section}
      className="h-full min-h-80 w-full overflow-hidden rounded-lg border border-line-strong bg-[#0b1220]"
      aria-label={`Vue 3D de ${model.name}, ${model.parts.length} pièces`}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [7, 5, 8], fov: 45, near: 0.1, far: 100 }}
        frameloop={!visible ? 'never' : reducedMotion ? 'demand' : 'always'}
        onPointerMissed={() => onSelect(null)}
      >
        <color attach="background" args={['#0b1220']} />
        <fog attach="fog" args={['#0b1220', 12, 30]} />
        <ambientLight intensity={0.65} />
        <directionalLight
          castShadow
          position={[5, 8, 5]}
          intensity={2.2}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <directionalLight position={[-5, 3, -4]} intensity={0.7} color="#7dd3fc" />
        <CameraRig key={`camera-${resetKey}`} />
        {model.parts.flatMap((part, index) =>
          part.visible === false || part.suppressed === true
            ? []
            : [
                <PartMesh
                  key={part.id}
                  part={part}
                  selected={part.id === selectedId}
                  wireframe={wireframe}
                  exploded={exploded}
                  index={index}
                  onSelect={onSelect}
                />,
              ],
        )}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.58, 0]} receiveShadow>
          <planeGeometry args={[30, 30]} />
          <meshStandardMaterial color="#111c2e" roughness={0.9} />
        </mesh>
        <Grid
          position={[0, -1.55, 0]}
          args={[20, 20]}
          cellColor="#334155"
          sectionColor="#475569"
          fadeDistance={25}
          fadeStrength={1}
          infiniteGrid
        />
        <ContactShadows position={[0, -1.54, 0]} opacity={0.45} scale={12} blur={2.4} far={4} />
        <OrbitControls
          key={`controls-${resetKey}`}
          makeDefault
          enableDamping={!reducedMotion}
          autoRotate={autoRotate && !reducedMotion}
          autoRotateSpeed={0.8}
          minDistance={4}
          maxDistance={24}
          maxPolarAngle={Math.PI / 2.05}
        />
      </Canvas>
    </section>
  );
}
