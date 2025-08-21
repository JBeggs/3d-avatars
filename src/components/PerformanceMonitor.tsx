import { useState, useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'

interface PerformanceMetrics {
  fps: number
  frameTime: number
  memoryMB: number
  drawCalls: number
  triangles: number
  geometries: number
  textures: number
}

// This component goes inside the Canvas to collect metrics
export function PerformanceCollector({ onMetricsUpdate }: { onMetricsUpdate: (metrics: PerformanceMetrics) => void }) {
  const frameCount = useRef(0)
  const lastTime = useRef(performance.now())
  
  useFrame((state) => {
    frameCount.current++
    const now = performance.now()
    const deltaTime = now - lastTime.current
    
    // Update every 30 frames for smooth updates
    if (frameCount.current % 30 === 0) {
      const fps = Math.round(1000 / (deltaTime / 30))
      const frameTime = deltaTime / 30
      
      // Get Three.js renderer info
      const renderer = state.gl
      const info = renderer.info
      
      const metrics: PerformanceMetrics = {
        fps: fps,
        frameTime: Math.round(frameTime * 100) / 100,
        memoryMB: getMemoryUsage(),
        drawCalls: info.render.calls,
        triangles: info.render.triangles,
        geometries: info.memory.geometries,
        textures: info.memory.textures
      }
      
      onMetricsUpdate(metrics)
      lastTime.current = now
    }
  })
  
  return null // This component doesn't render anything
}

interface PerformanceMonitorProps {
  metrics?: PerformanceMetrics | null
}

export default function PerformanceMonitor({ metrics }: PerformanceMonitorProps) {
  const [history, setHistory] = useState<number[]>([])
  const fpsHistory = useRef<number[]>([])
  
  // Update history when new metrics arrive
  useEffect(() => {
    if (metrics) {
      fpsHistory.current.push(metrics.fps)
      if (fpsHistory.current.length > 60) {
        fpsHistory.current.shift()
      }
      setHistory([...fpsHistory.current])
    }
  }, [metrics])
  
  // Use default values if no metrics yet
  const currentMetrics = metrics || {
    fps: 0,
    frameTime: 0,
    memoryMB: 0,
    drawCalls: 0,
    triangles: 0,
    geometries: 0,
    textures: 0
  }
  
  const getPerformanceRating = (fps: number): { rating: string; color: string } => {
    if (fps >= 55) return { rating: 'Excellent', color: '#4CAF50' }
    if (fps >= 45) return { rating: 'Good', color: '#8BC34A' }
    if (fps >= 30) return { rating: 'Fair', color: '#FFC107' }
    if (fps >= 20) return { rating: 'Poor', color: '#FF9800' }
    return { rating: 'Critical', color: '#F44336' }
  }
  
  const performanceRating = getPerformanceRating(currentMetrics.fps)
  
  // Log compact numeric values instead of an object (avoids "Object" in some logs)
  console.debug(
    `[PERF] fps=${currentMetrics.fps} ft=${currentMetrics.frameTime}ms mem=${currentMetrics.memoryMB}MB ` +
      `dc=${currentMetrics.drawCalls} tri=${currentMetrics.triangles} geo=${currentMetrics.geometries} tex=${currentMetrics.textures}`
  )

  return (
    <div className="panel">
      <div className="section-title">⚡ Performance Monitor</div>
      <div className="performance-monitor">
        <div className="primary-metric">
          <div className="fps-display" style={{ color: performanceRating.color }}>
            <span className="fps-value">{currentMetrics.fps}</span>
            <span className="fps-label">FPS</span>
          </div>
          <div className="performance-rating">
            <span 
              className="rating-badge"
              style={{ backgroundColor: performanceRating.color }}
            >
              {performanceRating.rating}
            </span>
          </div>
        </div>
        
        {history.length > 1 && (
          <div className="fps-chart">
            <FPSSparkline data={history} />
          </div>
        )}
        
        <div className="metrics-detailed">
          <div className="metric-row">
            <span>Frame Time:</span>
            <span className="metric-value">{currentMetrics.frameTime}ms</span>
          </div>
          <div className="metric-row">
            <span>Memory:</span>
            <span className="metric-value">{currentMetrics.memoryMB}MB</span>
          </div>
          <div className="metric-row">
            <span>Draw Calls:</span>
            <span className="metric-value">{currentMetrics.drawCalls}</span>
          </div>
          <div className="metric-row">
            <span>Triangles:</span>
            <span className="metric-value">{currentMetrics.triangles.toLocaleString()}</span>
          </div>
          <div className="metric-row">
            <span>Geometries:</span>
            <span className="metric-value">{currentMetrics.geometries}</span>
          </div>
          <div className="metric-row">
            <span>Textures:</span>
            <span className="metric-value">{currentMetrics.textures}</span>
          </div>
        </div>
        
        <PerformanceAlerts metrics={currentMetrics} />
      </div>
    </div>
  )
}

function FPSSparkline({ data }: { data: number[] }) {
  const width = 200
  const height = 40
  const maxFPS = Math.max(60, Math.max(...data))
  const minFPS = Math.min(0, Math.min(...data))
  
  const points = data.map((fps, i) => {
    const x = (i / (data.length - 1)) * width
    const y = height - ((fps - minFPS) / (maxFPS - minFPS)) * height
    return `${x},${y}`
  }).join(' ')
  
  return (
    <div className="sparkline-container">
      <svg width={width} height={height} className="sparkline">
        <polyline
          points={points}
          fill="none"
          stroke="#4CAF50"
          strokeWidth="1.5"
        />
        <line
          x1="0"
          y1={height - ((60 - minFPS) / (maxFPS - minFPS)) * height}
          x2={width}
          y2={height - ((60 - minFPS) / (maxFPS - minFPS)) * height}
          stroke="#333"
          strokeWidth="1"
          strokeDasharray="2,2"
          opacity="0.5"
        />
      </svg>
      <div className="sparkline-labels">
        <span>{maxFPS} FPS</span>
        <span>{minFPS} FPS</span>
      </div>
    </div>
  )
}

function PerformanceAlerts({ metrics }: { metrics: PerformanceMetrics }) {
  const alerts = []
  
  if (metrics.fps < 30) {
    alerts.push({
      type: 'warning',
      message: 'Low frame rate detected - consider reducing model complexity'
    })
  }
  
  if (metrics.memoryMB > 200) {
    alerts.push({
      type: 'warning', 
      message: 'High memory usage - check for texture/geometry leaks'
    })
  }
  
  if (metrics.drawCalls > 100) {
    alerts.push({
      type: 'info',
      message: 'High draw calls - consider batching meshes'
    })
  }
  
  if (metrics.triangles > 500000) {
    alerts.push({
      type: 'warning',
      message: 'Very high triangle count - implement LOD system'
    })
  }
  
  if (alerts.length === 0) {
    alerts.push({
      type: 'success',
      message: 'Performance looks good! 🎉'
    })
  }
  
  return (
    <div className="performance-alerts">
      {alerts.map((alert, idx) => (
        <div key={idx} className={`alert alert-${alert.type}`}>
          <span className="alert-icon">
            {alert.type === 'warning' && '⚠️'}
            {alert.type === 'info' && 'ℹ️'}
            {alert.type === 'success' && '✅'}
          </span>
          <span className="alert-message">{alert.message}</span>
        </div>
      ))}
    </div>
  )
}

// Memory usage estimation (browser-specific)
function getMemoryUsage(): number {
  if ('memory' in performance && (performance as any).memory) {
    const mem = (performance as any).memory
    return Math.round(mem.usedJSHeapSize / (1024 * 1024))
  }
  return 0 // Not available in all browsers
}