import { Suspense, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Loader } from '@react-three/drei'
import { DroneScene } from './DroneScene'
import { ScrollOverlay } from './ScrollOverlay'
import { Rocket } from 'lucide-react'

// ── Scroll Progress Bar ───────────────────────────────────────────────────────
function ProgressBar() {
  const [width, setWidth] = useState(0)
  useEffect(() => {
    const onScroll = () => {
      const docH = document.documentElement.scrollHeight - window.innerHeight
      setWidth(docH > 0 ? (window.scrollY / docH) * 100 : 0)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return <div className="progress-bar" style={{ width: `${width}%` }} />
}

function App() {
  return (
    <>
      <ProgressBar />

      {/* ── Fixed Header ───────────────────────────────────────────────── */}
      <header>
        <div className="logo">
          <span className="logo-dot" />
          TRINETRA
        </div>
        <nav className="header-nav">
          <span>SUAS 2026</span>
          <Rocket size={14} style={{ color: '#00e5ff' }} />
        </nav>
      </header>

      {/* ── Fixed 3D Canvas (pointer-events off so HTML scrolls freely) ─── */}
      <div className="canvas-container">
        <Canvas
          shadows
          gl={{ antialias: true, alpha: false }}
          camera={{ position: [0, 0.5, 5], fov: 45 }}
        >
          <color attach="background" args={['#030408']} />
          <Suspense fallback={null}>
            <DroneScene />
          </Suspense>
        </Canvas>
      </div>

      {/* ── Scrollable HTML sections (z-index above canvas) ─────────────── */}
      <ScrollOverlay />

      {/* ── Drei built-in loader overlay ─────────────────────────────────── */}
      <Loader
        containerStyles={{
          background: '#030408',
          display: 'flex',
          flexDirection: 'column',
          gap: '1.5rem',
        }}
        innerStyles={{
          background: 'rgba(0,229,255,0.06)',
          border: '1px solid rgba(0,229,255,0.15)',
          borderRadius: '3px',
          width: '280px',
          height: '2px',
        }}
        barStyles={{
          background: 'linear-gradient(90deg, #00e5ff, #8800ff)',
          height: '2px',
          boxShadow: '0 0 8px #00e5ff',
        }}
        dataStyles={{
          color: 'rgba(0,229,255,0.6)',
          letterSpacing: '0.3em',
          fontSize: '0.65rem',
          fontFamily: "'Space Grotesk', sans-serif",
          textTransform: 'uppercase',
          marginTop: '1rem',
        }}
        dataInterpolation={p => `Initializing Systems — ${Math.round(p)}%`}
      />
    </>
  )
}

export default App
