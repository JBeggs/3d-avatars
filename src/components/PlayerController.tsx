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
}

export default function PlayerController({
  targetRef,
  moveSpeed = 2,
  runMultiplier = 2,
  turnSpeed = 3,
  onMoveStateChange
}: PlayerControllerProps) {
  const keys = useRef<Record<string, boolean>>({})
  const forward = new THREE.Vector3(0, 0, -1)
  const right = new THREE.Vector3(1, 0, 0)
  const lastState = useRef<'idle' | 'walk' | 'run'>('idle')

  useEffect(() => {
    const down = (e: KeyboardEvent) => { keys.current[e.code] = true }
    const up = (e: KeyboardEvent) => { keys.current[e.code] = false }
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

    // Build input vector from WASD
    let inputX = 0
    let inputZ = 0
    if (keys.current['KeyA']) inputX -= 1
    if (keys.current['KeyD']) inputX += 1
    if (keys.current['KeyW'] || keys.current['ArrowUp']) inputZ -= 1
    if (keys.current['KeyS'] || keys.current['ArrowDown']) inputZ += 1

    const moving = inputX !== 0 || inputZ !== 0

    if (moving) {
      // Desired direction in world XZ plane
      const dir = new THREE.Vector3(inputX, 0, inputZ).normalize()
      // Compute desired yaw (face movement direction)
      const desiredYaw = Math.atan2(dir.x, dir.z) // radians
      // Smoothly rotate toward desired yaw
      const currentYaw = target.rotation.y
      let delta = desiredYaw - currentYaw
      // Wrap to [-PI, PI]
      delta = (delta + Math.PI) % (Math.PI * 2) - Math.PI
      const maxStep = turnSpeed * dt
      const step = THREE.MathUtils.clamp(delta, -maxStep, maxStep)
      target.rotation.y = currentYaw + step

      // Move forward in facing direction
      forward.set(0, 0, -1).applyEuler(new THREE.Euler(0, target.rotation.y, 0))
      target.position.addScaledVector(forward, dist)
    }

    // Emit movement state changes
    const newState: 'idle' | 'walk' | 'run' = moving ? (isRun ? 'run' : 'walk') : 'idle'
    if (newState !== lastState.current) {
      lastState.current = newState
      onMoveStateChange?.(newState)
    }
  })

  return null
}


