import { useState } from 'react'

interface OptimizationControlsProps {
  modelPath: string
  onOptimized: (optimizedPath: string) => void
}

export default function OptimizationControls({ 
  modelPath, 
  onOptimized 
}: OptimizationControlsProps) {
  const [isOptimizing, setIsOptimizing] = useState(false)
  const [optimizationResults, setOptimizationResults] = useState<any>(null)
  
  const optimizationOptions = [
    {
      id: 'draco',
      name: 'Draco Compression',
      description: 'Compress geometry data (60-80% size reduction)',
      enabled: true,
      level: 7 // 0-10 compression level
    },
    {
      id: 'meshopt',
      name: 'Mesh Optimization',
      description: 'Optimize vertex cache and overdraw',
      enabled: true
    },
    {
      id: 'quantize',
      name: 'Vertex Quantization',
      description: 'Reduce precision of vertex attributes',
      enabled: false,
      bits: 14 // precision bits
    },
    {
      id: 'textures',
      name: 'Texture Optimization',
      description: 'Compress and resize textures',
      enabled: true,
      format: 'webp', // webp, ktx2, basis
      maxSize: 1024
    }
  ]
  
  const [options, setOptions] = useState(optimizationOptions)
  
  const updateOption = (id: string, field: string, value: any) => {
    setOptions(prev => prev.map(opt => 
      opt.id === id ? { ...opt, [field]: value } : opt
    ))
  }
  
  const runOptimization = async () => {
    setIsOptimizing(true)
    
    try {
      // In a real implementation, this would call a server endpoint or worker
      // that uses gltf-pipeline, meshoptimizer, or similar tools
      const mockResults = await simulateOptimization(modelPath, options)
      setOptimizationResults(mockResults)
      onOptimized(mockResults.outputPath)
    } catch (error) {
      console.error('Optimization failed:', error)
    } finally {
      setIsOptimizing(false)
    }
  }
  
  return (
    <div className="panel">
      <div className="section-title">🔧 Optimization Controls</div>
      
      <div className="optimization-options">
        {options.map(option => (
          <div key={option.id} className="optimization-option">
            <div className="option-header">
              <label className="option-toggle">
                <input
                  type="checkbox"
                  checked={option.enabled}
                  onChange={(e) => updateOption(option.id, 'enabled', e.target.checked)}
                />
                <span className="toggle-slider"></span>
              </label>
              <div className="option-info">
                <div className="option-name">{option.name}</div>
                <p>{option.description}</p>
              </div>
            </div>
            
            {option.enabled && (
              <div className="option-settings">
                {option.id === 'draco' && (
                  <div className="setting">
                    <label>Compression Level: {option.level}</label>
                    <input
                      type="range"
                      min="0"
                      max="10"
                      value={option.level}
                      onChange={(e) => updateOption(option.id, 'level', parseInt(e.target.value))}
                    />
                  </div>
                )}
                
                {option.id === 'quantize' && (
                  <div className="setting">
                    <label>Precision Bits: {option.bits}</label>
                    <input
                      type="range"
                      min="8"
                      max="16"
                      value={option.bits}
                      onChange={(e) => updateOption(option.id, 'bits', parseInt(e.target.value))}
                    />
                  </div>
                )}
                
                {option.id === 'textures' && (
                  <div className="settings-group">
                    <div className="setting">
                      <label>Format:</label>
                      <select
                        value={option.format}
                        onChange={(e) => updateOption(option.id, 'format', e.target.value)}
                      >
                        <option value="webp">WebP</option>
                        <option value="ktx2">KTX2</option>
                        <option value="basis">Basis Universal</option>
                      </select>
                    </div>
                    <div className="setting">
                      <label>Max Size: {option.maxSize}px</label>
                      <input
                        type="range"
                        min="256"
                        max="2048"
                        step="256"
                        value={option.maxSize}
                        onChange={(e) => updateOption(option.id, 'maxSize', parseInt(e.target.value))}
                      />
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ))}
      </div>
      
      <button 
        className="optimize-button"
        onClick={runOptimization}
        disabled={isOptimizing || !options.some(opt => opt.enabled)}
      >
        {isOptimizing ? (
          <>
            <div className="spinner-small"></div>
            Optimizing...
          </>
        ) : (
          <>
            🚀 Run Optimization
          </>
        )}
      </button>
      
      {optimizationResults && (
        <OptimizationResults results={optimizationResults} />
      )}
      
      <div className="optimization-tips">
        <div className="subsection-title">💡 Pro Tips</div>
        <ul>
          <li><strong>Draco:</strong> Best for geometry-heavy models</li>
          <li><strong>Mesh Opt:</strong> Improves GPU rendering performance</li>
          <li><strong>Quantization:</strong> Use with caution - may affect quality</li>
          <li><strong>Textures:</strong> WebP offers good compression with quality</li>
        </ul>
      </div>
    </div>
  )
}

function OptimizationResults({ results }: { results: any }) {
  const savings = ((results.originalSize - results.optimizedSize) / results.originalSize * 100).toFixed(1)
  
  return (
    <div className="optimization-results">
      <div className="subsection-title">✨ Optimization Results</div>
      <div className="results-summary">
        <div className="size-comparison">
          <div className="size-item">
            <span className="size-label">Original:</span>
            <span className="size-value">{(results.originalSize / (1024 * 1024)).toFixed(2)} MB</span>
          </div>
          <div className="size-arrow">→</div>
          <div className="size-item">
            <span className="size-label">Optimized:</span>
            <span className="size-value">{(results.optimizedSize / (1024 * 1024)).toFixed(2)} MB</span>
          </div>
        </div>
        <div className="savings-badge">
          <span className="savings-value">{savings}% smaller</span>
        </div>
      </div>
      
      <div className="optimization-breakdown">
        <div className="small-title">Breakdown:</div>
        {results.optimizations.map((opt: any, idx: number) => (
          <div key={idx} className="optimization-item">
            <span className="opt-name">{opt.name}</span>
            <span className="opt-savings">{opt.savings}%</span>
          </div>
        ))}
      </div>
      
      <div className="optimization-actions">
        <button className="download-btn">
          💾 Download Optimized
        </button>
        <button className="compare-btn">
          🔍 Compare Models
        </button>
      </div>
    </div>
  )
}

// Mock optimization function - in production, this would use real optimization tools
async function simulateOptimization(modelPath: string, options: any[]): Promise<any> {
  // Simulate processing time
  await new Promise(resolve => setTimeout(resolve, 2000))
  
  const originalSize = 1200000 // 1.2MB
  let optimizedSize = originalSize
  const optimizations: any[] = []
  
  options.forEach(option => {
    if (option.enabled) {
      let savings = 0
      
      switch (option.id) {
        case 'draco':
          savings = 0.65 // 65% compression
          optimizations.push({ name: 'Draco Compression', savings: 65 })
          break
        case 'meshopt':
          savings = 0.15 // 15% optimization
          optimizations.push({ name: 'Mesh Optimization', savings: 15 })
          break
        case 'quantize':
          savings = 0.25 // 25% size reduction
          optimizations.push({ name: 'Vertex Quantization', savings: 25 })
          break
        case 'textures':
          savings = 0.40 // 40% texture compression
          optimizations.push({ name: 'Texture Compression', savings: 40 })
          break
      }
      
      optimizedSize *= (1 - savings)
    }
  })
  
  // Ensure minimum realistic savings
  optimizedSize = Math.max(optimizedSize, originalSize * 0.2)
  
  return {
    originalSize,
    optimizedSize: Math.round(optimizedSize),
    outputPath: modelPath.replace('.gltf', '-optimized.gltf'),
    optimizations,
    processingTime: 2000
  }
}
