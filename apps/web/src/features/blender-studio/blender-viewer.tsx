import { ContactShadows, Grid, OrbitControls, TransformControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { BufferAttribute, BufferGeometry, Euler, Object3D, Quaternion, Vector3 } from 'three';
import { useCallback, useEffect, useMemo, useRef } from 'react';
import type { CadModel, CadPart } from '@/shared/cad/model';

export type TransformMode = 'translate' | 'rotate' | 'scale';

interface BlenderViewerProps {
  model: CadModel;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  onTransform: (
    id: string,
    patch: {
      position: [number, number, number];
      rotation: [number, number, number];
      scale: [number, number, number];
    },
  ) => void;
  mode: TransformMode;
  wireframe: boolean;
  autoRotate: boolean;
  reducedMotion: boolean;
  resetKey: number;
  showGrid: boolean;
  snap: number;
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
  attachRef,
}: {
  part: CadPart;
  selected: boolean;
  wireframe: boolean;
  onSelect: (id: string) => void;
  attachRef: (mesh: Object3D | null) => void;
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
      ref={selected ? attachRef : undefined}
      castShadow
      receiveShadow
      onClick={(event) => {
        event.stopPropagation();
        onSelect(part.id);
      }}
    >
      {solid ? (
        <primitive object={solid} attach="geometry" />
      ) : part.kind === 'box' ? (
        <boxGeometry args={[dimensions?.width ?? 1, dimensions?.height ?? 1, dimensions?.depth ?? 1]} />
      ) : part.kind === 'cylinder' ? (
        <cylinderGeometry
          args={[dimensions?.radius ?? 0.5, dimensions?.radius ?? 0.5, dimensions?.height ?? 1, 32]}
        />
      ) : (
        <sphereGeometry args={[dimensions?.radius ?? 0.5, 32, 16]} />
      )}
      <meshStandardMaterial
        color={part.color}
        roughness={part.roughness ?? 0.32}
        metalness={part.metalness ?? 0.28}
        wireframe={wireframe}
        emissive={selected ? '#0ea5e9' : '#000000'}
        emissiveIntensity={selected ? 0.4 : 0}
      />
    </mesh>
  );
}

/** Synchronise le gizmo TransformControls vers le store à chaque déplacement. */
function GizmoBridge({
  selectedId,
  meshRef,
  onTransform,
  mode,
  snap,
}: {
  selectedId: string | null;
  meshRef: React.RefObject<Object3D | null>;
  onTransform: BlenderViewerProps['onTransform'];
  mode: TransformMode;
  snap: number;
}) {
  const { invalidate } = useThree((state) => ({ invalidate: state.invalidate }));
  const handleChange = useCallback(() => {
    const object = meshRef.current;
    if (!object || !selectedId) return;
    const position = new Vector3();
    const quaternion = new Quaternion();
    const scale = new Vector3();
    object.matrix.decompose(position, quaternion, scale);
    const euler = new Euler().setFromQuaternion(quaternion, 'XYZ');
    invalidate();
    onTransform(selectedId, {
      position: [position.x, position.y, position.z],
      rotation: [euler.x, euler.y, euler.z],
      scale: [scale.x, scale.y, scale.z],
    });
  }, [meshRef, selectedId, onTransform, invalidate]);

  if (!selectedId) return null;
  return (
    <TransformControls
      key={selectedId}
      object={meshRef}
      mode={mode}
      translationSnap={snap}
      rotationSnap={snap}
      scaleSnap={snap}
      onChange={handleChange}
    />
  );
}

/** Scène 3D éditeur : gizmos de transformation, sélection, grille, éclairage PBR. */
export function BlenderViewer(props: BlenderViewerProps) {
  const { model, selectedId, onSelect, onTransform, mode, wireframe, autoRotate, reducedMotion, resetKey, showGrid, snap } =
    props;
  const meshRef = useRef<Object3D | null>(null);
  // Ref par callback : ne pas écraser avec null lors du changement de sélection.
  const attachRef = useCallback((object: Object3D | null) => {
    if (object) meshRef.current = object;
  }, []);

  return (
    <section
      className="blender-viewport relative h-full min-h-[30rem] w-full overflow-hidden rounded-lg border border-line-strong bg-[#0b1220]"
      aria-label={`Vue 3D éditeur, ${model.parts.length} objets`}
    >
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [7, 5, 8], fov: 45, near: 0.1, far: 200 }}
        frameloop={reducedMotion ? 'demand' : 'always'}
        onPointerMissed={() => onSelect(null)}
      >
        <color attach="background" args={['#0b1220']} />
        <fog attach="fog" args={['#0b1220', 18, 45]} />
        <ambientLight intensity={0.55} />
        <directionalLight
          castShadow
          position={[6, 9, 5]}
          intensity={2.1}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <directionalLight position={[-6, 4, -4]} intensity={0.6} color="#7dd3fc" />
        <pointLight position={[-4, 5, 3]} intensity={0.4} color="#a5b4fc" />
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
                  attachRef={attachRef}
                />,
              ],
        )}
        <GizmoBridge
          selectedId={selectedId}
          meshRef={meshRef}
          onTransform={onTransform}
          mode={mode}
          snap={snap}
        />
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y, 0]} receiveShadow>
          <planeGeometry args={[40, 40]} />
          <meshStandardMaterial color="#111c2e" roughness={0.9} />
        </mesh>
        {showGrid && (
          <Grid
            position={[0, FLOOR_Y + 0.03, 0]}
            args={[40, 40]}
            cellColor="#334155"
            sectionColor="#475569"
            fadeDistance={35}
            fadeStrength={1}
            infiniteGrid
          />
        )}
        <ContactShadows position={[0, FLOOR_Y + 0.04, 0]} opacity={0.4} scale={14} blur={2.4} far={5} />
        <OrbitControls
          key={`controls-${resetKey}`}
          makeDefault
          enableDamping={!reducedMotion}
          autoRotate={autoRotate && !reducedMotion}
          autoRotateSpeed={0.6}
          target={[0, 0, 0]}
          minDistance={3}
          maxDistance={40}
          maxPolarAngle={Math.PI / 2.05}
        />
      </Canvas>
      <p className="pointer-events-none absolute bottom-3 left-3 z-10 rounded bg-[#0b1220]/80 px-2 py-1 text-xs text-[#e9edf5] backdrop-blur">
        Gizmo : déplacez / faites tourner / redimensionnez l'objet sélectionné · molette = zoom
      </p>
    </section>
  );
}
