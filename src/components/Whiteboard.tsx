import { useRef, useEffect, useState, useCallback } from 'react'

interface WhiteboardProps {
  tool: 'pen' | 'eraser' | 'rectangle' | 'circle' | 'line' | 'triangle' | 'arrow' | 'pan' | 'select'
  color: string
  lineWidth: number
  clearCanvas: boolean
  currentPage: number
  resetView: boolean
  undoTrigger: number
  redoTrigger: number
  exportTrigger: number
  deleteTrigger: number
  onSelectedCountChange: (count: number) => void
}

interface Point {
  x: number
  y: number
}

interface SelectionBox {
  startX: number
  startY: number
  endX: number
  endY: number
}

interface DrawnObject {
  id: string
  type: 'pen' | 'rectangle' | 'circle' | 'line' | 'triangle' | 'arrow'
  bounds: {
    minX: number
    minY: number
    maxX: number
    maxY: number
  }
  color: string
  lineWidth: number
  startPoint: Point
  endPoint?: Point
  path?: Point[]
  selected: boolean
}

const Whiteboard = ({ tool, color, lineWidth, clearCanvas, currentPage, resetView, undoTrigger, redoTrigger, exportTrigger, deleteTrigger, onSelectedCountChange }: WhiteboardProps) => {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const [isDrawing, setIsDrawing] = useState(false)
  const [isPanning, setIsPanning] = useState(false)
  const [context, setContext] = useState<CanvasRenderingContext2D | null>(null)
  const [startPoint, setStartPoint] = useState<Point | null>(null)
  const [snapshot, setSnapshot] = useState<ImageData | null>(null)
  const [zoom, setZoom] = useState(1)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [panStart, setPanStart] = useState<Point | null>(null)
  const [pages, setPages] = useState<Map<number, string>>(new Map())
  const [pageObjects, setPageObjects] = useState<Map<number, DrawnObject[]>>(new Map())
  const prevPageRef = useRef<number>(currentPage)
  const [history, setHistory] = useState<string[]>([])
  const [historyStep, setHistoryStep] = useState(-1)
  const [isSelecting, setIsSelecting] = useState(false)
  const [selectionBox, setSelectionBox] = useState<SelectionBox | null>(null)
  const [drawnObjects, setDrawnObjects] = useState<DrawnObject[]>([])
  const [selectedObjects, setSelectedObjects] = useState<Set<string>>(new Set())
  const [currentPath, setCurrentPath] = useState<Point[]>([])
  const [currentEndPoint, setCurrentEndPoint] = useState<Point | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [dragStart, setDragStart] = useState<Point | null>(null)
  const [isHoveringSelected, setIsHoveringSelected] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const container = containerRef.current
    if (!canvas || !container) return

    // Optimized canvas size - 5x viewport for good balance between space and performance
    canvas.width = container.clientWidth * 5
    canvas.height = container.clientHeight * 5

    const ctx = canvas.getContext('2d', { 
      willReadFrequently: false,
      alpha: false 
    })
    
    if (ctx) {
      ctx.lineCap = 'round'
      ctx.lineJoin = 'round'
      ctx.fillStyle = '#ffffff'
      ctx.fillRect(0, 0, canvas.width, canvas.height)
      setContext(ctx)
    }

    const handleResize = () => {
      const newWidth = container.clientWidth * 5
      const newHeight = container.clientHeight * 5
      
      if (canvas.width !== newWidth || canvas.height !== newHeight) {
        // Save current drawing before resize
        const tempCanvas = document.createElement('canvas')
        tempCanvas.width = canvas.width
        tempCanvas.height = canvas.height
        const tempCtx = tempCanvas.getContext('2d')
        if (tempCtx) {
          tempCtx.drawImage(canvas, 0, 0)
        }
        
        canvas.width = newWidth
        canvas.height = newHeight
        
        if (ctx) {
          ctx.lineCap = 'round'
          ctx.lineJoin = 'round'
          ctx.fillStyle = '#ffffff'
          ctx.fillRect(0, 0, canvas.width, canvas.height)
          ctx.drawImage(tempCanvas, 0, 0)
        }
      }
    }

    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Handle page switching
  useEffect(() => {
    if (!context || !canvasRef.current) return
    
    const canvas = canvasRef.current
    const prevPage = prevPageRef.current

    // Save previous page before switching
    if (prevPage !== currentPage && prevPage > 0) {
      const dataURL = canvas.toDataURL()
      setPages(prev => {
        const newPages = new Map(prev)
        newPages.set(prevPage, dataURL)
        return newPages
      })
      // Save objects for previous page
      setPageObjects(prev => {
        const newPageObjects = new Map(prev)
        newPageObjects.set(prevPage, drawnObjects)
        return newPageObjects
      })
    }

    // Load new page
    const pageData = pages.get(currentPage)
    const pageObjectsData = pageObjects.get(currentPage)
    
    // Load objects for new page
    setDrawnObjects(pageObjectsData || [])
    setSelectedObjects(new Set())
    
    if (pageData && typeof pageData === 'string') {
      const img = new Image()
      img.onload = () => {
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, canvas.width, canvas.height)
        context.drawImage(img, 0, 0)
      }
      img.src = pageData
    } else if (prevPage !== currentPage) {
      // Only clear if switching to a new page
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
    }

    prevPageRef.current = currentPage
  }, [currentPage, context, pages, pageObjects])

  // Handle zoom with mouse wheel
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      if (e.ctrlKey) {
        e.preventDefault()
        const delta = e.deltaY > 0 ? 0.9 : 1.1
        setZoom(prev => Math.min(Math.max(0.1, prev * delta), 5))
      }
    }

    const container = containerRef.current
    if (container) {
      container.addEventListener('wheel', handleWheel, { passive: false })
      return () => container.removeEventListener('wheel', handleWheel)
    }
  }, [])

  useEffect(() => {
    if (clearCanvas && context) {
      const canvas = canvasRef.current
      if (canvas) {
        context.fillStyle = '#ffffff'
        context.fillRect(0, 0, canvas.width, canvas.height)
        // Clear all drawn objects and selections
        setDrawnObjects([])
        setSelectedObjects(new Set())
        saveToHistory()
      }
    }
  }, [clearCanvas, context])

  useEffect(() => {
    if (resetView) {
      setZoom(1)
      setPan({ x: 0, y: 0 })
    }
  }, [resetView])

  // Save to history after drawing
  const saveToHistory = () => {
    if (!canvasRef.current) return
    const dataURL = canvasRef.current.toDataURL()
    setHistory(prev => {
      const newHistory = prev.slice(0, historyStep + 1)
      newHistory.push(dataURL)
      return newHistory.slice(-50) // Keep last 50 states
    })
    setHistoryStep(prev => Math.min(prev + 1, 49))
  }

  // Undo
  useEffect(() => {
    if (undoTrigger === 0) return
    if (historyStep > 0 && context && canvasRef.current) {
      const canvas = canvasRef.current
      const prevState = history[historyStep - 1]
      const img = new Image()
      img.onload = () => {
        context.clearRect(0, 0, canvas.width, canvas.height)
        context.drawImage(img, 0, 0)
      }
      img.src = prevState
      setHistoryStep(prev => prev - 1)
    }
  }, [undoTrigger])

  // Redo
  useEffect(() => {
    if (redoTrigger === 0) return
    if (historyStep < history.length - 1 && context && canvasRef.current) {
      const canvas = canvasRef.current
      const nextState = history[historyStep + 1]
      const img = new Image()
      img.onload = () => {
        context.clearRect(0, 0, canvas.width, canvas.height)
        context.drawImage(img, 0, 0)
      }
      img.src = nextState
      setHistoryStep(prev => prev + 1)
    }
  }, [redoTrigger])

  // Export
  useEffect(() => {
    if (exportTrigger === 0) return
    if (!canvasRef.current) return
    
    const canvas = canvasRef.current
    const link = document.createElement('a')
    link.download = `whiteboard-page-${currentPage}-${Date.now()}.png`
    link.href = canvas.toDataURL()
    link.click()
  }, [exportTrigger])

  // Delete selected objects from toolbar button
  useEffect(() => {
    if (deleteTrigger === 0) return
    if (selectedObjects.size > 0) {
      setDrawnObjects(prev => prev.filter(obj => !selectedObjects.has(obj.id)))
      setSelectedObjects(new Set())
    }
  }, [deleteTrigger])

  // Update selected count in parent
  useEffect(() => {
    onSelectedCountChange(selectedObjects.size)
  }, [selectedObjects, onSelectedCountChange])

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Delete selected objects
      if (e.key === 'Delete' || e.key === 'Backspace') {
        if (selectedObjects.size > 0) {
          e.preventDefault()
          console.log('Deleting', selectedObjects.size, 'objects')
          setDrawnObjects(prev => {
            const filtered = prev.filter(obj => !selectedObjects.has(obj.id))
            return filtered
          })
          setSelectedObjects(new Set())
          return
        }
      }
      
      // Undo/Redo shortcuts
      if (e.ctrlKey || e.metaKey) {
        if (e.key === 'z' && !e.shiftKey) {
          e.preventDefault()
          if (historyStep > 0 && context && canvasRef.current) {
            const canvas = canvasRef.current
            const prevState = history[historyStep - 1]
            const img = new Image()
            img.onload = () => {
              context.clearRect(0, 0, canvas.width, canvas.height)
              context.drawImage(img, 0, 0)
            }
            img.src = prevState
            setHistoryStep(prev => prev - 1)
          }
        } else if (e.key === 'y' || (e.key === 'z' && e.shiftKey)) {
          e.preventDefault()
          if (historyStep < history.length - 1 && context && canvasRef.current) {
            const canvas = canvasRef.current
            const nextState = history[historyStep + 1]
            const img = new Image()
            img.onload = () => {
              context.clearRect(0, 0, canvas.width, canvas.height)
              context.drawImage(img, 0, 0)
            }
            img.src = nextState
            setHistoryStep(prev => prev + 1)
          }
        }
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [historyStep, history, context, selectedObjects])

  const getMousePos = (e: React.MouseEvent<HTMLCanvasElement | HTMLDivElement>): Point => {
    const canvas = canvasRef.current
    if (!canvas) return { x: 0, y: 0 }
    
    const canvasRect = canvas.getBoundingClientRect()
    
    return {
      x: (e.clientX - canvasRect.left) / zoom,
      y: (e.clientY - canvasRect.top) / zoom
    }
  }

  const drawSelectionBox = (box: SelectionBox) => {
    if (!context) return
    
    const width = box.endX - box.startX
    const height = box.endY - box.startY
    
    // Save current context state
    context.save()
    
    // Draw selection box with dashed border
    context.strokeStyle = '#007bff'
    context.lineWidth = 1
    context.setLineDash([5, 5])
    context.strokeRect(box.startX, box.startY, width, height)
    
    // Draw selection box background
    context.fillStyle = 'rgba(0, 123, 255, 0.1)'
    context.fillRect(box.startX, box.startY, width, height)
    
    // Restore context state
    context.restore()
  }

  const createObject = (type: DrawnObject['type'], startPoint: Point, endPoint?: Point, path?: Point[]): DrawnObject => {
    let bounds = { minX: 0, minY: 0, maxX: 0, maxY: 0 }
    
    if (type === 'pen' && path) {
      const xs = path.map(p => p.x)
      const ys = path.map(p => p.y)
      bounds = {
        minX: Math.min(...xs) - lineWidth,
        minY: Math.min(...ys) - lineWidth,
        maxX: Math.max(...xs) + lineWidth,
        maxY: Math.max(...ys) + lineWidth
      }
    } else if (endPoint) {
      bounds = {
        minX: Math.min(startPoint.x, endPoint.x) - lineWidth,
        minY: Math.min(startPoint.y, endPoint.y) - lineWidth,
        maxX: Math.max(startPoint.x, endPoint.x) + lineWidth,
        maxY: Math.max(startPoint.y, endPoint.y) + lineWidth
      }
    }

    return {
      id: Date.now().toString() + Math.random().toString(36).substring(2, 11),
      type,
      bounds,
      color,
      lineWidth,
      startPoint,
      endPoint,
      path,
      selected: false
    }
  }

  const isObjectInSelection = (obj: DrawnObject, selectionBox: SelectionBox): boolean => {
    const minX = Math.min(selectionBox.startX, selectionBox.endX)
    const maxX = Math.max(selectionBox.startX, selectionBox.endX)
    const minY = Math.min(selectionBox.startY, selectionBox.endY)
    const maxY = Math.max(selectionBox.startY, selectionBox.endY)

    // Check if object bounds intersect with selection box
    return !(obj.bounds.maxX < minX || 
             obj.bounds.minX > maxX || 
             obj.bounds.maxY < minY || 
             obj.bounds.minY > maxY)
  }

  const isPointInSelectedObject = (point: Point): boolean => {
    return drawnObjects.some(obj => {
      if (!obj.selected) return false
      const padding = 8
      return point.x >= obj.bounds.minX - padding &&
             point.x <= obj.bounds.maxX + padding &&
             point.y >= obj.bounds.minY - padding &&
             point.y <= obj.bounds.maxY + padding
    })
  }

  const moveSelectedObjects = (deltaX: number, deltaY: number) => {
    setDrawnObjects(prev => prev.map(obj => {
      if (!obj.selected) return obj
      
      return {
        ...obj,
        startPoint: {
          x: obj.startPoint.x + deltaX,
          y: obj.startPoint.y + deltaY
        },
        endPoint: obj.endPoint ? {
          x: obj.endPoint.x + deltaX,
          y: obj.endPoint.y + deltaY
        } : undefined,
        path: obj.path ? obj.path.map(p => ({
          x: p.x + deltaX,
          y: p.y + deltaY
        })) : undefined,
        bounds: {
          minX: obj.bounds.minX + deltaX,
          minY: obj.bounds.minY + deltaY,
          maxX: obj.bounds.maxX + deltaX,
          maxY: obj.bounds.maxY + deltaY
        }
      }
    }))
  }

  const redrawCanvas = useCallback(() => {
    if (!context || !canvasRef.current) return
    
    const canvas = canvasRef.current
    
    // Clear canvas
    context.fillStyle = '#ffffff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    
    // Redraw all objects
    drawnObjects.forEach(obj => {
      context.strokeStyle = obj.color
      context.lineWidth = obj.lineWidth
      context.lineCap = 'round'
      context.lineJoin = 'round'
      context.fillStyle = 'transparent'
      context.setLineDash([]) // Reset line dash
      
      switch (obj.type) {
        case 'pen':
          if (obj.path && obj.path.length > 1) {
            context.beginPath()
            context.moveTo(obj.path[0].x, obj.path[0].y)
            obj.path.forEach(point => {
              context.lineTo(point.x, point.y)
            })
            context.stroke()
          }
          break
        case 'rectangle':
          if (obj.endPoint) {
            const width = obj.endPoint.x - obj.startPoint.x
            const height = obj.endPoint.y - obj.startPoint.y
            context.strokeRect(obj.startPoint.x, obj.startPoint.y, width, height)
          }
          break
        case 'circle':
          if (obj.endPoint) {
            const width = obj.endPoint.x - obj.startPoint.x
            const height = obj.endPoint.y - obj.startPoint.y
            const radius = Math.sqrt(width * width + height * height)
            context.beginPath()
            context.arc(obj.startPoint.x, obj.startPoint.y, radius, 0, 2 * Math.PI)
            context.stroke()
          }
          break
        case 'line':
          if (obj.endPoint) {
            context.beginPath()
            context.moveTo(obj.startPoint.x, obj.startPoint.y)
            context.lineTo(obj.endPoint.x, obj.endPoint.y)
            context.stroke()
          }
          break
        case 'triangle':
          if (obj.endPoint) {
            const width = obj.endPoint.x - obj.startPoint.x
            context.beginPath()
            context.moveTo(obj.startPoint.x, obj.startPoint.y)
            context.lineTo(obj.endPoint.x, obj.endPoint.y)
            context.lineTo(obj.startPoint.x - width, obj.endPoint.y)
            context.closePath()
            context.stroke()
          }
          break
        case 'arrow':
          if (obj.endPoint) {
            // Draw line
            context.beginPath()
            context.moveTo(obj.startPoint.x, obj.startPoint.y)
            context.lineTo(obj.endPoint.x, obj.endPoint.y)
            context.stroke()
            
            // Draw arrowhead
            const angle = Math.atan2(obj.endPoint.y - obj.startPoint.y, obj.endPoint.x - obj.startPoint.x)
            const arrowLength = obj.lineWidth * 5
            const arrowAngle = Math.PI / 6
            
            context.beginPath()
            context.moveTo(obj.endPoint.x, obj.endPoint.y)
            context.lineTo(
              obj.endPoint.x - arrowLength * Math.cos(angle - arrowAngle),
              obj.endPoint.y - arrowLength * Math.sin(angle - arrowAngle)
            )
            context.moveTo(obj.endPoint.x, obj.endPoint.y)
            context.lineTo(
              obj.endPoint.x - arrowLength * Math.cos(angle + arrowAngle),
              obj.endPoint.y - arrowLength * Math.sin(angle + arrowAngle)
            )
            context.stroke()
          }
          break
      }
      
      // Draw selection highlight if selected
      if (obj.selected) {
        context.save()
        context.strokeStyle = '#007bff'
        context.lineWidth = 2
        context.setLineDash([5, 5])
        const padding = 8
        context.strokeRect(
          obj.bounds.minX - padding,
          obj.bounds.minY - padding,
          obj.bounds.maxX - obj.bounds.minX + padding * 2,
          obj.bounds.maxY - obj.bounds.minY + padding * 2
        )
        context.restore()
      }
    })
  }, [context, drawnObjects])

  // Redraw when objects change (for selection updates and deletions)
  // Only redraw when there are selected objects or when objects are deleted
  const prevObjectsLengthRef = useRef(drawnObjects.length)
  const prevSelectedCountRef = useRef(0)
  
  useEffect(() => {
    const currentSelectedCount = drawnObjects.filter(obj => obj.selected).length
    const hasSelectedObjects = currentSelectedCount > 0
    const objectsDeleted = drawnObjects.length < prevObjectsLengthRef.current
    const selectionChanged = currentSelectedCount !== prevSelectedCountRef.current
    
    if (hasSelectedObjects || objectsDeleted || selectionChanged) {
      redrawCanvas()
    }
    
    prevObjectsLengthRef.current = drawnObjects.length
    prevSelectedCountRef.current = currentSelectedCount
  }, [drawnObjects, redrawCanvas])

  // Reset hover state when tool changes or selection is cleared
  useEffect(() => {
    if (tool !== 'select') {
      // Clear selections when switching away from select tool
      if (selectedObjects.size > 0) {
        setSelectedObjects(new Set())
        setDrawnObjects(prev => prev.map(obj => ({ ...obj, selected: false })))
      }
      setIsHoveringSelected(false)
    }
  }, [tool])

  const drawShape = (currentPoint: Point) => {
    if (!context || !startPoint) return

    context.strokeStyle = color
    context.lineWidth = lineWidth
    context.fillStyle = 'transparent'

    const width = currentPoint.x - startPoint.x
    const height = currentPoint.y - startPoint.y

    switch (tool) {
      case 'rectangle':
        context.strokeRect(startPoint.x, startPoint.y, width, height)
        break
      case 'circle':
        const radius = Math.sqrt(width * width + height * height)
        context.beginPath()
        context.arc(startPoint.x, startPoint.y, radius, 0, 2 * Math.PI)
        context.stroke()
        break
      case 'line':
        context.beginPath()
        context.moveTo(startPoint.x, startPoint.y)
        context.lineTo(currentPoint.x, currentPoint.y)
        context.stroke()
        break
      case 'triangle':
        context.beginPath()
        context.moveTo(startPoint.x, startPoint.y)
        context.lineTo(currentPoint.x, currentPoint.y)
        context.lineTo(startPoint.x - width, currentPoint.y)
        context.closePath()
        context.stroke()
        break
      case 'arrow':
        // Draw line
        context.beginPath()
        context.moveTo(startPoint.x, startPoint.y)
        context.lineTo(currentPoint.x, currentPoint.y)
        context.stroke()
        
        // Draw arrowhead
        const angle = Math.atan2(currentPoint.y - startPoint.y, currentPoint.x - startPoint.x)
        const arrowLength = lineWidth * 5
        const arrowAngle = Math.PI / 6
        
        context.beginPath()
        context.moveTo(currentPoint.x, currentPoint.y)
        context.lineTo(
          currentPoint.x - arrowLength * Math.cos(angle - arrowAngle),
          currentPoint.y - arrowLength * Math.sin(angle - arrowAngle)
        )
        context.moveTo(currentPoint.x, currentPoint.y)
        context.lineTo(
          currentPoint.x - arrowLength * Math.cos(angle + arrowAngle),
          currentPoint.y - arrowLength * Math.sin(angle + arrowAngle)
        )
        context.stroke()
        break
    }
  }

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!context) return
    
    const point = getMousePos(e)

    if (tool === 'pan') {
      setIsPanning(true)
      setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y })
      return
    }

    if (tool === 'select') {
      // Check if clicking on a selected object to start dragging
      if (selectedObjects.size > 0 && isPointInSelectedObject(point)) {
        setIsDragging(true)
        setDragStart(point)
        return
      }
      
      // Clear previous selections unless Ctrl is held
      if (!e.ctrlKey && selectedObjects.size > 0) {
        // First clear the selections and redraw to remove dotted lines
        const clearedObjects = drawnObjects.map(obj => ({ ...obj, selected: false }))
        setSelectedObjects(new Set())
        setDrawnObjects(clearedObjects)
        
        // Redraw canvas without selection highlights before taking snapshot
        if (canvasRef.current) {
          const canvas = canvasRef.current
          context.fillStyle = '#ffffff'
          context.fillRect(0, 0, canvas.width, canvas.height)
          
          clearedObjects.forEach(obj => {
            context.strokeStyle = obj.color
            context.lineWidth = obj.lineWidth
            context.lineCap = 'round'
            context.lineJoin = 'round'
            context.setLineDash([])
            
            switch (obj.type) {
              case 'pen':
                if (obj.path && obj.path.length > 1) {
                  context.beginPath()
                  context.moveTo(obj.path[0].x, obj.path[0].y)
                  obj.path.forEach(p => context.lineTo(p.x, p.y))
                  context.stroke()
                }
                break
              case 'rectangle':
                if (obj.endPoint) {
                  context.strokeRect(obj.startPoint.x, obj.startPoint.y, 
                    obj.endPoint.x - obj.startPoint.x, obj.endPoint.y - obj.startPoint.y)
                }
                break
              case 'circle':
                if (obj.endPoint) {
                  const w = obj.endPoint.x - obj.startPoint.x
                  const h = obj.endPoint.y - obj.startPoint.y
                  context.beginPath()
                  context.arc(obj.startPoint.x, obj.startPoint.y, Math.sqrt(w*w + h*h), 0, 2 * Math.PI)
                  context.stroke()
                }
                break
              case 'line':
                if (obj.endPoint) {
                  context.beginPath()
                  context.moveTo(obj.startPoint.x, obj.startPoint.y)
                  context.lineTo(obj.endPoint.x, obj.endPoint.y)
                  context.stroke()
                }
                break
              case 'triangle':
                if (obj.endPoint) {
                  const tw = obj.endPoint.x - obj.startPoint.x
                  context.beginPath()
                  context.moveTo(obj.startPoint.x, obj.startPoint.y)
                  context.lineTo(obj.endPoint.x, obj.endPoint.y)
                  context.lineTo(obj.startPoint.x - tw, obj.endPoint.y)
                  context.closePath()
                  context.stroke()
                }
                break
              case 'arrow':
                if (obj.endPoint) {
                  context.beginPath()
                  context.moveTo(obj.startPoint.x, obj.startPoint.y)
                  context.lineTo(obj.endPoint.x, obj.endPoint.y)
                  context.stroke()
                  const angle = Math.atan2(obj.endPoint.y - obj.startPoint.y, obj.endPoint.x - obj.startPoint.x)
                  const arrowLen = obj.lineWidth * 5
                  const arrowAng = Math.PI / 6
                  context.beginPath()
                  context.moveTo(obj.endPoint.x, obj.endPoint.y)
                  context.lineTo(obj.endPoint.x - arrowLen * Math.cos(angle - arrowAng), obj.endPoint.y - arrowLen * Math.sin(angle - arrowAng))
                  context.moveTo(obj.endPoint.x, obj.endPoint.y)
                  context.lineTo(obj.endPoint.x - arrowLen * Math.cos(angle + arrowAng), obj.endPoint.y - arrowLen * Math.sin(angle + arrowAng))
                  context.stroke()
                }
                break
            }
          })
        }
      }
      
      setIsSelecting(true)
      setSelectionBox({
        startX: point.x,
        startY: point.y,
        endX: point.x,
        endY: point.y
      })
      
      // Capture snapshot for selection box drawing (now without dotted lines)
      const canvas = canvasRef.current
      if (canvas) {
        setSnapshot(context.getImageData(0, 0, canvas.width, canvas.height))
      }
      return
    }
    
    setIsDrawing(true)
    setStartPoint(point)

    if (tool === 'pen' || tool === 'eraser') {
      context.beginPath()
      context.moveTo(point.x, point.y)
      if (tool === 'pen') {
        setCurrentPath([point])
      }
    } else {
      const canvas = canvasRef.current
      if (canvas) {
        setSnapshot(context.getImageData(0, 0, canvas.width, canvas.height))
      }
    }
  }

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const point = getMousePos(e)

    // Update hover state for cursor when using select tool
    if (tool === 'select' && selectedObjects.size > 0 && !isDragging && !isSelecting) {
      const hovering = isPointInSelectedObject(point)
      if (hovering !== isHoveringSelected) {
        setIsHoveringSelected(hovering)
      }
    }

    if (isPanning && panStart) {
      setPan({
        x: e.clientX - panStart.x,
        y: e.clientY - panStart.y
      })
      return
    }

    // Handle dragging selected objects
    if (isDragging && dragStart) {
      const deltaX = point.x - dragStart.x
      const deltaY = point.y - dragStart.y
      
      if (Math.abs(deltaX) > 1 || Math.abs(deltaY) > 1) {
        moveSelectedObjects(deltaX, deltaY)
        setDragStart(point)
      }
      return
    }

    if (isSelecting && selectionBox) {
      const canvas = canvasRef.current
      if (canvas && snapshot) {
        context?.putImageData(snapshot, 0, 0)
        const updatedBox = {
          ...selectionBox,
          endX: point.x,
          endY: point.y
        }
        setSelectionBox(updatedBox)
        drawSelectionBox(updatedBox)
      }
      return
    }

    if (!isDrawing || !context) return

    if (tool === 'pen' || tool === 'eraser') {
      context.strokeStyle = tool === 'eraser' ? '#ffffff' : color
      context.lineWidth = tool === 'eraser' ? lineWidth * 3 : lineWidth
      context.lineTo(point.x, point.y)
      context.stroke()
      context.beginPath()
      context.moveTo(point.x, point.y)
      
      if (tool === 'pen') {
        setCurrentPath(prev => [...prev, point])
      }
    } else {
      const canvas = canvasRef.current
      if (canvas && snapshot) {
        context.putImageData(snapshot, 0, 0)
        drawShape(point)
        setCurrentEndPoint(point)
      }
    }
  }

  const stopDrawing = useCallback(() => {
    // Handle end of dragging
    if (isDragging) {
      setIsDragging(false)
      setDragStart(null)
      saveToHistory()
      return
    }

    if (isSelecting && selectionBox) {
      // Complete selection - find objects within selection box
      const selectedIds = new Set<string>()
      
      drawnObjects.forEach(obj => {
        if (isObjectInSelection(obj, selectionBox)) {
          selectedIds.add(obj.id)
        }
      })
      
      console.log('Selected objects:', selectedIds.size, 'out of', drawnObjects.length)
      
      // Restore canvas from snapshot first (removes selection box)
      if (snapshot && context) {
        context.putImageData(snapshot, 0, 0)
      }
      
      // Only update if we actually selected something
      if (selectedIds.size > 0) {
        // Update selected objects
        setSelectedObjects(selectedIds)
        
        // Update object selection state and trigger redraw
        setDrawnObjects(prev => {
          const updated = prev.map(obj => ({
            ...obj,
            selected: selectedIds.has(obj.id)
          }))
          return updated
        })
      }
      
      setIsSelecting(false)
      setSelectionBox(null)
      setSnapshot(null)
      return
    }

    if (isDrawing && tool !== 'pan' && startPoint) {
      // Create object based on tool type
      let newObject: DrawnObject | null = null
      
      if (tool === 'pen' && currentPath.length > 1) {
        newObject = createObject('pen', startPoint, undefined, currentPath)
        console.log('Created pen object with', currentPath.length, 'points')
      } else if (tool !== 'pen' && tool !== 'eraser' && currentEndPoint) {
        newObject = createObject(tool as DrawnObject['type'], startPoint, currentEndPoint)
        console.log('Created', tool, 'object')
      }
      
      if (newObject) {
        setDrawnObjects(prev => [...prev, newObject!])
      }
      
      setCurrentPath([])
      setCurrentEndPoint(null)
      saveToHistory()
    }
    
    setIsDrawing(false)
    setIsPanning(false)
    setStartPoint(null)
    setSnapshot(null)
    setPanStart(null)
    if (context) {
      context.closePath()
    }
  }, [isDragging, isSelecting, selectionBox, drawnObjects, isDrawing, tool, startPoint, currentPath, currentEndPoint, context, pan])

  const getCursor = () => {
    if (tool === 'pan') return isPanning ? 'grabbing' : 'grab'
    if (tool === 'select') {
      if (isDragging) return 'grabbing'
      if (isHoveringSelected) return 'move'
      return 'default'
    }
    return 'crosshair'
  }

  return (
    <div 
      ref={containerRef}
      className="w-full h-full overflow-hidden bg-gray-100 relative"
    >
      <div 
        className="absolute inset-0 flex items-center justify-center"
        style={{
          transform: `translate(${pan.x}px, ${pan.y}px)`,
          pointerEvents: 'none'
        }}
      >
        <canvas
          ref={canvasRef}
          onMouseDown={startDrawing}
          onMouseMove={draw}
          onMouseUp={stopDrawing}
          onMouseLeave={stopDrawing}
          className="bg-white shadow-2xl"
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'center center',
            cursor: getCursor(),
            pointerEvents: 'auto'
          }}
        />
      </div>
    </div>
  )
}

export default Whiteboard
