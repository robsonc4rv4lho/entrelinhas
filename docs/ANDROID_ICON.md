# Android launcher icon

The launcher icon source is `public/assets/entrelinhas-neon-emblem.webp`, supplied by the project owner.

The Android workflow removes Capacitor's default PNG launcher resources before copying the selected WebP into each density folder. This avoids duplicate Android resource names (`ic_launcher` and `ic_launcher_round`).

The workflow also removes the generated adaptive-icon XML so Android uses the selected image consistently.
