# Android launcher icon

The test identity is authored in `assets/entrelinhas-icon.svg` and reused as the web favicon.

The Android build converts the SVG into density-specific launcher resources. Android's system splash screen also uses the launcher icon, so this test covers both without adding a splash-screen dependency.

Preview builds from non-main branches are uploaded as Actions artifacts and never overwrite the official GitHub Release.
