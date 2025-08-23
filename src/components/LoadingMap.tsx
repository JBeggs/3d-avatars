import { useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'

interface LoadingMapProps {
  /** Optional scale factor for the entire map */
  scale?: number
  /** World extent (edge-to-edge size of map), independent of scale */
  extent?: number
}

/**
 * Component that loads and displays the procedurally generated loading screen map
 */
export default function LoadingMap({ 
  scale = 1,
  extent = 2000
}: LoadingMapProps) {
  const { scene } = useThree()
  
  const mapElements = useMemo(() => {
    const elements: THREE.Object3D[] = []
    
    // Height function matching the generator
    function hAt(x: number, z: number): number { 
      return Math.sin(x * 0.003) * 6 + Math.cos(z * 0.002) * 4 + Math.sin((x + z) * 0.0015) * 8 
    }
    
    // Create basic ground (simplified version)
    const groundMaterial = new THREE.MeshStandardMaterial({ color: 0x66885a, roughness: 1.0 })
    const groundGeometry = new THREE.PlaneGeometry(extent, extent, 64, 64)
    groundGeometry.rotateX(-Math.PI / 2)
    
    // Add some height variation to the simplified ground
    const pos = groundGeometry.attributes.position
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), z = pos.getZ(i)
      const h = hAt(x, z) * scale
      pos.setY(i, h)
    }
    pos.needsUpdate = true
    groundGeometry.computeVertexNormals()
    
    const ground = new THREE.Mesh(groundGeometry, groundMaterial)
    elements.push(ground)
    
    // Add water feature
    const waterMaterial = new THREE.MeshStandardMaterial({ 
      color: 0x4a90e2, 
      metalness: 0.1, 
      roughness: 0.1 
    })
    const pondGeometry = new THREE.CircleGeometry(0.0175 * extent, 32)
    pondGeometry.rotateX(-Math.PI / 2)
    const pond = new THREE.Mesh(pondGeometry, waterMaterial)
    pond.position.set(0, 0.2 * scale, 0)
    elements.push(pond)
    
    // Add road
    const roadMaterial = new THREE.MeshStandardMaterial({ color: 0x3a3a3a, roughness: 1 })
    const road = new THREE.Mesh(
      new THREE.RingGeometry(0.05 * extent, 0.0575 * extent, 64), 
      roadMaterial
    )
    road.rotation.x = -Math.PI / 2
    road.position.y = 0.1 * scale
    elements.push(road)
    
    // Add some simplified trees
    const trunkMaterial = new THREE.MeshStandardMaterial({ color: 0x6a4c2a, roughness: 1.0 })
    const leafMaterial = new THREE.MeshStandardMaterial({ color: 0x2f7d32, roughness: 0.8 })
    
    function randomInRing(rInner: number, rOuter: number): [number, number] {
      const r = Math.sqrt(Math.random() * (rOuter * rOuter - rInner * rInner) + rInner * rInner)
      const t = Math.random() * Math.PI * 2
      return [Math.cos(t) * r, Math.sin(t) * r]
    }
    
    // Add simplified trees (fewer for performance)
    const treeCount = Math.min(300, Math.floor(0.45 * extent / 10))
    const trunkGeometry = new THREE.CylinderGeometry(1.2 * scale, 1.2 * scale, 18 * scale, 6)
    const crownGeometry = new THREE.ConeGeometry(9 * scale, 22 * scale, 8)
    
    for (let i = 0; i < treeCount; i++) {
      const [x, z] = randomInRing(0.06 * extent, 0.47 * extent)
      const h = hAt(x, z) * scale
      const trunkHeight = (18 + Math.random() * 6) * scale
      
      const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial)
      trunk.position.set(x, h + trunkHeight / 2, z)
      trunk.rotation.y = Math.random() * Math.PI * 2
      trunk.scale.setScalar(0.9 + Math.random() * 0.4)
      elements.push(trunk)
      
      const crown = new THREE.Mesh(crownGeometry, leafMaterial)
      crown.position.set(x, h + trunkHeight + 11 * scale, z)
      crown.rotation.y = Math.random() * Math.PI * 2
      crown.scale.setScalar(0.9 + Math.random() * 0.4)
      elements.push(crown)
    }
    
    return elements
  }, [scale, extent])
  
  useEffect(() => {
    // Add all map elements to the scene
    mapElements.forEach(element => {
      scene.add(element)
    })
    
    return () => {
      // Cleanup: remove all map elements when component unmounts
      mapElements.forEach(element => {
        scene.remove(element)
        // Dispose of geometries and materials to free memory
        if (element instanceof THREE.Mesh) {
          element.geometry?.dispose()
          if (Array.isArray(element.material)) {
            element.material.forEach(mat => mat.dispose())
          } else {
            element.material?.dispose()
          }
        }
      })
    }
  }, [scene, mapElements])
  
  return null // This component doesn't render anything directly
}
