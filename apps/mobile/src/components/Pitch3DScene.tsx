import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber/native';
import type * as THREE from 'three';
import { COLORS } from '../theme/colors';

export type ManagerAnimationState = 'idle' | 'celebration' | 'protest';

export interface ClubKitPalette {
  primaryColor: string;
  secondaryColor: string;
}

export interface Pitch3DSceneProps {
  homeKit: ClubKitPalette;
  awayKit: ClubKitPalette;
  homeManagerState: ManagerAnimationState;
  awayManagerState: ManagerAnimationState;
  cameraMode: 'full3d' | 'cutscene';
  onFpsUpdate: (fps: number) => void;
}

interface PlayerSeed {
  id: string;
  team: 'home' | 'away';
  baseX: number;
  baseZ: number;
  phase: number;
}

// 11 home + 11 away = 22 players in 4-3-3 formations
const FORMATION_HOME: ReadonlyArray<readonly [number, number]> = [
  [-24, 0], // GK
  [-17, -11], [-18, -4], [-18, 4], [-17, 11], // DEF
  [-9, -8], [-10, 0], [-9, 8], // MID
  [-2, -10], [-1, 0], [-2, 10], // FWD
];

const FORMATION_AWAY: ReadonlyArray<readonly [number, number]> = [
  [24, 0], // GK
  [17, -11], [18, -4], [18, 4], [17, 11], // DEF
  [9, -8], [10, 0], [9, 8], // MID
  [2, -10], [1, 0], [2, 10], // FWD
];

function FpsReporter({ onFpsUpdate }: { onFpsUpdate: (fps: number) => void }): null {
  const frameCount = useRef(0);
  const elapsed = useRef(0);

  useFrame((_state, delta) => {
    frameCount.current += 1;
    elapsed.current += delta;
    if (elapsed.current >= 0.5) {
      const fps = Math.round(frameCount.current / elapsed.current);
      onFpsUpdate(fps);
      frameCount.current = 0;
      elapsed.current = 0;
    }
  });

  return null;
}

function LowPolyPlayer({
  seed,
  kit,
}: {
  seed: PlayerSeed;
  kit: ClubKitPalette;
}): React.JSX.Element {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!groupRef.current) return;
    const stride = Math.sin(t * 2.2 + seed.phase);
    groupRef.current.position.x = seed.baseX + stride * 0.85;
    groupRef.current.position.z = seed.baseZ + Math.cos(t * 1.6 + seed.phase) * 0.55;
    groupRef.current.position.y = Math.abs(Math.sin(t * 4.4 + seed.phase)) * 0.08;
  });

  return (
    <group ref={groupRef} position={[seed.baseX, 0, seed.baseZ]}>
      {/* Shorts */}
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[0.42, 0.35, 0.32]} />
        <meshStandardMaterial color={kit.secondaryColor} roughness={0.75} />
      </mesh>
      {/* Jersey torso */}
      <mesh position={[0, 0.95, 0]}>
        <boxGeometry args={[0.5, 0.65, 0.34]} />
        <meshStandardMaterial color={kit.primaryColor} roughness={0.65} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 1.48, 0]}>
        <dodecahedronGeometry args={[0.22, 0]} />
        <meshStandardMaterial color="#E6BE9A" roughness={0.8} />
      </mesh>
    </group>
  );
}

function LowPolyReferee(): React.JSX.Element {
  const refGroup = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!refGroup.current) return;
    refGroup.current.position.x = Math.sin(t * 0.7) * 6;
    refGroup.current.position.z = Math.cos(t * 0.5) * 4 - 2;
  });

  return (
    <group ref={refGroup} position={[0, 0, -2]}>
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[0.4, 0.35, 0.3]} />
        <meshStandardMaterial color="#14181F" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.95, 0]}>
        <boxGeometry args={[0.48, 0.65, 0.32]} />
        <meshStandardMaterial color="#E5D138" roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.48, 0]}>
        <dodecahedronGeometry args={[0.21, 0]} />
        <meshStandardMaterial color="#E0B692" roughness={0.8} />
      </mesh>
    </group>
  );
}

function TouchlineManager({
  position,
  coatColor,
  tieColor,
  animState,
}: {
  position: readonly [number, number, number];
  coatColor: string;
  tieColor: string;
  animState: ManagerAnimationState;
}): React.JSX.Element {
  const managerRef = useRef<THREE.Group>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!managerRef.current || !leftArmRef.current || !rightArmRef.current) return;

    if (animState === 'celebration') {
      managerRef.current.position.y = Math.abs(Math.sin(t * 8)) * 0.45;
      managerRef.current.rotation.y = Math.sin(t * 4) * 0.25;
      leftArmRef.current.rotation.z = 2.6 + Math.sin(t * 10) * 0.2;
      rightArmRef.current.rotation.z = -2.6 - Math.sin(t * 10) * 0.2;
    } else if (animState === 'protest') {
      managerRef.current.position.y = 0;
      managerRef.current.rotation.y = Math.sin(t * 9) * 0.35;
      leftArmRef.current.rotation.z = 1.4 + Math.sin(t * 14) * 0.6;
      rightArmRef.current.rotation.z = -1.4 + Math.cos(t * 14) * 0.6;
    } else {
      managerRef.current.position.y = Math.sin(t * 2) * 0.03;
      managerRef.current.rotation.y = Math.sin(t * 0.8) * 0.1;
      leftArmRef.current.rotation.z = 0.15;
      rightArmRef.current.rotation.z = -0.15;
    }
  });

  return (
    <group ref={managerRef} position={[position[0], position[1], position[2]]}>
      {/* Trousers */}
      <mesh position={[0, 0.45, 0]}>
        <boxGeometry args={[0.42, 0.45, 0.32]} />
        <meshStandardMaterial color="#181F2C" roughness={0.85} />
      </mesh>
      {/* Suit jacket */}
      <mesh position={[0, 1.0, 0]}>
        <boxGeometry args={[0.56, 0.72, 0.36]} />
        <meshStandardMaterial color={coatColor} roughness={0.7} />
      </mesh>
      {/* Club-colored tie/scarf */}
      <mesh position={[0, 1.02, 0.19]}>
        <boxGeometry args={[0.12, 0.52, 0.04]} />
        <meshStandardMaterial color={tieColor} roughness={0.6} />
      </mesh>
      {/* Left arm */}
      <mesh ref={leftArmRef} position={[-0.38, 1.05, 0]}>
        <boxGeometry args={[0.16, 0.56, 0.16]} />
        <meshStandardMaterial color={coatColor} roughness={0.7} />
      </mesh>
      {/* Right arm */}
      <mesh ref={rightArmRef} position={[0.38, 1.05, 0]}>
        <boxGeometry args={[0.16, 0.56, 0.16]} />
        <meshStandardMaterial color={coatColor} roughness={0.7} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 1.58, 0]}>
        <dodecahedronGeometry args={[0.23, 0]} />
        <meshStandardMaterial color="#E6BE9A" roughness={0.8} />
      </mesh>
    </group>
  );
}

function MatchBall(): React.JSX.Element {
  const ballRef = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!ballRef.current) return;
    ballRef.current.position.x = Math.sin(t * 1.3) * 9;
    ballRef.current.position.z = Math.cos(t * 0.95) * 6;
    ballRef.current.position.y = 0.25 + Math.abs(Math.sin(t * 3.5)) * 0.45;
    ballRef.current.rotation.x += 0.08;
    ballRef.current.rotation.z += 0.06;
  });

  return (
    <mesh ref={ballRef} position={[0, 0.25, 0]}>
      <icosahedronGeometry args={[0.26, 1]} />
      <meshStandardMaterial color="#F8FAFC" roughness={0.4} />
    </mesh>
  );
}

function LowPolyStadiumPitch(): React.JSX.Element {
  return (
    <group>
      {/* Base turf */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[56, 36]} />
        <meshStandardMaterial color={COLORS.pitchGrassDark} roughness={0.95} />
      </mesh>

      {/* Stylized alternating grass stripes */}
      {[-20, -10, 0, 10, 20].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.01, 0]}>
          <planeGeometry args={[5, 34]} />
          <meshStandardMaterial color={COLORS.pitchGrassLight} roughness={0.95} />
        </mesh>
      ))}

      {/* Halfway line */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={[0.18, 34]} />
        <meshStandardMaterial color={COLORS.pitchLine} />
      </mesh>

      {/* Touchlines */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -17]}>
        <planeGeometry args={[52, 0.18]} />
        <meshStandardMaterial color={COLORS.pitchLine} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 17]}>
        <planeGeometry args={[52, 0.18]} />
        <meshStandardMaterial color={COLORS.pitchLine} />
      </mesh>

      {/* Low-poly goals */}
      {[-26, 26].map((x) => (
        <group key={x} position={[x, 0, 0]}>
          <mesh position={[0, 1.2, -3.5]}>
            <boxGeometry args={[0.16, 2.4, 0.16]} />
            <meshStandardMaterial color="#FFFFFF" />
          </mesh>
          <mesh position={[0, 1.2, 3.5]}>
            <boxGeometry args={[0.16, 2.4, 0.16]} />
            <meshStandardMaterial color="#FFFFFF" />
          </mesh>
          <mesh position={[0, 2.4, 0]}>
            <boxGeometry args={[0.16, 0.16, 7.16]} />
            <meshStandardMaterial color="#FFFFFF" />
          </mesh>
        </group>
      ))}

      {/* Low-poly stadium stands backdrop */}
      <mesh position={[0, 3.2, -23]}>
        <boxGeometry args={[62, 6.4, 4]} />
        <meshStandardMaterial color="#1A2434" roughness={0.9} />
      </mesh>
    </group>
  );
}

export function Pitch3DScene({
  homeKit,
  awayKit,
  homeManagerState,
  awayManagerState,
  cameraMode,
  onFpsUpdate,
}: Pitch3DSceneProps): React.JSX.Element {
  const players = useMemo<PlayerSeed[]>(() => {
    const home = FORMATION_HOME.map(([x, z], idx) => ({
      id: `home-${idx + 1}`,
      team: 'home' as const,
      baseX: x,
      baseZ: z,
      phase: idx * 0.65,
    }));
    const away = FORMATION_AWAY.map(([x, z], idx) => ({
      id: `away-${idx + 1}`,
      team: 'away' as const,
      baseX: x,
      baseZ: z,
      phase: idx * 0.72 + 1.4,
    }));
    return [...home, ...away];
  }, []);

  const cameraPosition: [number, number, number] =
    cameraMode === 'cutscene' ? [-6, 4.2, 23.5] : [0, 26, 32];

  return (
    <Canvas camera={{ position: cameraPosition, fov: 46 }}>
      <color attach="background" args={[COLORS.background]} />
      <ambientLight intensity={0.75} />
      <directionalLight position={[18, 30, 14]} intensity={1.1} />

      <FpsReporter onFpsUpdate={onFpsUpdate} />
      <LowPolyStadiumPitch />
      <MatchBall />

      {players.map((seed) => (
        <LowPolyPlayer
          key={seed.id}
          seed={seed}
          kit={seed.team === 'home' ? homeKit : awayKit}
        />
      ))}

      <LowPolyReferee />

      {/* Home & Away Touchline Managers */}
      <TouchlineManager
        position={[-7, 0, 18.4]}
        coatColor="#1E293B"
        tieColor={homeKit.primaryColor}
        animState={homeManagerState}
      />
      <TouchlineManager
        position={[7, 0, 18.4]}
        coatColor="#273244"
        tieColor={awayKit.primaryColor}
        animState={awayManagerState}
      />
    </Canvas>
  );
}
