import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'

type Key = 'KeyW' | 'KeyA' | 'KeyS' | 'KeyD' | 'ArrowUp' | 'ArrowLeft' | 'ArrowRight' | 'ArrowDown' | 'Space' | 'ShiftLeft'

interface PlayerControllerProps {
  targetRef: React.RefObject<THREE.Object3D>
  moveSpeed?: number
  runMultiplier?: number
  turnSpeed?: number
}

export default function PlayerController({
  targetRef,
  moveSpeed = 2,
  runMultiplier = 2,
  turnSpeed = 1.5
}: PlayerControllerProps) {
  const keys = useRef<Record<string, boolean>>({})
  const forward = new THREE.Vector3(0, 0, -1)
  const right = new THREE.Vector3(1, 0, 0)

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

    // Rotate with arrows
    if (keys.current['ArrowLeft']) target.rotateY(turnSpeed * dt)
    if (keys.current['ArrowRight']) target.rotateY(-turnSpeed * dt)

    // Compute local axes after rotation
    forward.set(0, 0, -1).applyQuaternion(target.quaternion)
    right.set(1, 0, 0).applyQuaternion(target.quaternion)

    // Move with WASD / arrows
    if (keys.current['KeyW'] || keys.current['ArrowUp']) target.position.addScaledVector(forward, dist)
    if (keys.current['KeyS'] || keys.current['ArrowDown']) target.position.addScaledVector(forward, -dist)
    if (keys.current['KeyA']) target.position.addScaledVector(right, -dist)
    if (keys.current['KeyD']) target.position.addScaledVector(right, dist)
  })

  return null
}


