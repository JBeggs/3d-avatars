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
  
  // Camera look removed
  
  // Joystick state
  const [joystickActive, setJoystickActive] = useState(false)
  const [joystickPos, setJoystickPos] = useState({ x: 0, y: 0 })
  const joystickRef = useRef<HTMLDivElement>(null)
  const joystickTouchId = useRef<number | null>(null)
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
          const inputZ = -movement.z // invert up/down per request
          const absX = Math.abs(inputX)
          const absZ = Math.abs(inputZ)
          const dist = moveSpeed * dt

          if (absX !== 0 || absZ !== 0) {
            const dir = new THREE.Vector3(-inputX, 0, inputZ).normalize()
            const desiredYaw = Math.atan2(dir.x, dir.z)
            const currentYaw = tgt.rotation.y
            let deltaYaw = desiredYaw - currentYaw
            deltaYaw = (deltaYaw + Math.PI) % (Math.PI * 2) - Math.PI
            const maxStep = 3 * dt
            const step = THREE.MathUtils.clamp(deltaYaw, -maxStep, maxStep)
            tgt.rotation.y = currentYaw + step
            const forwardDir = new THREE.Vector3(0, 0, -1).applyEuler(new THREE.Euler(0, tgt.rotation.y, 0))
            tgt.position.addScaledVector(forwardDir, dist)
            // Determine run when joystick pushed to edge
            const mag = Math.min(1, Math.sqrt(inputX*inputX + inputZ*inputZ))
            const isRun = mag > 0.95
            tgt.userData = { ...(tgt.userData||{}), mobileRun: isRun }
            tgt.userData?.setMoveState?.(isRun ? 'run' : 'walk')
            // With inverted Z: inputZ > 0 corresponds to joystick up → forward
            if (inputZ > 0) tgt.userData?.setMoveVariant?.('forward')
            else tgt.userData?.setMoveVariant?.('backward')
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
  // Look handlers removed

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

      {/* Center camera toggle & Action buttons */}
      <div
        style={{
          position: 'fixed',
          bottom: 'max(10px, env(safe-area-inset-bottom, 0px))',
          right: 'max(10px, env(safe-area-inset-right, 0px))',
          display: 'flex',
          flexDirection: 'column',
          gap: '10px',
          zIndex: 2147483647,
          pointerEvents: 'auto'
        }}
      >
        <button
          style={{
            padding: '10px 14px',
            borderRadius: 12,
            border: '2px solid rgba(255,255,255,0.4)',
            background: 'rgba(0,0,0,0.6)',
            color: '#fff',
            fontWeight: 600
          }}
          onClick={() => {
            const tgt = target?.current as any
            if (!tgt) return
            const pos = tgt.position
            // Store a request for recentering; App/OrbitControls can poll this if desired
            tgt.userData = { ...(tgt.userData||{}), requestCenterOnTarget: { x: pos.x, y: pos.y + 100, z: pos.z } }
          }}
        >
          Center
        </button>
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button
            aria-label="Jump"
            style={{ width: 56, height: 56, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.5)', background: 'rgba(120,200,255,0.9)', color: '#003', fontSize: 22, fontWeight: 700 }}
            onClick={() => { const tgt = target?.current as any; tgt?.userData?.doMobileAction?.('jump') }}
          >⤴️</button>
          <button
            aria-label="Punch"
            style={{ width: 56, height: 56, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.5)', background: 'rgba(200,0,0,0.8)', color: '#fff', fontSize: 22, fontWeight: 700 }}
            onClick={() => { const tgt = target?.current as any; tgt?.userData?.doMobileAction?.('punch') }}
          >🥊</button>
          <button
            aria-label="Kick"
            style={{ width: 56, height: 56, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.5)', background: 'rgba(0,120,255,0.8)', color: '#fff', fontSize: 22, fontWeight: 700 }}
            onClick={() => { const tgt = target?.current as any; tgt?.userData?.doMobileAction?.('kick') }}
          >🦵</button>
          <button
            aria-label="Special"
            style={{ width: 56, height: 56, borderRadius: '50%', border: '2px solid rgba(255,255,255,0.5)', background: 'rgba(255,180,0,0.85)', color: '#fff', fontSize: 22, fontWeight: 700 }}
            onClick={() => { const tgt = target?.current as any; tgt?.userData?.doMobileAction?.('special') }}
          >✨</button>
        </div>
      </div>

      {/* Action button and instruction banner intentionally removed */}
    </>
  )
}
