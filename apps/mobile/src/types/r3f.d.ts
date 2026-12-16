declare module '@react-three/fiber' {
  export interface RootState {
    camera: import('three').Camera;
    clock: import('three').Clock;
  }

  export const Canvas: import('react').ComponentType<{
    camera?: { position?: [number, number, number]; fov?: number };
    children?: import('react').ReactNode;
  }>;

  export function useFrame(
    callback: (state: RootState, delta: number) => void,
  ): void;
}
