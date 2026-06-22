import { useRef, useEffect, useMemo } from 'react'
import { useGLTF, Environment } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger)

// ── Material Palette ─────────────────────────────────────────────────────────
// Defined in module scope — created once, shared across renders.
const M = {
  body: new THREE.MeshStandardMaterial({
    color: '#1c1c1e', metalness: 0.2, roughness: 0.9, name: 'body',
  }),
  landing: new THREE.MeshStandardMaterial({
    color: '#0e0e10', metalness: 0.1, roughness: 0.95, name: 'landing',
  }),
  motor: new THREE.MeshStandardMaterial({
    color: '#8a8a92', metalness: 0.95, roughness: 0.15, name: 'motor',
  }),
  battery: new THREE.MeshStandardMaterial({
    color: '#1a2030', metalness: 0.3, roughness: 0.7, name: 'battery',
  }),
  prop: new THREE.MeshStandardMaterial({
    color: '#0a0a0c', metalness: 0.0, roughness: 0.65,
    transparent: true, opacity: 0.88, side: THREE.DoubleSide, name: 'prop',
  }),
  cyan: new THREE.MeshStandardMaterial({
    color: '#00e5ff', emissive: '#00b8d4', emissiveIntensity: 1.8,
    metalness: 0.6, roughness: 0.2, name: 'cyan',
  }),
  orange: new THREE.MeshStandardMaterial({
    color: '#ff5500', emissive: '#cc2200', emissiveIntensity: 0.7,
    metalness: 0.5, roughness: 0.35, name: 'orange',
  }),
  payload: new THREE.MeshStandardMaterial({
    color: '#241608', metalness: 0.35, roughness: 0.75, name: 'payload',
  }),
  brain: new THREE.MeshStandardMaterial({
    color: '#0d1a2e', emissive: '#003399', emissiveIntensity: 0.8,
    metalness: 0.7, roughness: 0.3, name: 'brain',
  }),
  gps: new THREE.MeshStandardMaterial({
    color: '#1a0a2e', emissive: '#6600cc', emissiveIntensity: 0.7,
    metalness: 0.6, roughness: 0.4, name: 'gps',
  }),
}

// ── Mesh → Material mapping (exact GLB node names) ───────────────────────────
const MESH_MAT = {
  // Main frame / body
  bottom_plate: M.body,   topplate: M.body,
  standoff1: M.motor,     standoff2: M.motor,
  standoff3: M.motor,     standoff4: M.motor,
  // Landing gear — darkest matte to ground the drone visually
  landarmmount1: M.landing,      landingarmmount2: M.landing,
  landingarmmount3: M.landing,   landingarmmount4: M.landing,
  landarm: M.landing,            landingarm2: M.landing,
  landingarm3: M.landing,        landingarm4: M.landing,
  landingarmclamp1: M.landing,   landingarmclamp2: M.landing,
  landingarmclamp3: M.landing,   landingarmclamp4: M.landing,
  landingmount1: M.landing,      landingmount2: M.landing,
  // Batteries
  battrey1: M.battery,   battery2: M.battery,
  // Motors + mounts → brushed titanium
  motor1: M.motor,       motor2: M.motor,
  motor3: M.motor,       motor4: M.motor,
  motormount1: M.motor,  motormount2: M.motor,
  motormount3: M.motor,  motormount4: M.motor,
  propellermount01: M.motor, propellermount02: M.motor,
  propellermount03: M.motor, propellermount04: M.motor,
  jetsonstandscrew: M.motor, jetsonstandscrew2: M.motor,
  // Propellers → translucent dark smoke plastic
  propeller1: M.prop,         propeller2: M.prop,
  propeller3: M.prop,         propeller4: M.prop,
  propeller1half: M.prop,     propeller1half2: M.prop,
  propeller2half: M.prop,     propeller2half2: M.prop,
  propeller3half: M.prop,     propeller3half2: M.prop,
  propeller4half1: M.prop,    propeller4half2: M.prop,
  // Cyan emissive accents — camera, lidar
  camera: M.cyan,        cameramount: M.cyan,
  cableplug: M.cyan,     lidarANDmount: M.cyan,
  // GPS — purple emissive
  gps: M.gps,
  gpsmount: M.body,      gpsmountstand: M.body,
  // Payload / drop mechanism — orange accents on key parts
  droppingmechplate: M.payload,
  droppingmechpart1: M.payload,  droppingmechpart2: M.payload,
  droppingmechpart3: M.payload,  droppingmechpart5: M.payload,
  droppingmechpart5001: M.payload, droppingmechpart6: M.payload,
  droppingmechpart7: M.orange,   droppingmechpart8: M.orange,
  droppingmechpart8001: M.payload, droppingmechpart9: M.payload,
  droppingmechpart10: M.payload, droppingmechpart11: M.payload,
  droppingpully1: M.motor,       droppingpully2: M.motor,
  // Jetson Orin NX — deep blue with circuit glow
  jetson: M.brain,
}


// ── Main Component ────────────────────────────────────────────────────────────
export function DroneScene() {
  const { scene } = useGLTF('/dronew.glb')

  // droneGroupRef: GSAP animates this group's rotation + position (flight path)
  const droneGroupRef = useRef()
  // floatGroupRef: used for continuous hovering motion
  const floatGroupRef = useRef()
  // Tracks scroll progress without causing re-renders
  const scrollState = useRef({ progress: 0 })

  // Continuous subtle hovering
  useFrame((state) => {
    if (floatGroupRef.current) {
      // Gentle bobbing
      floatGroupRef.current.position.y = Math.sin(state.clock.elapsedTime * 1.5) * 0.08
      // Subtle sway
      floatGroupRef.current.rotation.z = Math.sin(state.clock.elapsedTime * 1.0) * 0.02
      floatGroupRef.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.8) * 0.02
    }
  })

  // ── Auto-fit: compute scale + center offset from the GLB's own bounding box ─
  // This guarantees the drone is always correctly sized and centered regardless
  // of what unit system the GLB was authored in.
  const { autoScale, autoCenter, droneCenter } = useMemo(() => {
    // CRITICAL: Restore original positions before computing bounding box!
    // Otherwise, hot reloads calculate the box on the EXPLODED drone, 
    // resulting in a microscopic autoScale that makes the drone invisible.
    scene.traverse(child => {
      if (child.isMesh) {
        if (child.userData.origPos) child.position.copy(child.userData.origPos)
        if (child.userData.origRot) child.rotation.copy(child.userData.origRot)
      }
    })

    const box = new THREE.Box3().setFromObject(scene)
    const size = box.getSize(new THREE.Vector3())
    const center = box.getCenter(new THREE.Vector3())
    // Target: drone fills a ~2.5-unit diameter sphere in world space
    const s = 2.5 / Math.max(size.x, size.y, size.z)
    // Negate center so the bounding box midpoint lands exactly at world origin
    return { autoScale: s, autoCenter: center.clone().multiplyScalar(-s), droneCenter: center }
  }, [scene])

  // ── One-time setup: materials, explosion, GSAP timeline ──────────────────
  useEffect(() => {
    if (!droneGroupRef.current) return

    // 1. Apply material overrides to every mesh
    scene.traverse(child => {
      if (!child.isMesh) return
      child.material = MESH_MAT[child.name] ?? M.body
      child.castShadow = true
      child.receiveShadow = false // drone floats in space, no floor to receive shadows
    })

    // 3. Setup exploded positions and rotations
    // We use a significant distance to ensure the exploded view is undeniable
    const EXPLOSION_DISTANCE = 2.0 / autoScale
    const meshes = []
    
    scene.traverse(child => {
      if (!child.isMesh) return
      
      // Cache original transforms once
      if (!child.userData.origPos) {
        child.userData.origPos = child.position.clone()
      }
      
      if (!child.userData.origRot) {
        child.userData.origRot = child.rotation.clone()
      }
      
      if (!child.userData.explodedPos) {
        // Calculate the true center of the part in the drone's coordinate space
        child.geometry.computeBoundingBox()
        const localCenter = new THREE.Vector3()
        child.geometry.boundingBox.getCenter(localCenter)
        
        // Apply the mesh's transform to get the center relative to the drone
        child.updateMatrix()
        const partCenter = localCenter.clone().applyMatrix4(child.matrix)
        
        // Find the vector from the overall drone center to this part's center
        let dir = partCenter.clone().sub(droneCenter).normalize()
        if (isNaN(dir.x) || dir.lengthSq() < 0.001) dir.set(0, 1, 0)
        
        // Bias the explosion to separate parts more cleanly
        dir.y *= 1.5; // push top parts higher, bottom parts lower
        dir.normalize();
        
        // Add random noise for organic feel
        dir.x += (Math.random() - 0.5) * 0.3
        dir.y += (Math.random() - 0.5) * 0.3
        dir.z += (Math.random() - 0.5) * 0.3
        dir.normalize()
        
        child.userData.explodedPos = child.position.clone().add(dir.multiplyScalar(EXPLOSION_DISTANCE))
      }
        
      if (!child.userData.explodedRot) {
        // Add dynamic rotational scatter for the exploded state
        child.userData.explodedRot = new THREE.Euler(
          child.rotation.x + (Math.random() - 0.5) * Math.PI * 2,
          child.rotation.y + (Math.random() - 0.5) * Math.PI * 2,
          child.rotation.z + (Math.random() - 0.5) * Math.PI * 2
        )
      }
      
      meshes.push(child)
    })

    // 4. GSAP ScrollTrigger timeline (total = 10 units → full page scroll)
    const dg = droneGroupRef.current
    
    // CRITICAL FIX: Reset transform before building timeline 
    // to prevent hot-reload or scroll caching bugs from polluting the start values
    dg.position.set(0, 0, 0)
    dg.rotation.set(0, 0, 0)

    const tl = gsap.timeline({
      scrollTrigger: {
        trigger: document.body,
        start: 'top top',
        end: 'bottom bottom',
        scrub: 2,
        onUpdate: self => { scrollState.current.progress = self.progress },
      },
    })

    // ── PHASE A: Assemble from Exploded View (0.0 → 1.5) ──────────────────────
    // Drone starts fully exploded, then seamlessly snaps together as user scrolls
    meshes.forEach(mesh => {
      const op = mesh.userData.origPos
      const ep = mesh.userData.explodedPos
      const or = mesh.userData.origRot
      const er = mesh.userData.explodedRot
      
      // Animate position
      tl.fromTo(mesh.position, 
        { x: ep.x, y: ep.y, z: ep.z },
        {
          x: op.x, y: op.y, z: op.z,
          ease: 'power3.inOut',
          duration: 1.5,
        }, 0)
        
      // Animate rotation simultaneously for tumbling effect
      tl.fromTo(mesh.rotation,
        { x: er.x, y: er.y, z: er.z },
        {
          x: or.x, y: or.y, z: or.z,
          ease: 'power3.inOut',
          duration: 1.5,
        }, 0)
    })
    
    // Hold assembled state briefly or rotate slightly while assembling
    tl.fromTo(dg.rotation, { y: 0.8 }, { y: 0, ease: 'power1.inOut', duration: 1.5 }, 0)

    // ── PHASE C: Cinematic Flight (1.5 → 8.5) ──────────────────────────
    // Launch: smooth tilt as drone "ignites" and slowly drifts up
    tl.to(dg.position, { y: 0.5, ease: 'power1.inOut', duration: 1.0 }, 1.5)
    tl.to(dg.rotation, { x: 0.22, y: 0.45, z: 0.13, ease: 'power1.inOut', duration: 1.0 }, 1.5)

    // SENSOR SECTION: wide bank right
    tl.to(dg.position, { x: 3.2, y: 0.0, ease: 'sine.inOut', duration: 1.5 }, 2.5)
    tl.to(dg.rotation, { y: -0.9, z: -0.32, duration: 1.5, ease: 'sine.inOut' }, 2.5)

    // SENSOR -> AI TRANSITION: swoop left
    tl.to(dg.position, { x: -3.2, y: -0.5, ease: 'sine.inOut', duration: 1.5 }, 4.0)
    tl.to(dg.rotation, { y: 0.9,  z: 0.33, x: 0.1, duration: 1.5, ease: 'sine.inOut' }, 4.0)

    // AI SECTION: sharp bank / pseudo-roll + zig right
    tl.to(dg.position, { x: 0.5, y: 0.5, duration: 1.0, ease: 'power2.inOut' }, 5.5)
    tl.to(dg.rotation, { z: 1.75, y: 0.0, x: 0.0, duration: 0.5, ease: 'power2.in' }, 5.5)
    tl.to(dg.rotation, { z: 0.0,  y: 0.0, x: 0.15, duration: 0.5, ease: 'power2.out' }, 6.0)

    // PAYLOAD SECTION: swoop right and return center
    tl.to(dg.position, { x: 2.8, y: 0.28, ease: 'sine.inOut', duration: 1.0 }, 6.5)
    tl.to(dg.rotation, { y: -0.65, z: -0.24, x: 0.18, duration: 1.0, ease: 'sine.inOut' }, 6.5)

    tl.to(dg.position, { x: 0, y: -0.15, ease: 'sine.inOut', duration: 1.0 }, 7.5)
    tl.to(dg.rotation, { y: 0.7, z: 0.24, duration: 1.0, ease: 'sine.inOut' }, 7.5)

    // ── PHASE D: Prepare to Land (8.5 → 9.2) ──────────────────────────────
    // Rotate over the landing spot smoothly
    tl.to(dg.position, { x: 0, y: 0, ease: 'power1.inOut', duration: 0.7 }, 8.5)
    tl.to(dg.rotation, { x: 0, y: Math.PI * 1.5, z: 0, ease: 'power1.inOut', duration: 0.7 }, 8.5)

    // ── PHASE E: Touchdown (9.2 → 10.0) ───────────────────────────────────
    // Sinks downward out of view
    tl.to(dg.position, { y: -2.1, ease: 'power2.in', duration: 0.8 }, 9.2)
    tl.to(dg.rotation, { x: 0.1, y: Math.PI * 1.5, z: 0, ease: 'power1.in', duration: 0.8 }, 9.2)

    return () => {
      tl.kill()
      ScrollTrigger.getAll().forEach(st => st.kill())
    }
  }, [scene, autoScale])

  return (
    <>
      {/* ── Three-point studio lighting ──────────────────────────────── */}
      {/* Low ambient to keep it dramatic, not flat */}
      <ambientLight intensity={0.2} color="#ffffff" />

      {/* KEY light — strong, sharp, casts shadows */}
      <directionalLight
        position={[5, 8, 4]}
        intensity={3.8}
        color="#ffffff"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-far={20}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
      />

      {/* FILL light — cool blue from opposite side to separate from shadow */}
      <directionalLight position={[-4, 2, -3]} intensity={0.8} color="#4466ff" />

      {/* RIM / KICKER light — cyan from below-back for the neon undercarriage glow */}
      <pointLight position={[0, -4, -5]} intensity={1.8} color="#00e5ff" distance={12} />

      {/* Orange accent from top-right to warm up the metallic highlights */}
      <pointLight position={[3, 5, 2]} intensity={0.6} color="#ff5020" distance={10} />

      {/* City environment for reflections on metallic surfaces */}
      <Environment preset="city" />

      {/* ── Drone ──────────────────────────────────────────────────────── */}
      {/* Outer group: GSAP controls rotation + position for flight path */}
      <group ref={droneGroupRef}>
        {/* Middle group: continuous hovering motion */}
        <group ref={floatGroupRef}>
          {/* Inner group: auto-scale + auto-center from bounding box */}
          <group
            scale={autoScale}
            position={[autoCenter.x, autoCenter.y, autoCenter.z]}
          >
            <primitive object={scene} />
          </group>
        </group>
      </group>
    </>
  )
}

useGLTF.preload('/dronew.glb')
