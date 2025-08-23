import { useRef, useEffect, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { useGLTF, useBounds, useAnimations } from '@react-three/drei'
import PlayerController from './PlayerController'
import ThirdPersonCamera from './ThirdPersonCamera'
import { DEFAULTS } from '../config'
import * as THREE from 'three'

interface ModelViewerProps {
  modelPath: string
  wireframe?: boolean
  onStatsUpdate?: (stats: any) => void
  onLoadingTime?: (time: number) => void
  onAnimationsLoaded?: (names: string[]) => void
  requestedAnimation?: string | null
  onTargetReady?: (ref: React.RefObject<THREE.Group>) => void
  enableThirdPersonCamera?: boolean
  onSuggestedTarget?: (target: THREE.Vector3) => void
}

export default function ModelViewer({ 
  modelPath, 
  wireframe = false, 
  onStatsUpdate, 
  onLoadingTime,
  onAnimationsLoaded,
  requestedAnimation,
  onTargetReady,
  enableThirdPersonCamera = true,
  onSuggestedTarget
}: ModelViewerProps) {
  const meshRef = useRef<THREE.Group>(null)
  const bounds = useBounds()
  const [loadStartTime] = useState(performance.now())
  
  // Ensure we have a valid model path
  if (!modelPath) {
    return null
  }
  
  // For now, avoid compressed files and use regular GLTF
  const actualPath = modelPath.endsWith('.gz') ? modelPath.replace('.gz', '') : modelPath
  
  // One-time verbose loader diagnostics
  useEffect(() => {
    if (typeof window === 'undefined') return
    const w = window as any
    if (!w.__r3fLoaderDiagInstalled) {
      w.__r3fLoaderDiagInstalled = true
      THREE.DefaultLoadingManager.onStart = (url, itemsLoaded, itemsTotal) => {
        console.log('[LOAD start]', url, { itemsLoaded, itemsTotal })
      }
      THREE.DefaultLoadingManager.onProgress = (url, itemsLoaded, itemsTotal) => {
        console.log('[LOAD progress]', url, { itemsLoaded, itemsTotal })
      }
      THREE.DefaultLoadingManager.onError = (url) => {
        console.error('[LOAD error]', url)
      }
      THREE.DefaultLoadingManager.setURLModifier?.((url: string) => {
        console.debug('[URL]', url)
        return url
      })
    }
  }, [])

  // Load GLTF properly - hooks must be at top level
  const { scene, animations, materials } = useGLTF(actualPath)
  
  // Trim noisy logs
  // console.log(`[MODEL] loaded=${actualPath} children=${scene?.children?.length || 0}`)

  // Setup animation controls
  const { actions, mixer, clips } = useAnimations(animations, scene)

  const currentActionRef = useRef<string | null>(null)
  const lastMoveStateRef = useRef<'idle' | 'walk' | 'run'>('idle')
  const actionLockRef = useRef<{ locked: boolean; type?: 'oneshot' | 'block' | 'turn' }>({ locked: false })
  const actionGroupsRef = useRef<{ punch: string[]; kick: string[]; special: string[] }>({ punch: [], kick: [], special: [] })
  const actionIndexRef = useRef<{ punch: number; kick: number; special: number }>({ punch: 0, kick: 0, special: 0 })
  const rootMotionRef = useRef<{ active: boolean; startWorld: THREE.Vector3; startLocal: THREE.Vector3 }>(
    { active: false, startWorld: new THREE.Vector3(), startLocal: new THREE.Vector3() }
  )

  // Report available animation names up to parent once
  useEffect(() => {
    if (!onAnimationsLoaded) return
    const listFromClips = (clips || []).map((c) => c?.name).filter(Boolean) as string[]
    const listFromActions = actions ? Object.keys(actions) : []
    const list = (listFromActions.length ? listFromActions : listFromClips)
    // console.log('[ANIM] available', list)
    onAnimationsLoaded(list)
  }, [clips, actions, onAnimationsLoaded])

  // Build punch/kick/special groups for cycling actions on mobile
  useEffect(() => {
    if (!actions) return
    const keys = Object.keys(actions)
    const isPunch = (k: string) => /punch|boxing|jab|hook|upper/i.test(k)
    const isKick = (k: string) => /kick|mma_kick|roundhouse|front\s*kick/i.test(k)
    const isSpecial = (k: string) => /special|magic|ability|skill|attack(?!.*punch)(?!.*kick)/i.test(k)
    actionGroupsRef.current = {
      punch: keys.filter(isPunch),
      kick: keys.filter(isKick),
      special: keys.filter(isSpecial)
    }
  }, [actions])

  // Start with Boxing by default if available, otherwise Idle/Stand
  useEffect(() => {
    if (!actions) return
    const keys = Object.keys(actions)
    const find = (name: string) => keys.find(k => k.toLowerCase().includes(name))
    const startKey = find('boxing') || find('idle') || find('stand') || keys[0]
    if (startKey) {
      mixer.stopAllAction()
      actions[startKey]?.reset().fadeIn(0.2).play()
      currentActionRef.current = startKey
      lastMoveStateRef.current = 'idle'
    }
  }, [actions, mixer])

  // Removed internal key-driven animation switcher to avoid conflicts with PlayerController

  // Respond to explicit or internal animation requests
  useEffect(() => {
    if (!actions || !mixer) return
    const target = requestedAnimation
    if (!target) return
    const keys = Object.keys(actions)
    if (!keys.includes(target)) return
    if (currentActionRef.current === target) return
    mixer.stopAllAction()
    keys.forEach((k) => actions[k]?.reset().setEffectiveWeight(k === target ? 1 : 0))
    actions[target]?.setEffectiveTimeScale(1).fadeIn(0.15).play()
    currentActionRef.current = target
    // console.log('[ANIM] switched ->', target)
  }, [requestedAnimation, actions, mixer])

  function setMoveAnimation(state: 'idle' | 'walk' | 'run', variant?: 'forward' | 'backward' | 'turnLeft' | 'turnRight' | null) {
    if (!actions) return
    // Do not interrupt active action clips
    if (actionLockRef.current.locked) return
    // Track last state but don't short-circuit on it; variant may change key within same state
    if (lastMoveStateRef.current !== state) lastMoveStateRef.current = state
    const keys = Object.keys(actions)
    const findWalkForward = () => {
      const candidates = keys.filter((k) => {
        const n = k.toLowerCase()
        if (!/(^|[^a-z])walk(?:ing)?([^a-z]|$)/i.test(n)) return false // true word boundary 'walk'
        if (/(back|backward|turn|run)/i.test(n)) return false // exclude non-forward
        if (/catwalk/i.test(n)) return false // exclude 'catwalk'
        return true
      })
      // Prefer the shortest descriptive name (often just 'Walk')
      return candidates.sort((a, b) => a.length - b.length)[0]
    }
    const findByPatterns = (patterns: (string|RegExp)[]) => {
      for (const p of patterns) {
        const hit = keys.find(k => typeof p === 'string' ? k.toLowerCase().includes(p) : p.test(k))
        if (hit) return hit
      }
      return undefined
    }
    let key: string | undefined
    if (state === 'idle') key = findByPatterns([/boxing/i, /\bidle\b/i, /\bstand\b/i])
    else if (state === 'walk') {
      // Always use the forward walk clip for any walk variant (forward/back/turn)
      key = findWalkForward()
      // Fallbacks if strict walk not found
      key = key || findByPatterns([/locomotion/i, /moving/i, /\bwalk\b/i])
    } else if (state === 'run') {
      if (variant === 'backward') key = findByPatterns([/\brun(?:ning)?\s*back\b/i, /\bbackward(?:s)?\b/i])
      if (!key && (variant === 'forward' || !variant)) key = findByPatterns([/\brunning\b(?!.*back)/i, /\brun\b(?!.*back)/i, /run\s*forward/i])
      // Avoid falling back to walk for run; prefer staying on running family
    }
    if (!key) return
    if (currentActionRef.current === key) return
    // Blend to state clip
    mixer.stopAllAction()
    actions[key]?.reset().fadeIn(0.15).play()
    currentActionRef.current = key
    if (state === 'run') actions[key]?.setEffectiveTimeScale(1.2)
    if (state === 'walk') actions[key]?.setEffectiveTimeScale(1.0)
    if (state === 'idle') actions[key]?.setEffectiveTimeScale(1.0)
  }

  function playOneShotAction(nameHints: string[]) {
    if (!actions || !mixer) return
    if (actionLockRef.current.locked) return
    const keys = Object.keys(actions)
    const find = (hint: string) => keys.find(k => k.toLowerCase().includes(hint))
    const key = nameHints.map(find).find(Boolean)
    if (!key) return
    // Fade out current move and play one-shot
    mixer.stopAllAction()
    const action = actions[key]
    if (!action) return
    action.reset()
    action.setLoop(THREE.LoopOnce, 1)
    action.clampWhenFinished = true
    action.fadeIn(0.05).play()
    actionLockRef.current = { locked: true, type: 'oneshot' }
    const handler = () => {
      actionLockRef.current = { locked: false }
      setMoveAnimation(lastMoveStateRef.current)
      action.getMixer().removeEventListener('finished', handler)
    }
    action.getMixer().addEventListener('finished', handler)
  }

  function playLoopingAction(nameHints: string[]) {
    if (!actions || !mixer) return
    if (actionLockRef.current.locked) return
    const keys = Object.keys(actions)
    const find = (hint: string) => keys.find(k => k.toLowerCase().includes(hint))
    const key = nameHints.map(find).find(Boolean)
    if (!key) return
    mixer.stopAllAction()
    const action = actions[key]
    if (!action) return
    action.reset()
    action.setLoop(THREE.LoopRepeat, Infinity)
    action.clampWhenFinished = false
    action.fadeIn(0.05).play()
    currentActionRef.current = key
    actionLockRef.current = { locked: true, type: 'block' }
  }

  function endLoopingAction() {
    if (!mixer) return
    if (actionLockRef.current.type !== 'block') return
    mixer.stopAllAction()
    actionLockRef.current = { locked: false }
    setMoveAnimation(lastMoveStateRef.current)
  }

  function playExactOnce(key: string) {
    if (!actions || !mixer || !key) return
    // Root-motion capture start
    try {
      if (meshRef.current) {
        scene.getWorldPosition(rootMotionRef.current.startWorld)
        rootMotionRef.current.startLocal.copy(scene.position)
        rootMotionRef.current.active = true
      }
    } catch {}
    mixer.stopAllAction()
    const action = actions[key]
    if (!action) return
    action.reset()
    action.setLoop(THREE.LoopOnce, 1)
    action.clampWhenFinished = true
    action.fadeIn(0.05).play()
    actionLockRef.current = { locked: true, type: 'oneshot' }
    const handler = () => {
      // On finish, apply root motion delta to parent and reset child local
      try {
        if (meshRef.current) {
          const endWorld = new THREE.Vector3()
          scene.getWorldPosition(endWorld)
          const delta = endWorld.sub(rootMotionRef.current.startWorld)
          meshRef.current.position.add(delta)
          scene.position.copy(rootMotionRef.current.startLocal)
        }
      } catch {}
      rootMotionRef.current.active = false
      actionLockRef.current = { locked: false }
      setMoveAnimation(lastMoveStateRef.current)
      action.getMixer().removeEventListener('finished', handler)
    }
    action.getMixer().addEventListener('finished', handler)
  }

  function doCycledAction(kind: 'punch' | 'kick' | 'special') {
    const group = actionGroupsRef.current[kind]
    if (!group || group.length === 0) return
    const idx = actionIndexRef.current[kind] % group.length
    const key = group[idx]
    actionIndexRef.current[kind] = (idx + 1) % group.length
    playExactOnce(key)
  }

  // Expose minimal animation control hooks to external controllers (e.g., mobile joystick)
  useEffect(() => {
    const tgt = meshRef.current as any
    if (!tgt) return
    tgt.userData = tgt.userData || {}
    tgt.userData.setMoveState = (state: 'idle' | 'walk' | 'run') => {
      setMoveAnimation(state)
    }
    tgt.userData.setMoveVariant = (variant: 'forward' | 'backward' | 'turnLeft' | 'turnRight' | null) => {
      setMoveAnimation(lastMoveStateRef.current, variant)
    }
    tgt.userData.doMobileAction = (kind: 'punch' | 'kick' | 'special' | 'jump') => {
      if (kind === 'jump') {
        playOneShotAction(['standing jump', 'stand jump', 'idle jump', 'jump in place', 'vertical jump', 'jump'])
      } else {
        // Cycle punch/kick/special
        const group = ((): string[] => {
          const keys = actions ? Object.keys(actions) : []
          if (kind === 'punch') return keys.filter(k => /punch|boxing|jab|hook|upper/i.test(k))
          if (kind === 'kick') return keys.filter(k => /kick|mma_kick|roundhouse|front\s*kick/i.test(k))
          return keys.filter(k => /special|magic|ability|skill|attack(?!.*punch)(?!.*kick)/i.test(k))
        })()
        if (group.length === 0) return
        const idxKey = `__idx_${kind}`
        ;(tgt.userData as any)[idxKey] = ((tgt.userData as any)[idxKey] || 0) % group.length
        const key = group[(tgt.userData as any)[idxKey]]
        ;(tgt.userData as any)[idxKey] = ((tgt.userData as any)[idxKey] + 1) % group.length
        playExactOnce(key)
      }
    }
  }, [meshRef.current])

  // Deep diagnostic logging without mutating the scene
  useEffect(() => {
    if (!scene) return

    const box = new THREE.Box3().setFromObject(scene)
    const size = new THREE.Vector3()
    const center = new THREE.Vector3()
    box.getSize(size)
    box.getCenter(center)

    console.groupCollapsed(`[MODEL] ${actualPath}`)
    console.log('children:', scene.children.length)
    console.log(`bbox.size=(${size.x.toFixed(2)},${size.y.toFixed(2)},${size.z.toFixed(2)}) center=(${center.x.toFixed(2)},${center.y.toFixed(2)},${center.z.toFixed(2)})`)

    let meshCount = 0
    scene.traverse((obj: any) => {
      if (obj?.isMesh) {
        meshCount += 1
        const geometry = obj.geometry
        const attrs = geometry?.attributes || {}
        const indexCount = geometry?.index?.count || 0
        const vertexCount = attrs?.position?.count || 0
        const triCount = indexCount ? indexCount / 3 : Math.floor(vertexCount / 3)

        console.groupCollapsed(`[MESH] ${obj.name || '(unnamed)'} vtx=${vertexCount} tri=${triCount}`)
        console.log(`pos=(${obj.position.x.toFixed(2)},${obj.position.y.toFixed(2)},${obj.position.z.toFixed(2)}) rot=(${obj.rotation.x.toFixed(2)},${obj.rotation.y.toFixed(2)},${obj.rotation.z.toFixed(2)}) scale=(${obj.scale.x.toFixed(2)},${obj.scale.y.toFixed(2)},${obj.scale.z.toFixed(2)}) vis=${obj.visible})`)

        const logMaterial = (mat: any, tag: string) => {
          if (!mat) { console.log(tag, 'material: <none>'); return }
          console.groupCollapsed(`${tag} material`)
          const color = mat.color ? `#${mat.color.getHexString()}` : 'n/a'
          const maps = `maps(map=${!!mat.map}, normal=${!!mat.normalMap}, rough=${!!mat.roughnessMap}, metal=${!!mat.metalnessMap}, emissive=${!!mat.emissiveMap}, ao=${!!mat.aoMap})`
          console.log(`type=${mat.type} name=${mat.name} color=${color} trans=${!!mat.transparent} opacity=${mat.opacity} side=${mat.side} ${maps}`)
          console.groupEnd()
        }

        if (Array.isArray(obj.material)) {
          obj.material.forEach((m: any, i: number) => logMaterial(m, `slot[${i}]`))
        } else {
          logMaterial(obj.material, 'single')
        }
        console.groupEnd()
      }
    })
    console.log('total meshes:', meshCount)
    console.groupEnd()
  }, [scene?.uuid, actualPath])
  
  useEffect(() => {
    if (scene && onLoadingTime) {
      const loadTime = performance.now() - loadStartTime
      onLoadingTime(loadTime)
    }
  }, [scene, loadStartTime, onLoadingTime])
  
  // Analyze model and extract comprehensive stats
  useEffect(() => {
    if (scene && onStatsUpdate) {
      const stats = analyzeModel(scene, animations, materials ? Object.values(materials) : [])
      onStatsUpdate(stats)
    }
  }, [scene, animations, materials, onStatsUpdate])
  
  // Apply wireframe mode to all materials
  useEffect(() => {
    if (scene) {
      scene.traverse((child) => {
        if (child instanceof THREE.Mesh && child.material) {
          if (Array.isArray(child.material)) {
            child.material.forEach(mat => {
              if (mat instanceof THREE.Material && 'wireframe' in mat) {
                (mat as any).wireframe = wireframe
              }
            })
          } else if (child.material instanceof THREE.Material && 'wireframe' in child.material) {
            (child.material as any).wireframe = wireframe
          }
        }
      })
    }
  }, [scene, wireframe])
  
  // Auto-fit model to view
  useEffect(() => {
    if (meshRef.current && bounds) {
      bounds.refresh(meshRef.current).fit()
      // Suggest a controls target 100 units above model center
      try {
        const box = new THREE.Box3().setFromObject(meshRef.current)
        const center = new THREE.Vector3()
        box.getCenter(center)
        const suggested = new THREE.Vector3(center.x, center.y + 100, center.z)
        onSuggestedTarget?.(suggested)
      } catch {}
    }
  }, [bounds, scene])

  // Expose target ref to parent for mobile controls
  useEffect(() => {
    if (onTargetReady) onTargetReady(meshRef as unknown as React.RefObject<THREE.Group>)
  }, [onTargetReady])
  
  // Optional rotation animation
  useFrame((state) => {
    if (meshRef.current) {
      // Subtle breathing animation
      meshRef.current.position.y = Math.sin(state.clock.elapsedTime * 0.5) * 0.1
    }
  })
  
  if (!scene) {
    return null
  }
  
  return (
    <group ref={meshRef}>
      <primitive 
        object={scene} 
        dispose={null}
        scale={[DEFAULTS.model.scale, DEFAULTS.model.scale, DEFAULTS.model.scale]}
        position={[0, 0, 0]}
        rotation={[0, DEFAULTS.model.rotationY, 0]}
      />
      {/* Keyboard controls: WASD to move, arrows to turn, Shift to run */}
      <PlayerController 
        targetRef={meshRef as any}
        onMoveStateChange={(state) => {
          setMoveAnimation(state)
        }}
        onMoveVariantChange={(variant) => setMoveAnimation(lastMoveStateRef.current, variant)}
        onAction={(action) => {
          if (action === 'jump') playOneShotAction(['standing jump', 'stand jump', 'idle jump', 'jump in place', 'vertical jump', 'jump'])
          if (action === 'kick') playOneShotAction(['kick', 'mma_kick'])
          if (action === 'punch') playOneShotAction(['punch', 'boxing', 'melee', 'strike', 'attack'])
          if (action === 'block_start') playLoopingAction(['block', 'guard', 'defend', 'shield'])
          if (action === 'block_end') endLoopingAction()
        }}
      />
      {/* Third person camera that follows the model (disabled on mobile if needed) */}
      {enableThirdPersonCamera && (
        <ThirdPersonCamera
          targetRef={meshRef as any}
          distance={DEFAULTS.camera.distance}
          height={DEFAULTS.camera.height}
          lookHeight={DEFAULTS.camera.lookHeight}
          smooth={DEFAULTS.camera.smooth}
        />
      )}
    </group>
  )
}

// Comprehensive model analysis function
function analyzeModel(scene: THREE.Group, animations?: THREE.AnimationClip[], materials?: THREE.Material[]) {
  let totalVertices = 0
  let totalTriangles = 0
  let totalNodes = 0
  let meshCount = 0
  let materialCount = materials?.length || 0
  let textureMemory = 0
  let geometryMemory = 0
  const meshDetails: any[] = []
  
  scene.traverse((child) => {
    totalNodes++
    
    if (child instanceof THREE.Mesh) {
      meshCount++
      const geometry = child.geometry
      
      if (geometry.attributes.position) {
        const vertexCount = geometry.attributes.position.count
        totalVertices += vertexCount
        
        if (geometry.index) {
          totalTriangles += geometry.index.count / 3
        } else {
          totalTriangles += vertexCount / 3
        }
        
        // Calculate memory usage
        const geometrySize = estimateGeometryMemory(geometry)
        geometryMemory += geometrySize
        
        meshDetails.push({
          name: child.name || `Mesh_${meshCount}`,
          vertices: vertexCount,
          triangles: geometry.index ? geometry.index.count / 3 : vertexCount / 3,
          memoryKB: (geometrySize / 1024).toFixed(2)
        })
      }
      
      // Analyze materials and textures
      const material = child.material
      if (material) {
        const textureSize = estimateMaterialTextureMemory(material)
        textureMemory += textureSize
      }
    }
  })
  
  return {
    overview: {
      totalNodes,
      meshCount,
      materialCount,
      animationCount: animations?.length || 0,
      totalVertices: Math.round(totalVertices),
      totalTriangles: Math.round(totalTriangles)
    },

    performance: {
      geometryMemoryMB: (geometryMemory / (1024 * 1024)).toFixed(2),
      textureMemoryMB: (textureMemory / (1024 * 1024)).toFixed(2),
      totalMemoryMB: ((geometryMemory + textureMemory) / (1024 * 1024)).toFixed(2),
      complexity: getComplexityRating(totalTriangles, totalNodes, materialCount)
    },
    meshes: meshDetails.slice(0, 10), // Top 10 most complex meshes
    animations: animations?.map(anim => ({
      name: anim.name,
      duration: anim.duration.toFixed(2),
      tracks: anim.tracks.length
    })) || []
  }
}

function estimateGeometryMemory(geometry: THREE.BufferGeometry): number {
  let size = 0
  
  Object.values(geometry.attributes).forEach(attribute => {
    size += attribute.array.byteLength
  })
  
  if (geometry.index) {
    size += geometry.index.array.byteLength
  }
  
  return size
}

function estimateMaterialTextureMemory(material: any): number {
  let size = 0
  const textures: THREE.Texture[] = []
  
  // Collect all textures from material
  Object.values(material).forEach(value => {
    if (value instanceof THREE.Texture) {
      textures.push(value)
    }
  })
  
  textures.forEach(texture => {
    if (texture.image) {
      const width = texture.image.width || 512
      const height = texture.image.height || 512
      // Estimate 4 bytes per pixel (RGBA)
      size += width * height * 4
    }
  })
  
  return size
}

function getComplexityRating(triangles: number, nodes: number, materials: number): string {
  const score = triangles / 1000 + nodes / 10 + materials * 2
  
  if (score < 10) return 'Low'
  if (score < 50) return 'Medium'
  if (score < 200) return 'High'
  return 'Extreme'
}

// Preload models with error handling
try {
  useGLTF.preload('/models/dr-ultra.gltf')
  useGLTF.preload('/models/crash_bandicoot-ultra.gltf')
} catch (e) {
  console.warn('Model preload failed:', e)
}

// Configure DRACO support globally
if (typeof window !== 'undefined') {
  // This ensures DRACO is available when needed
  import('three/examples/jsm/loaders/DRACOLoader.js').then(({ DRACOLoader }) => {
    const dracoLoader = new DRACOLoader()
    dracoLoader.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/')
  }).catch(() => {
    console.log('DRACO loader not available')
  })
}
