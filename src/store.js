import { create } from 'zustand'
import * as THREE from 'three'

// STOPS defines the three scroll-pause highlight states.
// `meshes` are the exact GLB node names to target.
// `offset` is in raw GLB model-space units (pre-scale) — DroneModel divides by autoScale automatically.
export const STOPS = {
  sensors: {
    meshes: ['lidarANDmount', 'camera'],
    color: '#00f0ff',
    // camera & lidar sit at the bottom-front, so float downward and forward
    offset: new THREE.Vector3(0, -120, 120),
  },
  brain: {
    meshes: ['jetson'],
    color: '#22d3ee',
    // Jetson sits in the middle bay — slide it backward and slightly up
    offset: new THREE.Vector3(-80, 40, -120),
  },
  payload: {
    meshes: ['droppingmechplate', 'droppingmechpart1'],
    color: '#f97316',
    // Drop mech is on the belly — push it down and sideways
    offset: new THREE.Vector3(80, -150, 0),
  }
}

export const useStore = create((set) => ({
  scrollProgress: 0,
  setScrollProgress: (progress) => set({ scrollProgress: progress }),
  activeSection: 'intro',
  setActiveSection: (section) => set({ activeSection: section }),
  isScrolling: false,
  setIsScrolling: (isScrolling) => set({ isScrolling }),
  isLanded: false,
  setIsLanded: (isLanded) => set({ isLanded })
}))
