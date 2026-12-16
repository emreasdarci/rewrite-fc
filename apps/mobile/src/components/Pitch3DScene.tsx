import React, { useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber/native';
import type * as THREE from 'three';
import { TOKENS } from '../theme/tokens';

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

const FORMATION_HOME: ReadonlyArray<readonly [number, number]> = [
  [-24, 0],
  [-17, -11], [-18, -4], [-18, 4], [-17, 11],
  [-9, -8], [-10, 0], [-9, 8],
  [-2, -10], [-1, 0], [-2, 10],
];

const FORMATION_AWAY: ReadonlyArray<readonly [number, number]> = [
  [24, 0],
  [17, -11], [18, -4], [18, 4], [17, 11],
  [9, -8], [10, 0], [9, 8],
  [2, -10], [1, 0], [2, 10],
];

function BroadcastCameraRig({
  cameraMode,
}: {
  cameraMode: 'full3d' | 'cutscene';
}): null {
  useFrame(({ camera, clock }) => {
    const t = clock.getElapsedTime();
    const ballX = Math.sin(t * 1.15) * 9;
    const ballZ = Math.cos(t * 0.85) * 6;

    if (cameraMode === 'cutscene') {
      // Close-up touchline / goal cinematic angle
      camera.position.set(-7 + Math.sin(t * 0.5) * 1.2, 3.6, 22.8);
      camera.lookAt(-7, 1.3, 18.2);
    } else {
      // Elevated TV Broadcast sideline camera smoothly panning with the ball
      const targetX = ballX * 0.55;
      camera.position.x += (targetX - camera.position.x) * 0.06;
      camera.position.y += (21 - camera.position.y) * 0.06;
      camera.position.z += (28 - camera.position.z) * 0.06;
      camera.lookAt(ballX * 0.65, 0.5, ballZ * 0.45);
    }
  });
  return null;
}

function FpsReporter({ onFpsUpdate }: { onFpsUpdate: (fps: number) => void }): null {
  const frameCount = useRef(0);
  const elapsed = useRef(0);

  useFrame((_state, delta) => {
    frameCount.current += 1;
    elapsed.current += delta;
    if (elapsed.current >= 0.5) {
      onFpsUpdate(Math.round(frameCount.current / elapsed.current));
      frameCount.current = 0;
      elapsed.current = 0;
    }
  });

  return null;
}

function StylizedPlayer({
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
    const stride = Math.sin(t * 2.1 + seed.phase);
    groupRef.current.position.x = seed.baseX + stride * 0.9;
    groupRef.current.position.z = seed.baseZ + Math.cos(t * 1.5 + seed.phase) * 0.6;
    groupRef.current.position.y = Math.abs(Math.sin(t * 4.2 + seed.phase)) * 0.07;
  });

  return (
    <group ref={groupRef} position={[seed.baseX, 0, seed.baseZ]}>
      {/* Ground contact shadow disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <circleGeometry args={[0.42, 12]} />
        <meshBasicMaterial color="#04110B" transparent opacity={0.45} />
      </mesh>
      {/* Legs / Socks */}
      <mesh position={[-0.12, 0.26, 0]}>
        <cylinderGeometry args={[0.08, 0.07, 0.52, 8]} />
        <meshStandardMaterial color={kit.secondaryColor} roughness={0.75} />
      </mesh>
      <mesh position={[0.12, 0.26, 0]}>
        <cylinderGeometry args={[0.08, 0.07, 0.52, 8]} />
        <meshStandardMaterial color={kit.secondaryColor} roughness={0.75} />
      </mesh>
      {/* Jersey torso */}
      <mesh position={[0, 0.88, 0]}>
        <cylinderGeometry args={[0.25, 0.22, 0.72, 10]} />
        <meshStandardMaterial color={kit.primaryColor} roughness={0.6} />
      </mesh>
      {/* Head */}
      <mesh position={[0, 1.44, 0]}>
        <sphereGeometry args={[0.21, 10, 10]} />
        <meshStandardMaterial color="#E6BE9A" roughness={0.78} />
      </mesh>
    </group>
  );
}

function LowPolyReferee(): React.JSX.Element {
  const refGroup = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    const t = clock.getElapsedTime();
    if (!refGroup.current) return;
    refGroup.current.position.x = Math.sin(t * 0.65) * 6;
    refGroup.current.position.z = Math.cos(t * 0.48) * 4 - 2;
  });

  return (
    <group ref={refGroup} position={[0, 0, -2]}>
      <mesh position={[0, 0.35, 0]}>
        <cylinderGeometry args={[0.18, 0.16, 0.5, 8]} />
        <meshStandardMaterial color="#14181F" roughness={0.8} />
      </mesh>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.24, 0.21, 0.68, 10]} />
        <meshStandardMaterial color="#E5D138" roughness={0.65} />
      </mesh>
      <mesh position={[0, 1.44, 0]}>
        <sphereGeometry args={[0.2, 10, 10]} />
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
      managerRef.current.position.y = Math.abs(Math.sin(t * 8)) * 0.42;
      leftArmRef.current.rotation.z = 2.6 + Math.sin(t * 10) * 0.2;
      rightArmRef.current.rotation.z = -2.6 - Math.sin(t * 10) * 0.2;
    } else if (animState === 'protest') {
      managerRef.current.position.y = 0;
      managerRef.current.rotation.y = Math.sin(t * 9) * 0.32;
      leftArmRef.current.rotation.z = 1.4 + Math.sin(t * 14) * 0.6;
      rightArmRef.current.rotation.z = -1.4 + Math.cos(t * 14) * 0.6;
    } else {
      managerRef.current.position.y = Math.sin(t * 2) * 0.03;
      leftArmRef.current.rotation.z = 0.14;
      rightArmRef.current.rotation.z = -0.14;
    }
  });

  return (
    <group ref={managerRef} position={[position[0], position[1], position[2]]}>
      <mesh position={[0, 0.4, 0]}>
        <cylinderGeometry args={[0.2, 0.18, 0.55, 8]} />
        <meshStandardMaterial color="#181F2C" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.98, 0]}>
        <cylinderGeometry args={[0.27, 0.24, 0.72, 10]} />
        <meshStandardMaterial color={coatColor} roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.0, 0.23]}>
        <boxGeometry args={[0.1, 0.5, 0.04]} />
        <meshStandardMaterial color={tieColor} roughness={0.5} />
      </mesh>
      <mesh ref={leftArmRef} position={[-0.34, 1.02, 0]}>
        <cylinderGeometry args={[0.07, 0.06, 0.54, 8]} />
        <meshStandardMaterial color={coatColor} roughness={0.7} />
      </mesh>
      <mesh ref={rightArmRef} position={[0.34, 1.02, 0]}>
        <cylinderGeometry args={[0.07, 0.06, 0.54, 8]} />
        <meshStandardMaterial color={coatColor} roughness={0.7} />
      </mesh>
      <mesh position={[0, 1.54, 0]}>
        <sphereGeometry args={[0.22, 10, 10]} />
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
    ballRef.current.position.x = Math.sin(t * 1.15) * 9;
    ballRef.current.position.z = Math.cos(t * 0.85) * 6;
    ballRef.current.position.y = 0.26 + Math.abs(Math.sin(t * 3.4)) * 0.42;
    ballRef.current.rotation.x += 0.08;
    ballRef.current.rotation.z += 0.06;
  });

  return (
    <mesh ref={ballRef} position={[0, 0.26, 0]}>
      <icosahedronGeometry args={[0.26, 1]} />
      <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
    </mesh>
  );
}

function StylizedStadium({ homePrimary }: { homePrimary: string }): React.JSX.Element {
  return (
    <group>
      {/* Base turf */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]}>
        <planeGeometry args={[58, 38]} />
        <meshStandardMaterial color={TOKENS.colors.pitchDark} roughness={0.95} />
      </mesh>

      {/* Striped grass bands */}
      {[-22, -14, -6, 2, 10, 18].map((x) => (
        <mesh key={x} rotation={[-Math.PI / 2, 0, 0]} position={[x, 0.01, 0]}>
          <planeGeometry args={[4, 34]} />
          <meshStandardMaterial color={TOKENS.colors.pitchLight} roughness={0.95} />
        </mesh>
      ))}

      {/* Crisp white lines */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <planeGeometry args={[0.2, 34]} />
        <meshStandardMaterial color="#F8FAFC" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -17]}>
        <planeGeometry args={[52, 0.2]} />
        <meshStandardMaterial color="#F8FAFC" />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 17]}>
        <planeGeometry args={[52, 0.2]} />
        <meshStandardMaterial color="#F8FAFC" />
      </mesh>

      {/* Goals with translucent nets */}
      {[-26, 26].map((x) => {
        const netOffset = x < 0 ? -1.1 : 1.1;
        return (
          <group key={x} position={[x, 0, 0]}>
            <mesh position={[0, 1.2, -3.5]}>
              <cylinderGeometry args={[0.08, 0.08, 2.4, 8]} />
              <meshStandardMaterial color="#FFFFFF" />
            </mesh>
            <mesh position={[0, 1.2, 3.5]}>
              <cylinderGeometry args={[0.08, 0.08, 2.4, 8]} />
              <meshStandardMaterial color="#FFFFFF" />
            </mesh>
            <mesh position={[0, 2.4, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.08, 0.08, 7.1, 8]} />
              <meshStandardMaterial color="#FFFFFF" />
            </mesh>
            {/* Goal net */}
            <mesh position={[netOffset, 1.2, 0]}>
              <boxGeometry args={[2.1, 2.35, 7.0]} />
              <meshStandardMaterial color="#E2E8F0" transparent opacity={0.22} wireframe />
            </mesh>
          </group>
        );
      })}

      {/* Modular low-poly stands tinted to home club colors */}
      <group position={[0, 0, -23]}>
        <mesh position={[0, 2.4, 0]}>
          <boxGeometry args={[62, 4.8, 5]} />
          <meshStandardMaterial color="#131C2E" roughness={0.9} />
        </mesh>
        <mesh position={[0, 5.1, 0.4]}>
          <boxGeometry args={[62, 0.7, 4.2]} />
          <meshStandardMaterial color={homePrimary} roughness={0.65} />
        </mesh>
      </group>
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

  return (
    <Canvas camera={{ position: [0, 21, 28], fov: 44 }}>
      <color attach="background" args={[TOKENS.colors.bg]} />
      <ambientLight intensity={0.7} />
      {/* Stadium floodlights */}
      <directionalLight position={[22, 34, 18]} intensity={1.15} color="#F8FAFC" />
      <directionalLight position={[-22, 30, -16]} intensity={0.65} color="#CBE8FF" />

      <BroadcastCameraRig cameraMode={cameraMode} />
      <FpsReporter onFpsUpdate={onFpsUpdate} />
      <StylizedStadium homePrimary={homeKit.primaryColor} />
      <MatchBall />

      {players.map((seed) => (
        <StylizedPlayer
          key={seed.id}
          seed={seed}
          kit={seed.team === 'home' ? homeKit : awayKit}
        />
      ))}

      <LowPolyReferee />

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
