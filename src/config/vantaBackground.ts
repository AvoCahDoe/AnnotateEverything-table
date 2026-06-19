/**
 * Vanta background — edit this file only.
 *
 * <script src="three.r134.min.js"></script>
 * <script src="vanta.globe.min.js"></script>
 * <script>
 * VANTA.GLOBE({
 *   el: "#your-element-selector",
 *   mouseControls: true,
 *   touchControls: true,
 *   gyroControls: false,
 *   minHeight: 200.00,
 *   minWidth: 200.00,
 *   scale: 1.00,
 *   scaleMobile: 1.00,
 *   color: 0x937e84,
 *   size: 1.70,
 *   backgroundColor: 0xffffff
 * })
 * </script>
 */
export const VANTA_BACKGROUND = {
  elementId: "vanta-bg",
  effect: "GLOBE",
  scripts: [
    "https://cdnjs.cloudflare.com/ajax/libs/three.js/r134/three.min.js",
    "https://cdn.jsdelivr.net/npm/vanta@latest/dist/vanta.globe.min.js",
  ],
  options: {
    mouseControls: true,
    touchControls: true,
    gyroControls: false,
    minHeight: 200.0,
    minWidth: 200.0,
    scale: 1.0,
    scaleMobile: 1.0,
    color: 0x0d9488,
    size: 1.7,
    backgroundColor: 0xffffff,
  },
  dark: {
    color: 0x14b8a6,
    backgroundColor: 0x12141c,
  },
} as const;
