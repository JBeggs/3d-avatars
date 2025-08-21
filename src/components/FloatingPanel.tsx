import { useEffect, useRef, useState } from 'react'

interface FloatingPanelProps {
  children: React.ReactNode
  defaultPosition?: { x: number; y: number }
  title?: string
}

export default function FloatingPanel({ children, defaultPosition = { x: 16, y: 16 }, title = '3D Model Test Suite' }: FloatingPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null)
  const [pos, setPos] = useState(defaultPosition)
  const [dragging, setDragging] = useState(false)
  const start = useRef<{ x: number; y: number }>({ x: 0, y: 0 })

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragging) return
      setPos(prev => ({ x: prev.x + (e.clientX - start.current.x), y: prev.y + (e.clientY - start.current.y) }))
      start.current = { x: e.clientX, y: e.clientY }
    }
    const onUp = () => setDragging(false)
    window.addEventListener('mousemove', onMove)
    window.addEventListener('mouseup', onUp)
    return () => {
      window.removeEventListener('mousemove', onMove)
      window.removeEventListener('mouseup', onUp)
    }
  }, [dragging])

  return (
    <div className="floating-panel" ref={panelRef} style={{ left: pos.x, top: pos.y }}>
      <div
        className="drag-handle"
        onMouseDown={(e) => { setDragging(true); start.current = { x: e.clientX, y: e.clientY } }}
      >
        {title}
      </div>
      <div className="panel" style={{ borderBottom: 'none' }}>
        <div className="title" style={{ marginBottom: 0 }}>Latest React + Three.js + Modern Optimization</div>
      </div>
      {children}
    </div>
  )
}


