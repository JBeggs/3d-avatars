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

    // Rotation with A/D or ArrowLeft/ArrowRight
    const rotateLeft = !!keys.current['KeyA'] || !!keys.current['ArrowLeft']
    const rotateRight = !!keys.current['KeyD'] || !!keys.current['ArrowRight']
    if (rotateLeft) target.rotation.y += turnSpeed * dt
    if (rotateRight) target.rotation.y -= turnSpeed * dt

    // Move forward/back with W/S (or arrows) relative to facing
    const forwardPressed = !!keys.current['KeyW'] || !!keys.current['ArrowUp']
    const backwardPressed = !!keys.current['KeyS'] || !!keys.current['ArrowDown']
    const moveDir = (forwardPressed ? 1 : 0) + (backwardPressed ? -1 : 0)
    if (moveDir !== 0) {
      forward.set(0, 0, -1).applyEuler(new THREE.Euler(0, target.rotation.y, 0))
      target.position.addScaledVector(forward, dist * moveDir)
    }

    const moving = moveDir !== 0
    const newState: 'idle' | 'walk' | 'run' = moving ? (isRun ? 'run' : 'walk') : 'idle'
    if (newState !== lastState.current) {
      lastState.current = newState
      onMoveStateChange?.(newState)
    }
  })

  return null
}


