export function ScrollOverlay() {
  return (
    <div className="scroll-overlay">
      <section className="scroll-section center" style={{ height: '150vh' }}>
        <div className="card">
          <p className="overline">INTRODUCTION</p>
          <h1>Project Trinetra</h1>
          <p className="subtitle">
            Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod 
            tempor incididunt ut labore et dolore magna aliqua.
          </p>
          <div className="scroll-hint">
            <div className="mouse">
              <div className="wheel" />
            </div>
            <span>Scroll to Explore</span>
          </div>
        </div>
      </section>

      <section className="scroll-section left" style={{ height: '200vh' }}>
        <div className="card">
          <p className="overline">01 // SENSORS</p>
          <h2>Advanced Perception</h2>
          <p>
            Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi 
            ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit 
            in voluptate velit esse cillum dolore.
          </p>
        </div>
      </section>

      <section className="scroll-section right" style={{ height: '200vh' }}>
        <div className="card">
          <p className="overline">02 // COMPUTE</p>
          <h2>Neural Core</h2>
          <p>
            Excepteur sint occaecat cupidatat non proident, sunt in culpa qui 
            officia deserunt mollit anim id est laborum. Curabitur pretium tincidunt 
            lacus. Nulla gravida orci a odio.
          </p>
        </div>
      </section>

      <section className="scroll-section left" style={{ height: '200vh' }}>
        <div className="card">
          <p className="overline">03 // DELIVERY</p>
          <h2>Precision Payload</h2>
          <p>
            Pellentesque in ipsum id orci porta dapibus. Mauris blandit aliquet 
            elit, eget tincidunt nibh pulvinar a. Curabitur arcu erat, accumsan 
            id imperdiet et, porttitor at sem.
          </p>
        </div>
      </section>

      <section className="scroll-section center" style={{ height: '150vh', justifyContent: 'flex-end', paddingBottom: '10vh' }}>
        <div className="card" style={{ background: 'transparent', border: 'none', backdropFilter: 'none' }}>
          <p className="overline" style={{ color: '#00e5ff' }}>TARGET ACQUIRED</p>
          <h2 style={{ fontSize: '3rem', marginBottom: '2rem' }}>Ready to Land</h2>
          <button className="cta-button">Initiate Landing Sequence</button>
        </div>
      </section>
    </div>
  )
}
