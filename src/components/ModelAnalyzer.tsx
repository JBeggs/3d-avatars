import { useState } from 'react'

interface ModelAnalyzerProps {
  modelStats: any
  loadingTime: number
  modelName: string
  useCompression: boolean
}

export default function ModelAnalyzer({ 
  modelStats, 
  loadingTime, 
  modelName, 
  useCompression 
}: ModelAnalyzerProps) {
  const [detailsExpanded, setDetailsExpanded] = useState(false)
  
  // Extra diagnostics: dump stats to console for correlation
  if (modelStats) {
    // Keep logs concise but informative
    console.groupCollapsed('[ANALYZER]', modelName)
    console.log('overview:', modelStats.overview)
    console.log('performance:', modelStats.performance)
    console.log('meshes(top10):', modelStats.meshes)
    console.groupEnd()
  }
  
  if (!modelStats) {
    return (
      <div className="panel">
        <h3>📊 Model Analysis</h3>
        <div className="loading-spinner">Analyzing model...</div>
      </div>
    )
  }
  
  const { overview, performance, meshes, animations } = modelStats
  
  return (
    <div className="panel">
      <div className="section-title">📊 Model Analysis</div>
      <div className="model-info">
        <div className="info-header">
          <strong>{modelName}</strong>
          <span className={`compression-badge ${useCompression ? 'compressed' : 'uncompressed'}`}>
            {useCompression ? 'GZIP' : 'RAW'}
          </span>
        </div>
        
        <div className="metrics-grid">
          <div className="metric">
            <span className="metric-label">Loading Time</span>
            <span className="metric-value">{loadingTime.toFixed(0)}ms</span>
          </div>
          <div className="metric">
            <span className="metric-label">Vertices</span>
            <span className="metric-value">{overview.totalVertices.toLocaleString()}</span>
          </div>
          <div className="metric">
            <span className="metric-label">Triangles</span>
            <span className="metric-value">{overview.totalTriangles.toLocaleString()}</span>
          </div>
          <div className="metric">
            <span className="metric-label">Nodes</span>
            <span className="metric-value">{overview.totalNodes}</span>
          </div>
          <div className="metric">
            <span className="metric-label">Meshes</span>
            <span className="metric-value">{overview.meshCount}</span>
          </div>
          <div className="metric">
            <span className="metric-label">Materials</span>
            <span className="metric-value">{overview.materialCount}</span>
          </div>
        </div>
        
        <div className="performance-section">
          <div className="subsection-title">🚀 Performance Impact</div>
          <div className="performance-grid">
            <div className="perf-item">
              <span>Memory Usage:</span>
              <span className="perf-value">{performance.totalMemoryMB} MB</span>
            </div>
            <div className="perf-item">
              <span>Complexity:</span>
              <span className={`complexity-badge complexity-${performance.complexity.toLowerCase()}`}>
                {performance.complexity}
              </span>
            </div>
            <div className="perf-item">
              <span>Geometry:</span>
              <span>{performance.geometryMemoryMB} MB</span>
            </div>
            <div className="perf-item">
              <span>Textures:</span>
              <span>{performance.textureMemoryMB} MB</span>
            </div>
          </div>
        </div>
        
        {animations.length > 0 && (
          <div className="animations-section">
            <div className="subsection-title">🎬 Animations ({animations.length})</div>
            <div className="animation-list">
              {animations.map((anim: any, idx: number) => (
                <div key={idx} className="animation-item">
                  <span className="anim-name">{anim.name || `Animation ${idx + 1}`}</span>
                  <span className="anim-duration">{anim.duration}s</span>
                  <span className="anim-tracks">{anim.tracks} tracks</span>
                </div>
              ))}
            </div>
          </div>
        )}
        
        <button 
          className="toggle-details"
          onClick={() => setDetailsExpanded(!detailsExpanded)}
        >
          {detailsExpanded ? '▼ Hide' : '▶ Show'} Mesh Details
        </button>
        
        {detailsExpanded && (
          <div className="mesh-details">
            <div className="subsection-title">🔍 Top Meshes</div>
            <div className="mesh-list">
              {meshes.map((mesh: any, idx: number) => (
                <div key={idx} className="mesh-item">
                  <div className="mesh-name">{mesh.name}</div>
                  <div className="mesh-stats">
                    <span>{mesh.vertices.toLocaleString()} vertices</span>
                    <span>{mesh.triangles.toLocaleString()} triangles</span>
                    <span>{mesh.memoryKB} KB</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        <OptimizationRecommendations 
          complexity={performance.complexity}
          triangles={overview.totalTriangles}
          memoryMB={parseFloat(performance.totalMemoryMB)}
        />
      </div>
    </div>
  )
}

function OptimizationRecommendations({ complexity, triangles, memoryMB }: {
  complexity: string
  triangles: number
  memoryMB: number
}) {
  const recommendations = []
  
  if (triangles > 100000) {
    recommendations.push({
      priority: 'high',
      action: 'Mesh Decimation',
      description: `Reduce triangle count by 50-80% (${triangles.toLocaleString()} triangles is excessive)`
    })
  }
  
  if (memoryMB > 50) {
    recommendations.push({
      priority: 'high',
      action: 'Texture Compression',
      description: `${memoryMB.toFixed(1)}MB memory usage - compress textures to WebP/KTX2`
    })
  }
  
  if (complexity === 'Extreme' || complexity === 'High') {
    recommendations.push({
      priority: 'medium',
      action: 'LOD System',
      description: 'Implement Level of Detail for distance-based optimization'
    })
  }
  
  recommendations.push({
    priority: 'low',
    action: 'Draco Compression',
    description: 'Enable Draco compression for 60-80% geometry size reduction'
  })
  
  if (recommendations.length === 0) {
    recommendations.push({
      priority: 'low',
      action: 'Model is Well Optimized',
      description: 'Consider enabling compression for faster loading'
    })
  }
  
  return (
    <div className="recommendations">
      <div className="subsection-title">💡 Optimization Recommendations</div>
      {recommendations.map((rec, idx) => (
        <div key={idx} className={`recommendation priority-${rec.priority}`}>
          <div className="rec-header">
            <span className={`priority-indicator priority-${rec.priority}`}>
              {rec.priority.toUpperCase()}
            </span>
            <strong>{rec.action}</strong>
          </div>
          <div className="rec-description">{rec.description}</div>
        </div>
      ))}
    </div>
  )
}
