import { useEffect, useMemo, useRef } from 'react'
import { useGLTF } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { useStore, STOPS } from './store'

export function DroneModel({ sceneRef }) {
  const { scene, materials } = useGLTF('/dronew.glb')
  const activeSection = useStore(state => state.activeSection)
  const isScrolling = useStore(state => state.isScrolling)
  const groupRef = useRef()

  const focusTarget = (!isScrolling && ['sensors', 'brain', 'payload'].includes(activeSection)) ? activeSection : null

  // Stable map of original mesh positions (before any floating offsets)
  const originalPositions = useMemo(() => new Map(), [])

  // Auto-calculated scale so the drone fills the viewport nicely regardless of GLB unit size
  const autoScale = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene)
    const size = box.getSize(new THREE.Vector3())
    const maxDim = Math.max(size.x, size.y, size.z)
    // Target: fit the drone into a ~2.5 unit diameter sphere so it's always visible
    return maxDim > 0 ? 2.5 / maxDim : 1
  }, [scene])

  // Auto-center the model (GLBs are often offset from origin)
  const autoCenter = useMemo(() => {
    const box = new THREE.Box3().setFromObject(scene)
    const center = box.getCenter(new THREE.Vector3())
    return center.negate() // negate so we translate the group by this amount to center the mesh
  }, [scene])

  useEffect(() => {
    // Enhance materials once on load
    Object.values(materials).forEach((mat) => {
      if (mat.isMeshStandardMaterial || mat.isMeshPhysicalMaterial) {
        const lum = mat.color.r * 0.299 + mat.color.g * 0.587 + mat.color.b * 0.114
        if (lum < 0.05) mat.color.set('#555555')
        mat.metalness = Math.max(mat.metalness || 0, 0.45)
        mat.roughness = Math.min(mat.roughness || 1, 0.55)
        mat.envMapIntensity = 1.8
        mat.needsUpdate = true
      }
    })

    // Record the true original local position of every animating mesh
    Object.values(STOPS).forEach(stop => {
      stop.meshes.forEach(meshName => {
        const mesh = scene.getObjectByName(meshName)
        if (mesh && !originalPositions.has(meshName)) {
          originalPositions.set(meshName, mesh.position.clone())
        }
      })
    })
  }, [materials, scene, originalPositions])

  useFrame((_state, delta) => {
    Object.entries(STOPS).forEach(([stopKey, stopData]) => {
      const isTarget = stopKey === focusTarget
      const targetEmissive = isTarget ? 0.8 : 0.0

      stopData.meshes.forEach(meshName => {
        const mesh = scene.getObjectByName(meshName)
        if (!mesh) return

        // 1. Float/detach the mesh outward from its rest position
        const origPos = originalPositions.get(meshName)
        if (origPos) {
          // Scale offset by the autoScale so offsets work in model-space correctly
          const scaledOffset = isTarget
            ? stopData.offset.clone().divideScalar(autoScale * 100)
            : new THREE.Vector3(0, 0, 0)
          const idealPos = origPos.clone().add(scaledOffset)
          mesh.position.lerp(idealPos, 5 * delta)
        }

        // 2. Emissive glow on the mesh's material
        if (mesh.material) {
          const mat = mesh.material
          if (!mat._origEmissive) {
            mat._origEmissive = mat.emissive ? mat.emissive.clone() : new THREE.Color(0, 0, 0)
          }
          const targetColor = new THREE.Color(isTarget ? stopData.color : '#000000')
          mat.emissive.lerp(targetColor, 5 * delta)
          mat.emissiveIntensity = THREE.MathUtils.lerp(
            mat.emissiveIntensity || 0,
            targetEmissive,
            5 * delta
          )
        }
      })
    })
  })

  return (
    <group
      ref={(el) => {
        groupRef.current = el
        if (sceneRef) sceneRef.current = el
      }}
      scale={autoScale}
      position={[autoCenter.x * autoScale, autoCenter.y * autoScale, autoCenter.z * autoScale]}
    >
      <primitive object={scene} />
    </group>
  )
}

useGLTF.preload('/dronew.glb')
