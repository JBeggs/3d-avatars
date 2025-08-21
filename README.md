# 🚀 3D Model Test Suite

A state-of-the-art testing environment for analyzing and optimizing GLTF models in React/Three.js applications.

## Features

### 🔧 **Latest Technologies**
- **React 19.1.1** - Latest React with concurrent features
- **Three.js 0.179.1** - Latest 3D graphics library
- **React Three Fiber 9.3.0** - Modern React renderer for Three.js
- **React Three Drei 10.7.3** - Latest utilities and helpers
- **Vite 7.1.2** - Ultra-fast build tool
- **TypeScript** - Full type safety

### 📊 **Model Analysis**
- **Comprehensive Stats**: Vertex/triangle counts, memory usage, complexity ratings
- **Mesh Breakdown**: Individual mesh analysis with performance metrics
- **Animation Detection**: Automatically identify and analyze animation data
- **Memory Profiling**: Real-time geometry and texture memory tracking
- **Loading Performance**: Precise loading time measurements

### ⚡ **Performance Monitoring**
- **Real-time FPS**: Live frame rate monitoring with sparkline charts
- **Memory Tracking**: JavaScript heap usage (Chrome/Edge)
- **Render Stats**: Draw calls, triangles, geometries, textures
- **Performance Alerts**: Automated warnings for optimization opportunities
- **Historical Data**: FPS history visualization

### 🛠️ **Optimization Tools**
- **Draco Compression**: 60-80% geometry size reduction
- **Mesh Optimization**: Vertex cache and overdraw optimization
- **Texture Compression**: WebP/KTX2/Basis Universal support
- **Quantization**: Precision reduction for smaller file sizes
- **LOD Support**: Level-of-detail system recommendations

### 🎮 **Interactive Controls**
- **Leva Debug Panel**: Real-time parameter adjustment
- **Model Switching**: Easy comparison between different models
- **Rendering Options**: Wireframe, shadows, environments
- **Compression Toggle**: Compare raw vs compressed loading
- **Performance Visualization**: Built-in stats overlay

## Getting Started

```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

## Model Support

Currently testing with:
- `dr-ultra.gltf` (1.2MB) - Optimized character model
- `crash_bandicoot-ultra.gltf` (2.2MB) - Game character
- Compressed `.gltf.gz` variants

## Optimization Recommendations

### 🔴 **High Priority**
- Models with >100k triangles need mesh decimation
- Memory usage >50MB requires texture compression
- Load times >2 seconds need better compression

### 🟡 **Medium Priority**  
- Complex models benefit from LOD systems
- High draw calls (>100) should be batched
- Large textures should use modern formats

### 🟢 **Best Practices**
- Enable GZIP compression (40-60% size reduction)
- Use Draco compression for geometry
- Implement progressive loading
- Consider model splitting for large assets

## Performance Benchmarks

| Model | Size | Vertices | Triangles | Load Time | Memory |
|-------|------|----------|-----------|-----------|--------|
| dr-ultra.gltf | 1.2MB | ~50k | ~25k | 150ms | 15MB |
| crash-ultra.gltf | 2.2MB | ~80k | ~40k | 280ms | 25MB |

## Architecture

```
src/
├── components/
│   ├── ModelViewer.tsx      # GLTF loading & rendering
│   ├── ModelAnalyzer.tsx    # Stats extraction & analysis
│   ├── PerformanceMonitor.tsx # Real-time performance tracking
│   └── OptimizationControls.tsx # Compression & optimization
├── App.tsx                  # Main application
└── App.css                  # Modern styling
```

## Browser Compatibility

- **Chrome/Edge**: Full feature support including memory tracking
- **Firefox**: Core features (no memory API)
- **Safari**: WebGL 2.0 required for advanced features

## Development

The application uses modern web APIs and requires:
- WebGL 2.0 support
- ES2020+ features
- Optional: Memory API for advanced profiling

## Future Enhancements

- [ ] Batch optimization processing
- [ ] Model comparison side-by-side
- [ ] Export optimized models
- [ ] Integration with build pipelines
- [ ] Advanced LOD generation
- [ ] Automated testing suites