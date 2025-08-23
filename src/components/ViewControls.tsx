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
  
  // Enhanced zoom functions that work with OrbitControls
  const zoomIn = () => {
    const canvas = document.querySelector('canvas')
    if (canvas) {
      // Create a more reliable wheel event
      const wheelEvent = new WheelEvent('wheel', {
        deltaY: -240, // Standard wheel delta
        deltaMode: 0, // DOM_DELTA_PIXEL
        bubbles: true,
        cancelable: true,
        clientX: canvas.offsetWidth / 2,
        clientY: canvas.offsetHeight / 2
      })
      canvas.dispatchEvent(wheelEvent)
    }
  }

  const zoomOut = () => {
    const canvas = document.querySelector('canvas')
    if (canvas) {
      const wheelEvent = new WheelEvent('wheel', {
        deltaY: 240, // Standard wheel delta
        deltaMode: 0,
        bubbles: true,
        cancelable: true,
        clientX: canvas.offsetWidth / 2,
        clientY: canvas.offsetHeight / 2
      })
      canvas.dispatchEvent(wheelEvent)
    }
  }

  // Enhanced keyboard controls for web browsers
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      // Don't interfere with form inputs
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return
      }
      
      switch (e.key) {
        case '=':
        case '+':
        case 'Equal': // Some browsers use this
          e.preventDefault()
          e.stopPropagation()
          zoomIn()
          break
        case '-':
        case '_':
        case 'Minus': // Some browsers use this
          e.preventDefault()
          e.stopPropagation()
          zoomOut()
          break
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      // Handle numpad + and - as well
      if (e.code === 'NumpadAdd' || e.code === 'Equal') {
        e.preventDefault()
        e.stopPropagation()
        zoomIn()
      } else if (e.code === 'NumpadSubtract' || e.code === 'Minus') {
        e.preventDefault()
        e.stopPropagation()
        zoomOut()
      }
    }

    // Add multiple event listeners for better browser compatibility
    window.addEventListener('keydown', handleKeyPress)
    window.addEventListener('keydown', handleKeyDown)
    document.addEventListener('keydown', handleKeyPress)
    
    return () => {
      window.removeEventListener('keydown', handleKeyPress)
      window.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('keydown', handleKeyPress)
    }
  }, [])

  if (!showZoomControls && !showMobileControls) return null

  return (
    <>
      {/* Zoom Controls */}
      {showZoomControls && (
        <div className="zoom-controls" style={{
          position: 'fixed',
          top: '20px',
          right: '380px', // Move left of sidebar on desktop
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          zIndex: 1001,
          background: 'rgba(0, 0, 0, 0.8)',
          padding: '15px',
          borderRadius: '12px',
          backdropFilter: 'blur(10px)',
          boxShadow: '0 4px 16px rgba(0, 0, 0, 0.3)'
        }}>
          <button
            onClick={zoomIn}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.25)'
              e.currentTarget.style.transform = 'scale(1.1)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)'
              e.currentTarget.style.transform = 'scale(1)'
            }}
            style={{
              width: '55px',
              height: '55px',
              fontSize: '28px',
              fontWeight: 'bold',
              color: '#fff',
              background: 'rgba(255, 255, 255, 0.15)',
              border: '2px solid rgba(255, 255, 255, 0.4)',
              borderRadius: '12px',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              touchAction: 'manipulation', // Better mobile touch handling
              userSelect: 'none'
            }}
            title="Zoom In (= or + key)"
          >
            +
          </button>
          
          <button
            onClick={zoomOut}
            onMouseEnter={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.25)'
              e.currentTarget.style.transform = 'scale(1.1)'
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.background = 'rgba(255, 255, 255, 0.15)'
              e.currentTarget.style.transform = 'scale(1)'
            }}
            style={{
              width: '55px',
              height: '55px',
              fontSize: '28px',
              fontWeight: 'bold',
              color: '#fff',
              background: 'rgba(255, 255, 255, 0.15)',
              border: '2px solid rgba(255, 255, 255, 0.4)',
              borderRadius: '12px',
              cursor: 'pointer',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              touchAction: 'manipulation', // Better mobile touch handling
              userSelect: 'none'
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
          color: 'rgba(255, 255, 255, 0.8)',
          fontSize: '14px',
          textAlign: 'center',
          zIndex: 999,
          pointerEvents: 'none',
          background: 'rgba(0, 0, 0, 0.7)',
          padding: '12px 16px',
          borderRadius: '20px',
          backdropFilter: 'blur(8px)',
          boxShadow: '0 2px 12px rgba(0, 0, 0, 0.3)',
          maxWidth: '90vw'
        }}>
          <div style={{ fontWeight: 'bold', marginBottom: '4px' }}>
            📱 Mobile: Drag to rotate • Pinch to zoom
          </div>
          <div style={{ fontSize: '12px', opacity: 0.8 }}>
            🖥️ Desktop: Mouse wheel + ⌨️ +/- keys to zoom
          </div>
        </div>
      )}
    </>
  )
}