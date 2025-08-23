import { useRef, useState, useEffect } from 'react'
import type React from 'react'
import * as THREE from 'three'

interface MobileGameControlsProps {
  /** Target object to control */
  target?: React.RefObject<THREE.Object3D>
  /** Movement speed */
  moveSpeed?: number
  /** Show controls on mobile only */
  mobileOnly?: boolean
  /** Callback for action button */
  onAction?: () => void
  /** Label for action button */
  actionLabel?: string
  /** Sensitivity for look controls (no-op outside Canvas) */
  lookSensitivity?: number
}

/**
 * Mobile game controls with virtual joystick and touch look (outside Canvas)
 */
export default function MobileGameControls({ 
  target, 
  moveSpeed = 5,
  mobileOnly = true,
  onAction,
  actionLabel = 'A'
}: MobileGameControlsProps) {
  const [isMobile, setIsMobile] = useState(false)
  
  // Movement state
  const [movement, setMovement] = useState({ x: 0, z: 0 })
  const [isMoving, setIsMoving] = useState(false)
  
  // Camera look state (kept for future)
  const [looking, setLooking] = useState(false)
  // Keeping look state minimal; not used when outside Canvas
  const lastLookPosRef = useRef({ x: 0, y: 0 })
  
  // Joystick state
  const [joystickActive, setJoystickActive] = useState(false)
  const [joystickPos, setJoystickPos] = useState({ x: 0, y: 0 })
  const joystickRef = useRef<HTMLDivElement>(null)
  const lookAreaRef = useRef<HTMLDivElement>(null)
  const joystickTouchId = useRef<number | null>(null)
  const lookTouchId = useRef<number | null>(null)
  const rafId = useRef<number | null>(null)

  // Detect mobile device
  useEffect(() => {
    const checkMobile = () => {
      const mobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) ||
                    window.innerWidth <= 768
      setIsMobile(mobile)
    }
    
    checkMobile()
    window.addEventListener('resize', checkMobile)
    return () => window.removeEventListener('resize', checkMobile)
  }, [])

  // Movement logic (mirror keyboard semantics) via requestAnimationFrame
  useEffect(() => {
    let last = performance.now()
    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const tgt = target?.current as (THREE.Object3D & { userData?: any }) | undefined
      if (tgt) {
        const hasInput = isMoving || movement.x !== 0 || movement.z !== 0
        if (!hasInput) {
          tgt.userData?.setMoveState?.('idle')
        } else {
          const inputX = movement.x
          const inputZ = movement.z // negative = forward
          const absX = Math.abs(inputX)
          const absZ = Math.abs(inputZ)
          const dist = moveSpeed * dt

          if (absX > 0 && absZ === 0) {
            const variant = inputX > 0 ? 'turnRight' : 'turnLeft'
            const forwardDir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, tgt.rotation.y, 0))
            tgt.position.addScaledVector(forwardDir, dist * 0.5)
            tgt.userData?.setMoveState?.('walk')
            tgt.userData?.setMoveVariant?.(variant)
            const desiredYaw = Math.atan2(inputX, inputZ || -1)
            const currentYaw = tgt.rotation.y
            let deltaYaw = desiredYaw - currentYaw
            deltaYaw = (deltaYaw + Math.PI) % (Math.PI * 2) - Math.PI
            tgt.rotation.y = currentYaw + THREE.MathUtils.clamp(deltaYaw, -3 * dt, 3 * dt)
          } else if (absX !== 0 || absZ !== 0) {
            const dir = new THREE.Vector3(inputX, 0, inputZ).normalize()
            const desiredYaw = Math.atan2(dir.x, dir.z)
            const currentYaw = tgt.rotation.y
            let deltaYaw = desiredYaw - currentYaw
            deltaYaw = (deltaYaw + Math.PI) % (Math.PI * 2) - Math.PI
            const maxStep = 3 * dt
            const step = THREE.MathUtils.clamp(deltaYaw, -maxStep, maxStep)
            tgt.rotation.y = currentYaw + step
            const forwardDir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, tgt.rotation.y, 0))
            tgt.position.addScaledVector(forwardDir, dist)
            tgt.userData?.setMoveState?.('walk')
            if (inputZ < 0) tgt.userData?.setMoveVariant?.('forward')
            else if (inputZ > 0) tgt.userData?.setMoveVariant?.('backward')
          }
        }
      }
      rafId.current = requestAnimationFrame(tick)
    }
    rafId.current = requestAnimationFrame(tick)
    return () => { if (rafId.current) cancelAnimationFrame(rafId.current) }
  }, [movement.x, movement.z, isMoving, moveSpeed, target])

  // Joystick handlers
  const handleJoystickStart = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault()
    setJoystickActive(true)
    setIsMoving(true)
    if ('touches' in e) {
      joystickTouchId.current = e.touches[0]?.identifier ?? null
    } else {
      joystickTouchId.current = null
    }
  }

  const handleJoystickMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (!joystickActive || !joystickRef.current) return
    e.preventDefault()
    
    const rect = joystickRef.current.getBoundingClientRect()
    const centerX = rect.left + rect.width / 2
    const centerY = rect.top + rect.height / 2
    
    let clientX: number
    let clientY: number
    if ('touches' in e) {
      const activeId = joystickTouchId.current
      const touchList = Array.from(e.touches)
      const touch = touchList.find(t => t.identifier === activeId) || touchList[0]
      if (!touch) return
      clientX = touch.clientX
      clientY = touch.clientY
    } else {
      clientX = (e as React.MouseEvent).clientX
      clientY = (e as React.MouseEvent).clientY
    }
    
    let deltaX = clientX - centerX
    let deltaY = clientY - centerY
    
    // Limit to joystick radius
    const maxRadius = rect.width / 2 - 10
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY)
    
    if (distance > maxRadius) {
      deltaX = (deltaX / distance) * maxRadius
      deltaY = (deltaY / distance) * maxRadius
    }
    
    // Update joystick visual position
    setJoystickPos({ x: deltaX, y: deltaY })
    
    // Convert to movement values (-1 to 1) with deadzone smoothing
    const moveX = deltaX / maxRadius
    const moveZ = deltaY / maxRadius

    const magnitude = Math.sqrt(moveX * moveX + moveZ * moveZ)
    const deadzone = 0.1
    if (magnitude < deadzone) {
      setMovement({ x: 0, z: 0 })
      return
    }
    const scale = Math.max(0, (magnitude - deadzone) / (1 - deadzone))
    const normalizedX = (moveX / magnitude) * scale
    const normalizedZ = (moveZ / magnitude) * scale
    
    setMovement({ x: normalizedX, z: normalizedZ })
  }

  const handleJoystickEnd = (e?: React.TouchEvent | React.MouseEvent) => {
    if (e && 'changedTouches' in e) {
      const activeId = joystickTouchId.current
      const ended = Array.from(e.changedTouches).some(t => t.identifier === activeId)
      if (!ended) return
    }
    joystickTouchId.current = null
    setJoystickActive(false)
    setIsMoving(false)
    setJoystickPos({ x: 0, y: 0 })
    setMovement({ x: 0, z: 0 })
  }

  // Look area handlers (no camera control outside Canvas)
  const handleLookStart = (e: React.TouchEvent | React.MouseEvent) => {
    e.preventDefault()
    setLooking(true)
    let clientX: number
    let clientY: number
    if ('touches' in e) {
      lookTouchId.current = e.touches[0]?.identifier ?? null
      clientX = e.touches[0].clientX
      clientY = e.touches[0].clientY
    } else {
      lookTouchId.current = null
      clientX = (e as React.MouseEvent).clientX
      clientY = (e as React.MouseEvent).clientY
    }
    lastLookPosRef.current = { x: clientX, y: clientY }
  }

  const handleLookMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (!looking) return
    e.preventDefault()
    // Intentionally no camera manipulation here
  }

  const handleLookEnd = (e?: React.TouchEvent | React.MouseEvent) => {
    if (e && 'changedTouches' in e) {
      const activeId = lookTouchId.current
      const ended = Array.from(e.changedTouches).some(t => t.identifier === activeId)
      if (!ended) return
    }
    lookTouchId.current = null
    setLooking(false)
  }

  // Don't render on desktop if mobileOnly is true
  if (mobileOnly && !isMobile) return null

  return (
    <>
      {/* Virtual Joystick (Left Side) */}
      <div
        ref={joystickRef}
        style={{
          position: 'fixed',
          bottom: 'max(10px, env(safe-area-inset-bottom, 0px))',
          left: 'max(10px, env(safe-area-inset-left, 0px))',
          width: '120px',
          height: '120px',
          borderRadius: '50%',
          background: 'rgba(255, 255, 255, 0.1)',
          border: '3px solid rgba(255, 255, 255, 0.3)',
          zIndex: 2147483647,
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
          WebkitTapHighlightColor: 'transparent',
          outline: 'none',
          pointerEvents: 'auto'
        }}
        tabIndex={-1}
        onTouchStart={handleJoystickStart}
        onTouchMove={handleJoystickMove}
        onTouchEnd={(e) => handleJoystickEnd(e)}
        onTouchCancel={(e) => handleJoystickEnd(e)}
        onMouseDown={handleJoystickStart}
        onMouseMove={handleJoystickMove}
        onMouseUp={(e) => handleJoystickEnd(e)}
        onMouseLeave={(e) => handleJoystickEnd(e)}
      >
        {/* Joystick Knob */}
        <div
          style={{
            position: 'absolute',
            width: '48px',
            height: '48px',
            borderRadius: '50%',
            background: 'rgba(255, 255, 255, 0.8)',
            border: '2px solid rgba(255, 255, 255, 0.9)',
            left: '50%',
            top: '50%',
            transform: `translate(-50%, -50%) translate(${joystickPos.x}px, ${joystickPos.y}px)`,
            transition: joystickActive ? 'none' : 'transform 0.2s ease',
            boxShadow: '0 2px 8px rgba(0, 0, 0, 0.3)'
          }}
        />
        
        {/* Center Dot */}
        <div
          style={{
            position: 'absolute',
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            background: 'rgba(255, 255, 255, 0.6)',
            left: '50%',
            top: '50%',
            transform: 'translate(-50%, -50%)',
            pointerEvents: 'none'
          }}
        />
      </div>

      {/* Look Area (Right Side) */}
      <div
        ref={lookAreaRef}
        style={{
          position: 'fixed',
          bottom: '40px',
          right: '40px',
          width: '200px',
          height: '120px',
          borderRadius: '12px',
          background: 'rgba(255, 255, 255, 0.05)',
          border: '2px solid rgba(255, 255, 255, 0.2)',
          zIndex: 2147483647,
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
          WebkitTapHighlightColor: 'transparent',
          outline: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'rgba(255, 255, 255, 0.7)',
          fontSize: '14px',
          textAlign: 'center',
          pointerEvents: 'auto'
        }}
        tabIndex={-1}
        onTouchStart={handleLookStart}
        onTouchMove={handleLookMove}
        onTouchEnd={(e) => handleLookEnd(e)}
        onTouchCancel={(e) => handleLookEnd(e)}
        onMouseDown={handleLookStart}
        onMouseMove={handleLookMove}
        onMouseUp={(e) => handleLookEnd(e)}
        onMouseLeave={(e) => handleLookEnd(e)}
      >
        👁️ Look Around
      </div>

      {/* Action Button */}
      <div
        style={{
          position: 'fixed',
          bottom: '180px',
          right: '60px',
          width: '60px',
          height: '60px',
          borderRadius: '50%',
          background: 'rgba(255, 100, 100, 0.8)',
          border: '3px solid rgba(255, 255, 255, 0.6)',
          zIndex: 2147483647,
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
          WebkitTapHighlightColor: 'transparent',
          outline: 'none',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'white',
          fontSize: '24px',
          fontWeight: 'bold',
          cursor: 'pointer',
          boxShadow: '0 4px 12px rgba(0, 0, 0, 0.4)',
          pointerEvents: 'auto'
        }}
        tabIndex={-1}
        onTouchStart={(e) => { e.preventDefault(); onAction?.() }}
        onMouseDown={(e) => { e.preventDefault(); onAction?.() }}
      >
        {actionLabel}
      </div>

      {/* Instructions */}
      <div
        style={{
          position: 'fixed',
          top: '20px',
          left: '50%',
          transform: 'translateX(-50%)',
          background: 'rgba(0, 0, 0, 0.8)',
          color: 'white',
          padding: '12px 16px',
          borderRadius: '16px',
          fontSize: '14px',
          textAlign: 'center',
          zIndex: 2147483647,
          maxWidth: '90vw',
          pointerEvents: 'none'
        }}
      >
        🕹️ <strong>Left:</strong> Move • <strong>Right:</strong> Look • <strong>Red:</strong> Action
      </div>
    </>
  )
}
