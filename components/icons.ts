import { createLucideIcon } from "lucide-react";

// Ícones que o Figma (componentes 39:10563) desenha com um traço anterior ao da
// versão instalada do Lucide. O desenho vem em grade de 16, por isso o scale.
const figma = (name: string, d: string) =>
  createLucideIcon(name, [
    ["path", { d, transform: "scale(1.5)", strokeWidth: "1.33333", key: name }],
  ]);

export const Palette = figma(
  "figma-palette",
  "M14.667 8a6.667 6.667 0 1 1-13.334 0 6.667 6.667 0 0 1 13.334 0ZM6 6.667a.667.667 0 1 1-1.333 0 .667.667 0 0 1 1.333 0Zm2.667-2a.667.667 0 1 1-1.334 0 .667.667 0 0 1 1.334 0Zm2.666 2a.667.667 0 1 1-1.333 0 .667.667 0 0 1 1.333 0Z",
);

export const QrCode = figma(
  "figma-qr-code",
  "M14 10.667h-2c-.354 0-.693.14-.943.39-.25.25-.39.59-.39.943v2M8 4.667v2M8 8h.007M10.667 8h.006M2.667 2h2c.368 0 .666.298.666.667v2a.667.667 0 0 1-.666.666h-2A.667.667 0 0 1 2 4.667v-2C2 2.298 2.298 2 2.667 2Zm8.666 0h2c.369 0 .667.298.667.667v2a.667.667 0 0 1-.667.666h-2a.667.667 0 0 1-.666-.666v-2c0-.369.298-.667.666-.667Zm-8.666 8.667h2c.368 0 .666.298.666.666v2a.667.667 0 0 1-.666.667h-2A.667.667 0 0 1 2 13.333v-2c0-.368.298-.666.667-.666Z",
);

export const Megaphone = figma(
  "figma-megaphone",
  "M7.733 11.2a2 2 0 0 1-3.866-1.067M2 7.333 14 4v8L2 9.333v-2Z",
);
