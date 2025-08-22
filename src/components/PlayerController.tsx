import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

type Key = 'KeyW' | 'KeyA' | 'KeyS' | 'KeyD' | 'ArrowUp' | 'ArrowLeft' | 'ArrowRight' | 'ArrowDown' | 'Space' | 'ShiftLeft'

interface PlayerControllerProps {
  targetRef: React.RefObject<THREE.Object3D>
  moveSpeed?: number
  runMultiplier?: number
  turnSpeed?: number
  onMoveStateChange?: (state: 'idle' | 'walk' | 'run') => void
  onAction?: (action: 'jump' | 'kick' | 'punch' | 'block_start' | 'block_end') => void
  onMoveVariantChange?: (variant: 'forward' | 'backward' | 'strafeLeft' | 'strafeRight' | null) => void
}

export default function PlayerController({
  targetRef,
  moveSpeed = 2,
  runMultiplier = 2,
  turnSpeed = 3,
  onMoveStateChange,
  onAction,
  onMoveVariantChange
}: PlayerControllerProps) {
  const keys = useRef<Record<string, boolean>>({})
  const forward = new THREE.Vector3(0, 0, -1)
  const right = new THREE.Vector3(1, 0, 0)
  const lastState = useRef<'idle' | 'walk' | 'run'>('idle')
  const lastVariant = useRef<'forward' | 'backward' | 'strafeLeft' | 'strafeRight' | null>(null)

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      keys.current[e.code] = true
      if (!e.repeat) {
        if (e.code === 'Space') onAction?.('jump')
        if (e.code === 'KeyI') onAction?.('kick')
        if (e.code === 'KeyO' || e.code === 'KeyP') onAction?.('punch')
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

    const isRun = !!keys.current['ShiftLeft']
    const speed = moveSpeed * (isRun ? runMultiplier : 1)
    const dist = speed * dt

    // Always face and move toward pressed direction (W/A/S/D or arrows)
    let inputX = 0
    let inputZ = 0
    if (keys.current['KeyA'] || keys.current['ArrowLeft']) inputX -= 1
    if (keys.current['KeyD'] || keys.current['ArrowRight']) inputX += 1
    if (keys.current['KeyW'] || keys.current['ArrowUp']) inputZ -= 1
    if (keys.current['KeyS'] || keys.current['ArrowDown']) inputZ += 1

    const absX = Math.abs(inputX)
    const absZ = Math.abs(inputZ)
    let variant: 'forward' | 'backward' | 'strafeLeft' | 'strafeRight' | null = null

    if (absX > 0 && absZ === 0) {
      // Strafe left/right without changing facing
      const rightVec = new THREE.Vector3(1, 0, 0).applyEuler(new THREE.Euler(0, target.rotation.y, 0))
      target.position.addScaledVector(rightVec, dist * (inputX > 0 ? 1 : -1))
      variant = inputX > 0 ? 'strafeRight' : 'strafeLeft'
    } else if (absX !== 0 || absZ !== 0) {
      const dir = new THREE.Vector3(inputX, 0, inputZ).normalize()
      const desiredYaw = Math.atan2(dir.x, dir.z)
      const currentYaw = target.rotation.y
      let delta = desiredYaw - currentYaw
      delta = (delta + Math.PI) % (Math.PI * 2) - Math.PI
      const maxStep = turnSpeed * dt
      const step = THREE.MathUtils.clamp(delta, -maxStep, maxStep)
      target.rotation.y = currentYaw + step

      forward.set(0, 0, -1).applyEuler(new THREE.Euler(0, target.rotation.y, 0))
      target.position.addScaledVector(forward, dist)

      // Determine forward/backward by input Z
      if (inputZ < 0) variant = 'forward'
      else if (inputZ > 0) variant = 'backward'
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


