import { Suspense, useState, useEffect, useRef } from 'react'
import type React from 'react'
import * as THREE from 'three'
import { Canvas } from '@react-three/fiber'
import { 
  OrbitControls, 
  Environment, 
  Stats,
  Loader,
  Html
} from '@react-three/drei'
import { EffectComposer, SMAA } from '@react-three/postprocessing'
// Removed Leva to keep controls inside the movable panel
import { Perf } from 'r3f-perf'

import ModelViewer from './components/ModelViewer'
import ModelAnalyzer from './components/ModelAnalyzer'
import PerformanceMonitor, { PerformanceCollector } from './components/PerformanceMonitor'
import OptimizationControls from './components/OptimizationControls'
import ErrorBoundary from './components/ErrorBoundary'
import LoadingMap from './components/LoadingMap'
import ViewControls from './components/ViewControls'
import MobileGameControls from './components/MobileGameControls'
// Using a fixed sidebar again; removed draggable panel

import './App.css'
import { DEFAULTS } from './config'
import type { EnvironmentPreset } from './config'

// Available models
const MODELS = [
  { name: 'Spongebob (High-Pro)', path: '/models/sponge-bob-high-pro.glb', size: '2.3MB' }
]

function App() {
  const [selectedModel, setSelectedModel] = useState(0) // Start with Crash New
  const [modelStats, setModelStats] = useState<any>(null)
  const [loadingTime, setLoadingTime] = useState<number>(0)
  const [performanceMetrics, setPerformanceMetrics] = useState<any>(null)
  const [animNames, setAnimNames] = useState<string[]>([])
  const [requestedAnim, setRequestedAnim] = useState<string | null>(null)
  const online = typeof window !== 'undefined' ? navigator.onLine : true
  const currentModel = MODELS[selectedModel]

  // Local UI state (replaces Leva)
  const [showWireframe, setShowWireframe] = useState(DEFAULTS.rendering.wireframe)
  const [enableShadows, setEnableShadows] = useState(DEFAULTS.rendering.shadows)
  const [environmentPreset, setEnvironmentPreset] = useState<EnvironmentPreset>(DEFAULTS.rendering.environmentPreset)
  const [showPerformance, setShowPerformance] = useState(DEFAULTS.rendering.showPerformance)
  const [showModelInfo, setShowModelInfo] = useState(DEFAULTS.rendering.showModelInfo)
  const [autoRotate, setAutoRotate] = useState(DEFAULTS.rendering.autoRotate)
  const [isMobile, setIsMobile] = useState<boolean>(() => typeof window !== 'undefined' && (/Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth <= 768))
  const [targetRef, setTargetRef] = useState<React.RefObject<THREE.Object3D> | null>(null)
  const orbitRef = useRef<any>(null)

  // Track mobile state on resize
  useEffect(() => {
    const check = () => {
      const mobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent) || window.innerWidth <= 768
      setIsMobile(mobile)
    }
    check()
    window.addEventListener('resize', check)
    return () => window.removeEventListener('resize', check)
  }, [])

  // Honor mobile "Center" requests
  useEffect(() => {
    const id = setInterval(() => {
      const obj = targetRef?.current as any
      const controls = orbitRef.current
      const req = obj?.userData?.requestCenterOnTarget
      if (obj && controls && req) {
        controls.target.set(req.x, req.y, req.z)
        controls.update?.()
        delete obj.userData.requestCenterOnTarget
      }
    }, 200)
    return () => clearInterval(id)
  }, [targetRef])

  return (
    <div className="app">
      <div className="canvas-container">
        <Canvas
          shadows={enableShadows}
          camera={{ position: [0, 200, 1000.25], fov: 75, near: 0.1, far: 10000 }}
          gl={{ 
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance',
            logarithmicDepthBuffer: !isMobile
          }}
          dpr={isMobile ? 1 : [1, 2]}
          performance={{ min: 0.5 }}
          style={{ 
            width: '100%', 
            height: '100%', 
            display: 'block' 
          }}
        >
          {showPerformance && (
            <>
              <Perf position="top-left" />
              <Stats showPanel={0} className="stats" />
            </>
          )}
          
          {/* Diagnostic lighting */}
          {online && !isMobile && (
            <Environment preset={environmentPreset} blur={0.5} />
          )}
          <ambientLight intensity={0.5} />
          <directionalLight
            position={[10, 10, 5]}
            intensity={1.2}
            castShadow={enableShadows}
            shadow-mapSize={2048}
          />
          <hemisphereLight color={0xffffff} groundColor={0x444444} intensity={0.4} />
          
          <ErrorBoundary>
            <Suspense fallback={
              <Html center>
                <div className="loading">
                  <div className="spinner"></div>
                  <p>Loading {currentModel.name}...</p>
                </div>
              </Html>
            }>
              <LoadingMap scale={0.5} extent={2000} />
              
              <ModelViewer 
                modelPath={currentModel.path}
                wireframe={showWireframe}
                onStatsUpdate={setModelStats}
                onLoadingTime={setLoadingTime}
                onAnimationsLoaded={setAnimNames}
                requestedAnimation={requestedAnim}
                onTargetReady={(ref) => setTargetRef(ref as unknown as React.RefObject<THREE.Object3D>)}
                enableThirdPersonCamera={false}
              />
              
              <PerformanceCollector onMetricsUpdate={setPerformanceMetrics} />
            </Suspense>
          </ErrorBoundary>
          
          <OrbitControls 
            ref={orbitRef}
            makeDefault
            autoRotate={autoRotate}
            autoRotateSpeed={0.5}
            enablePan={!isMobile}
            enableZoom={true}
            enableRotate={!isMobile}
            enableDamping={true}
            dampingFactor={0.1}
            zoomSpeed={1.25}
            minPolarAngle={0.05}
            maxPolarAngle={Math.PI / 2 - 0.05}
            minDistance={0.5}
            maxDistance={2000}
          />
          
          {!isMobile && (
            <EffectComposer>
              <SMAA />
            </EffectComposer>
          )}
        </Canvas>
        
        {/* Mobile and Desktop View Controls - outside Canvas */}
        <ViewControls 
          showZoomControls={true}
          showMobileControls={!isMobile}
          minDistance={1}
          maxDistance={200}
          zoomStep={5}
        />

        {/* Mobile controls outside Canvas for consistent bottom-left placement */}
        {isMobile && (
          <MobileGameControls 
            target={targetRef as any}
            moveSpeed={60}
            mobileOnly={true}
            actionLabel="A"
          />
        )}
        
        <Loader />
      </div>
      
      <div className="sidebar">
        <div className="panel">
          <div className="section-title">🎮 Model Selection</div>
          <div style={{ marginBottom: '16px' }}>
            <select
              value={selectedModel}
              onChange={(e) => {
                setSelectedModel(Number(e.target.value))
                setModelStats(null) // Reset stats when changing models
                setAnimNames([]) // Reset animations
                setRequestedAnim(null)
              }}
              style={{
                width: '100%',
                padding: '8px',
                background: '#333',
                color: '#fff',
                border: '1px solid #555',
                borderRadius: '4px',
                fontSize: '14px'
              }}
            >
              {MODELS.map((model, index) => (
                <option key={index} value={index}>
                  {model.name} ({model.size})
                </option>
              ))}
            </select>
          </div>
        </div>
        
        <div className="panel">
          <div className="section-title">⚙️ Rendering</div>
          <div style={{ display: 'grid', gap: 8 }}>
            <label><input type="checkbox" checked={showWireframe} onChange={e => setShowWireframe(e.target.checked)} /> Wireframe</label>
            <label><input type="checkbox" checked={enableShadows} onChange={e => setEnableShadows(e.target.checked)} /> Shadows</label>
            <label><input type="checkbox" checked={autoRotate} onChange={e => setAutoRotate(e.target.checked)} /> Auto-rotate</label>
            <label><input type="checkbox" checked={showPerformance} onChange={e => setShowPerformance(e.target.checked)} /> Show Performance</label>
            <label><input type="checkbox" checked={showModelInfo} onChange={e => setShowModelInfo(e.target.checked)} /> Show Model Info</label>
            <label>Env:&nbsp;
              <select value={environmentPreset} onChange={e => setEnvironmentPreset(e.target.value as any)}>
                <option value="city">city</option>
                <option value="dawn">dawn</option>
                <option value="night">night</option>
                <option value="park">park</option>
                <option value="studio">studio</option>
                <option value="sunset">sunset</option>
                <option value="warehouse">warehouse</option>
              </select>
            </label>
          </div>
        </div>
        {showModelInfo && modelStats && (
          <ModelAnalyzer 
            modelStats={modelStats} 
            loadingTime={loadingTime}
            modelName={currentModel.name}
            useCompression={false}
          />
        )}
        
        <PerformanceMonitor metrics={performanceMetrics} />
        
        {/* Animation picker (categorized for clarity) */}
        {animNames.length > 0 && (() => {
          const byCategory: Record<string, string[]> = {
            Walk: [],
            Run: [],
            Turn: [],
            Jump: [],
            Fight: [],
            Other: []
          }
          const isMatch = (name: string, patterns: (string|RegExp)[]) =>
            patterns.some(p => typeof p === 'string' ? name.toLowerCase().includes(p) : p.test(name))

          for (const name of animNames) {
            const lower = name.toLowerCase()
            if (isMatch(lower, ['walk', 'locomotion', /stride/i])) byCategory.Walk.push(name)
            else if (isMatch(lower, ['run', 'sprint'])) byCategory.Run.push(name)
            else if (isMatch(lower, ['turn', 'rotate', 'pivot'])) byCategory.Turn.push(name)
            else if (isMatch(lower, ['jump', 'hop'])) byCategory.Jump.push(name)
            else if (isMatch(lower, ['punch', 'kick', 'attack', 'melee', 'boxing', 'mma', 'fight'])) byCategory.Fight.push(name)
            else byCategory.Other.push(name)
          }

          const order: Array<keyof typeof byCategory> = ['Walk','Run','Turn','Fight','Jump','Other']
          return (
            <div className="panel">
              <div className="section-title">🎬 Animations</div>
              <div style={{ maxHeight: 360, overflow: 'auto', paddingRight: 8, display: 'grid', gap: 12 }}>
                {order.map(cat => byCategory[cat].length > 0 && (
                  <div key={cat}>
                    <div style={{ fontWeight: 600, marginBottom: 6 }}>{cat}</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {byCategory[cat].sort((a,b)=>a.localeCompare(b)).map((name) => (
                        <button
                          key={name}
                          onClick={() => setRequestedAnim(name)}
                          style={{
                            padding: '6px 10px',
                            background: requestedAnim === name ? '#535bf2' : 'transparent',
                            color: '#fff',
                            border: '1px solid #333',
                            borderRadius: 6,
                            cursor: 'pointer'
                          }}
                        >
                          {name}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )
        })()}
        
        <OptimizationControls 
          modelPath={currentModel.path}
          onOptimized={(optimizedPath) => {
            console.log('Model optimized:', optimizedPath)
          }}
        />
      </div>
    </div>
  )
}

export default App