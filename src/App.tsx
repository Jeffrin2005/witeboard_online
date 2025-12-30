import { useState } from 'react'
import Whiteboard from './components/Whiteboard'
import Toolbar from './components/Toolbar'
import PageNavigator from './components/PageNavigator'
import './App.css'

export type Tool = 'pen' | 'eraser' | 'rectangle' | 'circle' | 'line' | 'triangle' | 'arrow' | 'pan' | 'select'

function App() {
  const [tool, setTool] = useState<Tool>('pen')
  const [color, setColor] = useState('#000000')
  const [lineWidth, setLineWidth] = useState(2)
  const [clearCanvas, setClearCanvas] = useState(false)
  const [resetView, setResetView] = useState(false)
  const [currentPage, setCurrentPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [undoTrigger, setUndoTrigger] = useState(0)
  const [redoTrigger, setRedoTrigger] = useState(0)
  const [exportTrigger, setExportTrigger] = useState(0)
  const [deleteTrigger, setDeleteTrigger] = useState(0)
  const [selectedCount, setSelectedCount] = useState(0)

  const handleClear = () => {
    setClearCanvas(true)
    setTimeout(() => setClearCanvas(false), 100)
  }

  const handleResetView = () => {
    setResetView(true)
    setTimeout(() => setResetView(false), 100)
  }

  const handleUndo = () => {
    setUndoTrigger(prev => prev + 1)
  }

  const handleRedo = () => {
    setRedoTrigger(prev => prev + 1)
  }

  const handleExport = () => {
    setExportTrigger(prev => prev + 1)
  }

  const handleDeleteSelected = () => {
    setDeleteTrigger(prev => prev + 1)
  }

  const handleAddPage = () => {
    setTotalPages(totalPages + 1)
    setCurrentPage(totalPages + 1)
  }

  const handleDeletePage = () => {
    if (totalPages > 1) {
      setTotalPages(totalPages - 1)
      if (currentPage > totalPages - 1) {
        setCurrentPage(totalPages - 1)
      }
    }
  }

  return (
    <div className="app">
      <Toolbar
        tool={tool}
        setTool={setTool}
        color={color}
        setColor={setColor}
        lineWidth={lineWidth}
        setLineWidth={setLineWidth}
        onClear={handleClear}
        onResetView={handleResetView}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onExport={handleExport}
        onDeleteSelected={handleDeleteSelected}
        selectedCount={selectedCount}
      />
      <div className="relative w-full h-full">
        <Whiteboard
          tool={tool}
          color={color}
          lineWidth={lineWidth}
          clearCanvas={clearCanvas}
          currentPage={currentPage}
          resetView={resetView}
          undoTrigger={undoTrigger}
          redoTrigger={redoTrigger}
          exportTrigger={exportTrigger}
          deleteTrigger={deleteTrigger}
          onSelectedCountChange={setSelectedCount}
        />
        <PageNavigator
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
          onAddPage={handleAddPage}
          onDeletePage={handleDeletePage}
        />
      </div>
    </div>
  )
}

export default App
