import { ContactShadows, Grid, OrbitControls } from '@react-three/drei';
import { Canvas, useThree } from '@react-three/fiber';
import { useEffect, useMemo, useState } from 'react';
import { BufferAttribute, BufferGeometry } from 'three';
import type { CadModel, CadPart, Vec3 } from './model';
import { renderFrame } from './render-frame';

interface ViewerProps {
  model: CadModel;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  wireframe: boolean;
  exploded?: boolean;
  autoRotate: boolean;
  reducedMotion: boolean;
  resetKey: number;
  showGrid?: boolean;
}

type CameraView = 'perspective' | 'front' | 'top' | 'side';
type StudioPreset = 'studio' | 'atelier' | 'nuit';

const FLOOR_Y = -2.55;

const CAMERA_VIEWS: ReadonlyArray<{ id: CameraView; label: string; position: [number, number, number] }> = [
  { id: 'perspective', label: 'Perspective', position: [7, 5, 8] },
  { id: 'front', label: 'Face', position: [0, 0.3, 10] },
  { id: 'top', label: 'Dessus', position: [0, 10, 0.01] },
  { id: 'side', label: 'Côté', position: [10, 0.3, 0] },
];

const STUDIOS: Record<
  StudioPreset,
  {
    label: string;
    background: string;
    ambient: number;
    key: number;
    fill: number;
    rim: number;
    fillColor: string;
    floor: string;
    cell: string;
    section: string;
  }
> = {
  studio: {
    label: 'Studio',
    background: '#0b1220',
    ambient: 0.65,
    key: 2.2,
    fill: 0.7,
    rim: 0.45,
    fillColor: '#7dd3fc',
    floor: '#111c2e',
    cell: '#334155',
    section: '#475569',
  },
  atelier: {
    label: 'Atelier',
    background: '#17130f',
    ambient: 0.5,
    key: 2.8,
    fill: 0.45,
    rim: 0.65,
    fillColor: '#fdba74',
    floor: '#211a14',
    cell: '#49392a',
    section: '#6b4f35',
  },
  nuit: {
    label: 'Nuit',
    background: '#050816',
    ambient: 0.25,
    key: 1.4,
    fill: 1.1,
    rim: 0.8,
    fillColor: '#818cf8',
    floor: '#080d1f',
    cell: '#172554',
    section: '#1e3a8a',
  },
};

/** Géométrie d’un solide CSG : le maillage vient du noyau, pas d’une primitive Three.js. */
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
  const solid = useMemo(() => solidGeometry(part), [part]);
  useEffect(() => () => solid?.dispose(), [solid]);
  return (
    // Les pièces restent sélectionnables au clavier depuis la bibliothèque de la CAO.
    // biome-ignore lint/a11y/noStaticElementInteractions: interaction dans le canvas Three.js
    <mesh
      position={[part.position[0] + offset[0], part.position[1] + offset[1], part.position[2] + offset[2]]}
      rotation={part.rotation}
      scale={part.scale}
      {...(solid ? { geometry: solid } : {})}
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
        emissive={selected ? '#0ea5e9' : '#000000'}
        emissiveIntensity={selected ? 0.35 : 0}
      />
    </mesh>
  );
}

function CameraRig({ view }: { view: CameraView }) {
  const camera = useThree((state) => state.camera);
  useEffect(() => {
    const position = CAMERA_VIEWS.find((item) => item.id === view)?.position ?? CAMERA_VIEWS[0]?.position;
    if (!position) return;
    camera.position.set(...position);
    camera.lookAt(0, 0, 0);
  }, [camera, view]);
  return null;
}

function ToolbarButton({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={active}
      className={`rounded border border-white/20 px-2 py-1 text-xs text-[#e9edf5] transition-colors ${
        active ? 'bg-white/30' : 'bg-white/10 hover:bg-white/20'
      }`}
      onClick={onClick}
    >
      {label}
    </button>
  );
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
  showGrid = true,
}: ViewerProps) {
  const [view, setView] = useState<CameraView>('perspective');
  const [studio, setStudio] = useState<StudioPreset>('studio');
  const lighting = STUDIOS[studio];
  const frame = useMemo(() => renderFrame(model, exploded), [model, exploded]);
  const framePosition: Vec3 = [
    -frame.center[0] * frame.scale,
    -frame.center[1] * frame.scale,
    -frame.center[2] * frame.scale,
  ];
  const frameScale: Vec3 = [frame.scale, frame.scale, frame.scale];

  return (
    <section
      className="engineering-viewport relative h-full min-h-80 w-full overflow-hidden rounded-lg border border-line-strong bg-[#0b1220]"
      aria-label={`Vue 3D de ${model.name}, ${model.parts.length} pièces`}
    >
      <div className="absolute inset-x-3 top-3 z-10 flex flex-wrap items-center gap-2 rounded-md border border-white/10 bg-[#0b1220]/85 p-2 backdrop-blur">
        <fieldset className="flex flex-wrap gap-1 border-0 p-0" aria-label="Vues caméra">
          {CAMERA_VIEWS.map((item) => (
            <ToolbarButton
              key={item.id}
              label={item.label}
              active={view === item.id}
              onClick={() => setView(item.id)}
            />
          ))}
        </fieldset>
        <fieldset className="flex flex-wrap gap-1 border-0 p-0" aria-label="Ambiances d’éclairage">
          {(Object.keys(STUDIOS) as StudioPreset[]).map((id) => (
            <ToolbarButton
              key={id}
              label={STUDIOS[id].label}
              active={studio === id}
              onClick={() => setStudio(id)}
            />
          ))}
        </fieldset>
      </div>
      <p className="pointer-events-none absolute bottom-3 left-3 z-10 rounded bg-[#0b1220] px-2 py-1 text-xs text-[#e9edf5]">
        Vue temps réel · matériaux PBR
      </p>
      <Canvas
        shadows
        dpr={[1, 2]}
        camera={{ position: [7, 5, 8], fov: 45, near: 0.1, far: 100 }}
        frameloop={reducedMotion ? 'demand' : 'always'}
        onPointerMissed={() => onSelect(null)}
      >
        <color attach="background" args={[lighting.background]} />
        <fog attach="fog" args={[lighting.background, 12, 30]} />
        <ambientLight intensity={lighting.ambient} />
        <directionalLight
          castShadow
          position={[5, 8, 5]}
          intensity={lighting.key}
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <directionalLight position={[-5, 3, -4]} intensity={lighting.fill} color={lighting.fillColor} />
        <pointLight position={[-4, 4, 2]} intensity={lighting.rim} color="#a5b4fc" />
        <CameraRig key={`camera-${resetKey}-${view}`} view={view} />
        <group position={framePosition} scale={frameScale}>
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
        </group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, FLOOR_Y, 0]} receiveShadow>
          <planeGeometry args={[30, 30]} />
          <meshStandardMaterial color={lighting.floor} roughness={0.9} />
        </mesh>
        {showGrid && (
          <Grid
            position={[0, FLOOR_Y + 0.03, 0]}
            args={[20, 20]}
            cellColor={lighting.cell}
            sectionColor={lighting.section}
            fadeDistance={25}
            fadeStrength={1}
            infiniteGrid
          />
        )}
        <ContactShadows position={[0, FLOOR_Y + 0.04, 0]} opacity={0.45} scale={12} blur={2.4} far={4} />
        <OrbitControls
          key={`controls-${resetKey}-${view}`}
          makeDefault
          enableDamping={!reducedMotion}
          autoRotate={autoRotate && !reducedMotion}
          autoRotateSpeed={0.8}
          target={[0, 0, 0]}
          minDistance={4}
          maxDistance={24}
          maxPolarAngle={Math.PI / 2.05}
        />
      </Canvas>
    </section>
  );
}
