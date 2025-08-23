import { Suspense, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { 
  OrbitControls, 
  Environment, 
  ContactShadows,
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
  

  return (
    <div className="app">
      <div className="canvas-container">
        <Canvas
          shadows={enableShadows}
          camera={{ position: [5, 5, 5], fov: 75 }}
          gl={{ 
            antialias: true,
            alpha: true,
            powerPreference: 'high-performance'
          }}
          dpr={[1, 2]}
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
          {online && (
            <Environment preset={environmentPreset} background blur={0.5} />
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
              <LoadingMap scale={25} />
              
              <ModelViewer 
                modelPath={currentModel.path}
                wireframe={showWireframe}
                onStatsUpdate={setModelStats}
                onLoadingTime={setLoadingTime}
                onAnimationsLoaded={setAnimNames}
                requestedAnimation={requestedAnim}
              />
              
              <PerformanceCollector onMetricsUpdate={setPerformanceMetrics} />
            </Suspense>
          </ErrorBoundary>
          
          {enableShadows && <ContactShadows opacity={0.4} scale={10} blur={1} far={10} resolution={256} color="#000000" />}
          
          <OrbitControls 
            autoRotate={autoRotate}
            autoRotateSpeed={0.5}
            enablePan={true}
            enableZoom={true}
            enableRotate={true}
            enableDamping={true}
            dampingFactor={0.1}
            touches={{
              ONE: 2, // ROTATE
              TWO: 0  // DOLLY (zoom)
            }}
            minDistance={1}
            maxDistance={200}
          />
          
          <EffectComposer>
            <SMAA />
          </EffectComposer>
        </Canvas>
        
        {/* Mobile and Desktop View Controls - outside Canvas */}
        <ViewControls 
          showZoomControls={true}
          showMobileControls={true}
          minDistance={1}
          maxDistance={200}
          zoomStep={5}
        />
        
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
        
        {/* Animation picker (grouped by variants under base headings) */}
        {animNames.length > 0 && (() => {
          const groups: Record<string, string[]> = {}
          const baseOf = (n: string) => {
            // Strip trailing numeric or roman numeral variants (e.g., "Turn Left 2" / "Turn Left III")
            const withoutParens = n.replace(/\s*\([^)]*\)$/, '')
            const trimmed = withoutParens.replace(/\s+(?:[0-9]+|I{1,3}|IV|V|VI{0,3}|IX|X)$/i, '')
            return trimmed.trim()
          }
          for (const name of animNames) {
            const b = baseOf(name)
            if (!groups[b]) groups[b] = []
            groups[b].push(name)
          }
          const entries = Object.entries(groups).sort((a,b) => a[0].localeCompare(b[0]))
          return (
            <div className="panel">
              <div className="section-title">🎬 Animations</div>
              <div style={{ maxHeight: 320, overflow: 'auto', paddingRight: 8 }}>
                {entries.map(([base, variants]) => (
                  <div key={base} style={{ marginBottom: 10 }}>
                    <div style={{ fontWeight: 600, marginBottom: 6 }}>{base}</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {variants.sort((a,b)=>a.localeCompare(b)).map((name) => (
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