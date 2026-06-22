import fs from 'fs';
import * as THREE from 'three';

// We can't easily use THREE.js to load GLB in node without polyfills.
// Let's just modify the DroneScene.jsx to log it and read the browser console.
