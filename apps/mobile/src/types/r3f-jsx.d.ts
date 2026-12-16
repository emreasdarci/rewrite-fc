import 'react';

declare module 'react' {
  namespace JSX {
    interface IntrinsicElements {
      group: Record<string, unknown>;
      mesh: Record<string, unknown>;
      color: Record<string, unknown>;
      ambientLight: Record<string, unknown>;
      directionalLight: Record<string, unknown>;
      planeGeometry: Record<string, unknown>;
      boxGeometry: Record<string, unknown>;
      circleGeometry: Record<string, unknown>;
      cylinderGeometry: Record<string, unknown>;
      sphereGeometry: Record<string, unknown>;
      icosahedronGeometry: Record<string, unknown>;
      dodecahedronGeometry: Record<string, unknown>;
      meshStandardMaterial: Record<string, unknown>;
      meshBasicMaterial: Record<string, unknown>;
    }
  }
}
