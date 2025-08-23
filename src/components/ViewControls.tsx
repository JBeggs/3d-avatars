import { useEffect } from 'react'

interface ViewControlsProps {
  /** Show zoom controls */
  showZoomControls?: boolean
  /** Show mobile pan controls */
  showMobileControls?: boolean
  /** Minimum zoom distance */
  minDistance?: number
  /** Maximum zoom distance */
  maxDistance?: number
  /** Zoom step size */
  zoomStep?: number
}

/**
 * Simple UI controls for mobile and desktop - works with existing OrbitControls
 */
export default function ViewControls({
  showZoomControls = true,
  showMobileControls = true
}: ViewControlsProps) {
  
  // Enhanced zoom functions that work better on mobile
  const zoomIn = () => {
    const canvas = document.querySelector('canvas')
    if (canvas) {
      // Try multiple zoom methods for better mobile compatibility
      const wheelEvent = new WheelEvent('wheel', {
        deltaY: -500, // Stronger zoom for mobile
        deltaMode: 0, // DOM_DELTA_PIXEL
        bubbles: true,
        cancelable: true
      })
      canvas.dispatchEvent(wheelEvent)
      
      // Also try with touch events for better mobile support
      const touchStart = new TouchEvent('touchstart', {
        touches: [
          new Touch({
            identifier: 0,
            target: canvas,
            clientX: canvas.offsetWidth / 2,
            clientY: canvas.offsetHeight / 2
          }),
          new Touch({
            identifier: 1,
            target: canvas,
            clientX: canvas.offsetWidth / 2 + 50,
            clientY: canvas.offsetHeight / 2 + 50
          })
        ]
      })
      
      const touchEnd = new TouchEvent('touchend', { touches: [] })
      
      setTimeout(() => {
        canvas.dispatchEvent(touchStart)
        setTimeout(() => canvas.dispatchEvent(touchEnd), 50)
      }, 10)
    }
  }

  const zoomOut = () => {
    const canvas = document.querySelector('canvas')
    if (canvas) {
      const wheelEvent = new WheelEvent('wheel', {
        deltaY: 500, // Stronger zoom for mobile
        deltaMode: 0,
        bubbles: true,
        cancelable: true
      })
      canvas.dispatchEvent(wheelEvent)
    }
  }

  // Keyboard controls
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      switch (e.key) {
        case '=':
        case '+':
          e.preventDefault()
          zoomIn()
          break
        case '-':
        case '_':
          e.preventDefault()
          zoomOut()
          break
      }
    }

    window.addEventListener('keydown', handleKeyPress)
    return () => window.removeEventListener('keydown', handleKeyPress)
  }, [])

  if (!showZoomControls && !showMobileControls) return null

  return (
    <>
      {/* Zoom Controls */}
      {showZoomControls && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          zIndex: 1000,
          background: 'rgba(0, 0, 0, 0.7)',
          padding: '10px',
          borderRadius: '8px',
          backdropFilter: 'blur(5px)'
        }}>
          <button
            onClick={zoomIn}
            style={{
              width: '50px',
              height: '50px',
              fontSize: '24px',
              fontWeight: 'bold',
              color: '#fff',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '2px solid rgba(255, 255, 255, 0.3)',
              borderRadius: '8px',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            title="Zoom In (+ key)"
          >
            +
          </button>
          
          <button
            onClick={zoomOut}
            style={{
              width: '50px',
              height: '50px',
              fontSize: '24px',
              fontWeight: 'bold',
              color: '#fff',
              background: 'rgba(255, 255, 255, 0.1)',
              border: '2px solid rgba(255, 255, 255, 0.3)',
              borderRadius: '8px',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
            title="Zoom Out (- key)"
          >
            −
          </button>
        </div>
      )}

      {/* Mobile Instructions */}
      {showMobileControls && (
        <div style={{
          position: 'fixed',
          bottom: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          color: 'rgba(255, 255, 255, 0.6)',
          fontSize: '12px',
          textAlign: 'center',
          zIndex: 998,
          pointerEvents: 'none',
          background: 'rgba(0, 0, 0, 0.5)',
          padding: '8px 12px',
          borderRadius: '16px',
          backdropFilter: 'blur(5px)'
        }}>
          📱 Touch & drag to rotate • Pinch to zoom • 🖱️ Mouse wheel to zoom • ⌨️ +/- keys
        </div>
      )}
    </>
  )
}