import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

interface PlayerControllerProps {
  targetRef: React.RefObject<THREE.Object3D>
  moveSpeed?: number
  runMultiplier?: number
  turnSpeed?: number
  onMoveStateChange?: (state: 'idle' | 'walk' | 'run') => void
  onAction?: (action: 'jump' | 'kick' | 'punch' | 'block_start' | 'block_end') => void
  onMoveVariantChange?: (variant: 'forward' | 'backward' | 'turnLeft' | 'turnRight' | null) => void
}

export default function PlayerController({
  targetRef,
  moveSpeed = 60,
  runMultiplier = 2,
  turnSpeed = 3,
  onMoveStateChange,
  onAction,
  onMoveVariantChange
}: PlayerControllerProps) {
  const { camera } = useThree()
  const keys = useRef<Record<string, boolean>>({})
  const forward = new THREE.Vector3(0, 0, -1)
  const camForward = new THREE.Vector3()
  const camRight = new THREE.Vector3()
  const up = new THREE.Vector3(0, 1, 0)
  const lastState = useRef<'idle' | 'walk' | 'run'>('idle')
  const lastVariant = useRef<'forward' | 'backward' | 'turnLeft' | 'turnRight' | null>(null)

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keys.current[e.code] = true
      if (!e.repeat) {
        if (e.code === 'Space') onAction?.('jump')
        if (e.code === 'KeyI' || e.code === 'KeyO' || e.code === 'KeyP') onAction?.('punch')
        if (e.code === 'KeyK' || e.code === 'KeyL') onAction?.('kick')
        if (e.code === 'KeyB') onAction?.('block_start')
      }
    }
    const up = (e: KeyboardEvent) => {
      keys.current[e.code] = false
      if (!e.repeat) {
        if (e.code === 'KeyB') onAction?.('block_end')
      }
    }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])

  useFrame((_, dt) => {
    const target = targetRef.current
    if (!target) return

    // Keyboard Shift or mobile flag triggers run
    const mobileRun = (target as any)?.userData?.mobileRun === true
    const isRun = !!keys.current['ShiftLeft'] || mobileRun
    const speed = moveSpeed * (isRun ? runMultiplier : 1)
    const dist = speed * dt

    // Always face and move toward pressed direction (W/A/S/D or arrows)
    let inputX = 0
    let inputZ = 0
    if (keys.current['KeyA'] || keys.current['ArrowLeft']) inputX -= 1
    if (keys.current['KeyD'] || keys.current['ArrowRight']) inputX += 1
    if (keys.current['KeyW'] || keys.current['ArrowUp']) inputZ -= 1
    if (keys.current['KeyS'] || keys.current['ArrowDown']) inputZ += 1
    // Override with mobile joystick input if provided by target
    const mobileInput: { x: number; z: number } | undefined = (target as any)?.userData?.mobileInput
    if (mobileInput) {
      inputX = mobileInput.x
      inputZ = mobileInput.z
    }

    const absX = Math.abs(inputX)
    const absZ = Math.abs(inputZ)
    let variant: 'forward' | 'backward' | 'turnLeft' | 'turnRight' | null = null

    if (absX !== 0 || absZ !== 0) {
      // Camera-relative movement: up = away from camera, down = towards camera
      camera.getWorldDirection(camForward)
      camForward.y = 0
      camForward.normalize()
      camRight.crossVectors(camForward, up).normalize()

      const dir = new THREE.Vector3()
      // Invert both axes per request: up/down and left/right swapped
      dir.addScaledVector(camForward, inputZ)
      dir.addScaledVector(camRight, -inputX)
      if (dir.lengthSq() > 0.0001) dir.normalize()
      const desiredYaw = Math.atan2(dir.x, dir.z)
      const currentYaw = target.rotation.y
      let delta = desiredYaw - currentYaw
      delta = (delta + Math.PI) % (Math.PI * 2) - Math.PI
      const maxStep = turnSpeed * dt
      const step = THREE.MathUtils.clamp(delta, -maxStep, maxStep)
      target.rotation.y = currentYaw + step

      forward.set(0, 0, -1).applyEuler(new THREE.Euler(0, target.rotation.y, 0))
      target.position.addScaledVector(forward, dist)

      // Treat neutral/forward Z as forward; only positive Z is backward
      variant = inputZ > 0 ? 'backward' : 'forward'
    }

    const translating = (absX !== 0 || absZ !== 0)
    const newState: 'idle' | 'walk' | 'run' = translating ? (isRun ? 'run' : 'walk') : 'idle'
    if (newState !== lastState.current) {
      lastState.current = newState
      onMoveStateChange?.(newState)
    }

    if (variant !== lastVariant.current) {
      lastVariant.current = variant
      onMoveVariantChange?.(variant)
    }
  })

  return null
}


