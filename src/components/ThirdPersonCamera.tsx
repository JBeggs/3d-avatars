import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

interface ThirdPersonCameraProps {
  target?: THREE.Object3D | null
  targetRef?: React.RefObject<THREE.Object3D>
  distance?: number
  height?: number
  smooth?: number
  offsetAngleDeg?: number
  lookHeight?: number
}

export default function ThirdPersonCamera({
  target,
  targetRef,
  distance = 8,
  height = 6,
  smooth = 0.1,
  offsetAngleDeg = 20,
  lookHeight = 3
}: ThirdPersonCameraProps) {
  const { camera } = useThree()
  const desiredPos = useRef(new THREE.Vector3())
  const lookPos = useRef(new THREE.Vector3())
  const frameCount = useRef(0)

  useEffect(() => {
    camera.up.set(0, 1, 0)
  }, [camera])

  useFrame(() => {
    const tgt = targetRef?.current ?? target
    if (!tgt) {
      if (frameCount.current % 60 === 0) console.warn('[TPCam] no target yet')
      frameCount.current++
      return
    }

    // Compute camera anchor behind the target in its local -Z direction
    const dir = new THREE.Vector3(0, 0, -1).applyQuaternion(tgt.quaternion).normalize()
    const right = new THREE.Vector3(1, 0, 0).applyQuaternion(tgt.quaternion).normalize()

    // Optional slight horizontal offset for nicer composition
    const sideOffset = right.multiplyScalar(0.5)

    // Place camera behind the target
    desiredPos.current.copy(tgt.position)
      .addScaledVector(dir, -distance)
      .add(new THREE.Vector3(0, height, 0))
      .add(sideOffset)

    // Smoothly move camera
    camera.position.lerp(desiredPos.current, smooth)

    // Look at a point slightly ahead and above the target (torso/head)
    lookPos.current.copy(tgt.position).addScaledVector(dir, 1.0).add(new THREE.Vector3(0, lookHeight, 0))
    camera.lookAt(lookPos.current)

    if (frameCount.current % 30 === 0) {
      const [tx, ty, tz] = [tgt.position.x, tgt.position.y, tgt.position.z]
      const [cx, cy, cz] = [camera.position.x, camera.position.y, camera.position.z]
      const [dx, dy, dz] = [dir.x, dir.y, dir.z]
      console.debug(`[TPCam] tgt=(${tx.toFixed(2)},${ty.toFixed(2)},${tz.toFixed(2)}) cam=(${cx.toFixed(2)},${cy.toFixed(2)},${cz.toFixed(2)}) dir=(${dx.toFixed(2)},${dy.toFixed(2)},${dz.toFixed(2)})`)
    }
    frameCount.current++
  })

  return null
}


