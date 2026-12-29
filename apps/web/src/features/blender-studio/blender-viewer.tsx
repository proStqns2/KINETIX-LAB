import { ContactShadows, Grid, OrbitControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { BufferAttribute, BufferGeometry, Euler, Object3D, Quaternion, Vector3 } from 'three';
import { TransformControls } from 'three/examples/jsm/controls/TransformControls.js';
import { Component, useCallback, useEffect, useMemo, useRef, type ReactNode } from 'react';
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
      userData={{ partId: part.id }}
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

/**
 * Gizmo de transformation (déplacé/tourné/échelle). On utilise la classe
 * `TransformControls` **de three** (même version que le moteur), et non celle de
 * `@react-three/drei` : le contrôle de drei crashait le rendu R3F (écran noir)
 * sur cette combinaison de versions. Le contrôle est connecté au canvas R3F,
 * attaché à l'objet sélectionné, et synchronise la matrice vers le store.
 */
function GizmoBridge({
  target,
  onTransform,
  mode,
  snap,
}: {
  target: React.RefObject<Object3D | null>;
  onTransform: BlenderViewerProps['onTransform'];
  mode: TransformMode;
  snap: number;
}) {
  const camera = useThree((state) => state.camera);
  const gl = useThree((state) => state.gl);
  const invalidate = useThree((state) => state.invalidate);
  const get = useThree((state) => state.get);

  const controls = useMemo(() => new TransformControls(camera, gl.domElement), [camera, gl]);

  const onTransformRef = useRef(onTransform);
  onTransformRef.current = onTransform;

  // Attache / détache de l'objet sélectionné.
  useEffect(() => {
    const object = target.current;
    if (object) controls.attach(object);
    else controls.detach();
    return () => controls.detach();
  }, [target, controls]);

  // Connecte les événements au canvas R3F et nettoie à la suppression.
  useEffect(() => {
    controls.connect(gl.domElement);
    return () => controls.dispose();
  }, [controls, gl]);

  // Pendant le drag du gizmo, OrbitControls (contrôle par défaut) est désactivé.
  useEffect(() => {
    const onDraggingChange = (event: { value: boolean }) => {
      const def = get().controls;
      if (def && def !== controls) def.enabled = !event.value;
    };
    controls.addEventListener('dragging-changed', onDraggingChange);
    return () => controls.removeEventListener('dragging-changed', onDraggingChange);
  }, [controls, get]);

  // Synchronise position / rotation / échelle vers le store à chaque changement.
  useEffect(() => {
    const onChange = () => {
      invalidate();
      const object = controls.object as Object3D & { userData?: { partId?: string } } | null;
      if (!object) return;
      const position = new Vector3();
      const quaternion = new Quaternion();
      const scale = new Vector3();
      object.matrix.decompose(position, quaternion, scale);
      const euler = new Euler().setFromQuaternion(quaternion, 'XYZ');
      const id = object.userData?.partId;
      if (!id) return;
      onTransformRef.current(id, {
        position: [position.x, position.y, position.z],
        rotation: [euler.x, euler.y, euler.z],
        scale: [scale.x, scale.y, scale.z],
      });
    };
    controls.addEventListener('change', onChange);
    return () => controls.removeEventListener('change', onChange);
  }, [controls, invalidate]);

  useEffect(() => {
    controls.setMode(mode);
  }, [controls, mode]);

  useEffect(() => {
    controls.setTranslationSnap(snap);
    controls.setRotationSnap((snap * Math.PI) / 180);
    controls.setScaleSnap(snap);
  }, [controls, snap]);

  return <primitive object={controls} />;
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
  onTransform,
  mode,
  wireframe,
  autoRotate,
  reducedMotion,
  resetKey,
  showGrid,
  snap,
}: BlenderViewerProps) {
  const selected = model.parts.find((part) => part.id === selectedId) ?? null;
  const target = useRef<Object3D | null>(null);

  // Garde le rattachement du gizmo stable entre les changements de sélection.
  const attachRef = useCallback((mesh: Object3D | null) => {
    target.current = mesh;
  }, []);

  return (
    <ViewerBoundary key={resetKey}>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [6.5, 4.2, 7.5], fov: 45, near: 0.1, far: 100 }}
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
                    attachRef={attachRef}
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

        {selected && <GizmoBridge target={target} onTransform={onTransform} mode={mode} snap={snap} />}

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
    </ViewerBoundary>
  );
}
