# Android launcher icon

The approved user-provided blue/magenta artwork is stored in `assets/entrelinhas-icon.jpg` and mirrored at `public/assets/entrelinhas-icon.jpg` for the web favicon.

Android launcher resources are generated **after** `npx cap sync android`, because Capacitor sync can overwrite native launcher resources. The build then creates density-specific legacy and adaptive icons from the same artwork. The Android system splash screen uses the launcher icon.

Preview builds from non-main branches are uploaded as Actions artifacts and never overwrite the official GitHub Release.
