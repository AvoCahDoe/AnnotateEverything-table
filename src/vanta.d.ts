interface VantaEffect {
  destroy: () => void;
}

interface VantaGlobeOptions {
  el: string;
  mouseControls?: boolean;
  touchControls?: boolean;
  gyroControls?: boolean;
  minHeight?: number;
  minWidth?: number;
  scale?: number;
  scaleMobile?: number;
  color?: number;
  size?: number;
  backgroundColor?: number;
}

interface Window {
  VANTA?: {
    GLOBE: (options: VantaGlobeOptions) => VantaEffect;
  };
}
