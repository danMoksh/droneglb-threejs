import { useRef, useMemo, useEffect } from 'react'
import { CameraControls } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { DroneModel } from './DroneModel'
import { useStore, STOPS } from './store'

// Scroll-driven drone orientation per section
// The drone stays centered; we rotate & tilt it to show each component
const SECTION_POSES = {
  intro:   { rotX: 0.25,  rotY: 0.4,  posX: 0,    posY: 0 },
  sensors: { rotX: -0.4,  rotY: -0.6, posX: 0,    posY: 0 }, // tilt to show camera/lidar underneath
  brain:   { rotX: 0.3,   rotY: 2.2,  posX: 0,    posY: 0 }, // look from the rear/side for Jetson
  payload: { rotX: -1.2,  rotY: 0.5,  posX: 0,    posY: 0 }, // tilt belly-up to show drop mech
  outro:   { rotX: 0.15,  rotY: Math.PI, posX: 0, posY: 0 },
}

export function Scene() {
  const cameraControlsRef = useRef()
  const droneGroupRef = useRef()
  const sceneRef = useRef()

  const activeSection = useStore(state => state.activeSection)
  const isScrolling = useStore(state => state.isScrolling)
  const scrollProgress = useStore(state => state.scrollProgress)

  const focusTarget = (!isScrolling && ['sensors', 'brain', 'payload'].includes(activeSection)) ? activeSection : null

  // Stable lerp targets
  const currentCamPos = useMemo(() => new THREE.Vector3(0, 0.5, 5), [])
  const currentCamTarget = useMemo(() => new THREE.Vector3(0, 0, 0), [])
  const currentRotX = useRef(0.25)
  const currentRotY = useRef(0.4)
  const currentPosX = useRef(0)
  const currentPosY = useRef(0)

  // When leaving focus mode, pull camera back to default
  useEffect(() => {
    if (!focusTarget && cameraControlsRef.current) {
      cameraControlsRef.current.getPosition(currentCamPos)
      cameraControlsRef.current.getTarget(currentCamTarget)
    }
  }, [focusTarget, currentCamPos, currentCamTarget])

  useFrame((_state, delta) => {
    const pose = SECTION_POSES[activeSection] || SECTION_POSES.intro

    // Smoothly rotate/tilt the drone group to the target pose for the active section
    if (droneGroupRef.current) {
      const lerpSpeed = 3 * delta
      currentRotX.current = THREE.MathUtils.lerp(currentRotX.current, pose.rotX, lerpSpeed)
      currentRotY.current = THREE.MathUtils.lerp(currentRotY.current, pose.rotY, lerpSpeed)
      currentPosX.current = THREE.MathUtils.lerp(currentPosX.current, pose.posX, lerpSpeed)
      currentPosY.current = THREE.MathUtils.lerp(currentPosY.current, pose.posY, lerpSpeed)

      droneGroupRef.current.rotation.x = currentRotX.current
      droneGroupRef.current.rotation.y = currentRotY.current
      droneGroupRef.current.position.x = currentPosX.current
      droneGroupRef.current.position.y = currentPosY.current

      // Subtle idle breathing (only when not focusing a component)
      if (!focusTarget) {
        const t = _state.clock.elapsedTime
        droneGroupRef.current.position.y += Math.sin(t * 0.8) * 0.04
      }
    }

    if (!cameraControlsRef.current) return

    if (focusTarget) {
      // ── FOCUS MODE: zoom into the specific target meshes ──────
      if (sceneRef.current && droneGroupRef.current) {
        const stopData = STOPS[focusTarget]
        const combinedBox = new THREE.Box3()
        let hasMeshes = false

        stopData.meshes.forEach(meshName => {
          const mesh = sceneRef.current.getObjectByName(meshName)
          if (mesh) {
            const meshBox = new THREE.Box3().setFromObject(mesh)
            if (!hasMeshes) {
              combinedBox.copy(meshBox)
              hasMeshes = true
            } else {
              combinedBox.union(meshBox)
            }
          }
        })

        if (hasMeshes) {
          const center = combinedBox.getCenter(new THREE.Vector3())
          const size = combinedBox.getSize(new THREE.Vector3())
          const maxDim = Math.max(size.x, size.y, size.z)

          // Camera positions directly facing the component from a sensible direction
          const dir = new THREE.Vector3(0.3, 0.4, 1).normalize()
          const distance = maxDim * 2.5 + 0.5
          const idealCamPos = center.clone().addScaledVector(dir, distance)

          currentCamPos.lerp(idealCamPos, 4 * delta)
          currentCamTarget.lerp(center, 4 * delta)

          cameraControlsRef.current.setLookAt(
            currentCamPos.x, currentCamPos.y, currentCamPos.z,
            currentCamTarget.x, currentCamTarget.y, currentCamTarget.z,
            false
          )
        }
      }
    } else {
      // ── FLIGHT PATH MODE: camera stays at a fixed comfortable distance ──
      // Gentle X shift based on scroll so camera drifts slightly
      const xDrift = Math.sin(scrollProgress * Math.PI * 2) * 0.3
      const idealCamPos = new THREE.Vector3(xDrift, 0.5, 5)
      const idealCamTarget = new THREE.Vector3(0, 0, 0)

      currentCamPos.lerp(idealCamPos, 2 * delta)
      currentCamTarget.lerp(idealCamTarget, 2 * delta)

      cameraControlsRef.current.setLookAt(
        currentCamPos.x, currentCamPos.y, currentCamPos.z,
        currentCamTarget.x, currentCamTarget.y, currentCamTarget.z,
        false
      )
    }
  })

  return (
    <>
      <CameraControls ref={cameraControlsRef} makeDefault enabled={false} />
      <group ref={droneGroupRef} position={[0, 0, 0]}>
        <DroneModel sceneRef={sceneRef} />
      </group>
    </>
  )
}
