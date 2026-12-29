import { ContactShadows, Grid, OrbitControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { BufferAttribute, BufferGeometry } from 'three';
import { Component, useEffect, useMemo, type ReactNode } from 'react';
import type { CadModel, CadPart } from '@/shared/cad/model';

export type TransformMode = 'translate' | 'rotate' | 'scale';

interface BlenderViewerProps {
  model: CadModel;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  wireframe: boolean;
  autoRotate: boolean;
  reducedMotion: boolean;
  resetKey: number;
  showGrid: boolean;
}

const FLOOR_Y = -2.55;

/** Géométrie d'un solide CSG : le maillage vient du noyau, pas d'une primitive Three.js. */
function solidGeometry(part: CadPart): BufferGeometry | null {
  if (!part.mesh) return null;
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(Float32Array.from(part.mesh.positions), 3));
  geometry.setIndex(new BufferAttribute(Uint32Array.from(part.mesh.indices), 1));
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function PartMesh({
  part,
  selected,
  wireframe,
  onSelect,
}: {
  part: CadPart;
  selected: boolean;
  wireframe: boolean;
  onSelect: (id: string) => void;
}) {
  const solid = useMemo(() => solidGeometry(part), [part]);
  useEffect(() => () => solid?.dispose(), [solid]);
  const dimensions = part.dimensions;
  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: interaction dans le canvas Three.js
    <mesh
      position={part.position}
      rotation={part.rotation}
      scale={part.scale}
      castShadow
      receiveShadow
      onClick={(event) => {
        event.stopPropagation();
        onSelect(part.id);
      }}
    >
      {!solid && part.kind === 'box' && (
        <boxGeometry args={[dimensions?.width ?? 1, dimensions?.height ?? 1, dimensions?.depth ?? 1]} />
      )}
      {!solid && part.kind === 'cylinder' && (
        <cylinderGeometry
          args={[dimensions?.radius ?? 0.5, dimensions?.radius ?? 0.5, dimensions?.height ?? 1, 32]}
        />
      )}
      {!solid && part.kind === 'sphere' && <sphereGeometry args={[dimensions?.radius ?? 0.5, 32, 16]} />}
      <meshStandardMaterial
        color={part.color}
        roughness={part.roughness ?? 0.32}
        metalness={part.metalness ?? 0.28}
        wireframe={wireframe}
        emissive={selected ? '#22d3ee' : '#000000'}
        emissiveIntensity={selected ? 0.5 : 0}
      />
    </mesh>
  );
}

/** Recentre la caméra sur le modèle à chaque changement de scène. */
function CameraRig({ model }: { model: CadModel }) {
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    camera.position.set(6.5, 4.6, 8);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, model]);
  return null;
}

/** Boundary : un crash WebGL affiche un message visible au lieu d'un écran noir. */
class ViewerBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state: { error: Error | null } = { error: null };
  static getDerivedStateFromError(error: Error): { error: Error | null } {
    return { error };
  }
  componentDidCatch(error: Error): void {
    console.error('La vue Blender 3D a échoué.', error);
  }
  render(): ReactNode {
    if (this.state.error) {
      return (
        <div className="flex h-full min-h-80 flex-col items-center justify-center gap-3 p-6 text-center">
          <p role="alert" className="border border-danger bg-danger/10 p-3 text-sm text-danger">
            La vue 3D a échoué : {this.state.error.message}
          </p>
          <button
            type="button"
            onClick={() => location.reload()}
            className="rounded border border-line-strong bg-sunken px-3 py-1.5 text-sm text-ink hover:bg-elevated"
          >
            Recharger la page
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

export function BlenderViewer({
  model,
  selectedId,
  onSelect,
  wireframe,
  autoRotate,
  reducedMotion,
  resetKey,
  showGrid,
}: BlenderViewerProps) {
  return (
    <ViewerBoundary key={resetKey}>
      <section
        className="engineering-viewport relative h-full min-h-[32rem] w-full overflow-hidden rounded-lg border border-line-strong bg-[#0b1220]"
        aria-label={`Vue 3D de ${model.name}, ${model.parts.length} pièces`}
      >
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [6.5, 4.6, 8], fov: 45, near: 0.1, far: 100 }}
          frameloop={reducedMotion ? 'demand' : 'always'}
          onPointerMissed={() => onSelect(null)}
        >
          <color attach="background" args={['#0b1220']} />
          <fog attach="fog" args={['#0b1220', 14, 34]} />
          <ambientLight intensity={0.7} />
          <directionalLight
            castShadow
            position={[5, 8, 5]}
            intensity={2.2}
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
          />
          <directionalLight position={[-5, 3, -4]} intensity={0.7} color="#7dd3fc" />
          <pointLight position={[-4, 4, 2]} intensity={0.5} color="#a5b4fc" />

          <CameraRig model={model} />

          <group>
            {model.parts.flatMap((part) =>
              part.visible === false || part.suppressed === true
                ? []
                : [
                    <PartMesh
                      key={part.id}
                      part={part}
                      selected={part.id === selectedId}
                      wireframe={wireframe}
                      onSelect={onSelect}
                    />,
                  ],
            )}
          </group>

          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y, 0]} receiveShadow>
            <planeGeometry args={[34, 34]} />
            <meshStandardMaterial color="#111c2e" roughness={0.92} />
          </mesh>
          {showGrid && (
            <Grid
              position={[0, FLOOR_Y + 0.03, 0]}
              args={[22, 22]}
              cellColor="#334155"
              sectionColor="#475569"
              fadeDistance={28}
              fadeStrength={1}
              infiniteGrid
            />
          )}
          <ContactShadows position={[0, FLOOR_Y + 0.04, 0]} opacity={0.45} scale={14} blur={2.4} far={5} />

          <OrbitControls
            makeDefault
            enableDamping={!reducedMotion}
            autoRotate={autoRotate && !reducedMotion}
            autoRotateSpeed={0.8}
            target={[0, 0, 0]}
            minDistance={3}
            maxDistance={26}
            maxPolarAngle={Math.PI / 2.05}
          />
        </Canvas>
      </section>
    </ViewerBoundary>
  );
}
