import { Tool } from '../App'

interface ToolbarProps {
  tool: Tool
  setTool: (tool: Tool) => void
  color: string
  setColor: (color: string) => void
  lineWidth: number
  setLineWidth: (width: number) => void
  onClear: () => void
  onResetView: () => void
  onUndo: () => void
  onRedo: () => void
  onExport: () => void
  onDeleteSelected: () => void
  selectedCount: number
}

const Toolbar = ({ tool, setTool, color, setColor, lineWidth, setLineWidth, onClear, onResetView, onUndo, onRedo, onExport, onDeleteSelected, selectedCount }: ToolbarProps) => {
  const colors = ['#000000', '#FF0000', '#00FF00', '#0000FF', '#FFFF00', '#FF00FF', '#00FFFF']

  return (
    <div className="bg-white shadow-md border-b">
      <div className="flex items-center justify-between px-4 py-2">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex gap-2 flex-wrap">
            <button
              onClick={() => setTool('select')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                tool === 'select' 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              ⬚ Select
            </button>
            <button
              onClick={() => setTool('pen')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                tool === 'pen' 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              ✏️ Pen
            </button>
            <button
              onClick={() => setTool('eraser')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                tool === 'eraser' 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              🧹 Eraser
            </button>
            <button
              onClick={() => setTool('pan')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                tool === 'pan' 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              ✋ Pan
            </button>
            <button
              onClick={() => setTool('rectangle')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                tool === 'rectangle' 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              ▭ Rectangle
            </button>
            <button
              onClick={() => setTool('circle')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                tool === 'circle' 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              ○ Circle
            </button>
            <button
              onClick={() => setTool('line')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                tool === 'line' 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              ─ Line
            </button>
            <button
              onClick={() => setTool('triangle')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                tool === 'triangle' 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              △ Triangle
            </button>
            <button
              onClick={() => setTool('arrow')}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                tool === 'arrow' 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              → Arrow
            </button>
          </div>

          <div className="h-8 w-px bg-gray-300" />

          <div className="flex gap-2">
            <button
              onClick={onUndo}
              className="px-3 py-2 rounded-lg text-sm font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
              title="Undo (Ctrl+Z)"
            >
              ↶ Undo
            </button>
            <button
              onClick={onRedo}
              className="px-3 py-2 rounded-lg text-sm font-medium bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
              title="Redo (Ctrl+Y)"
            >
              ↷ Redo
            </button>
            <button
              onClick={onDeleteSelected}
              disabled={selectedCount === 0}
              className={`px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                selectedCount > 0
                  ? 'bg-red-500 text-white hover:bg-red-600'
                  : 'bg-gray-200 text-gray-400 cursor-not-allowed'
              }`}
              title="Delete selected (Del)"
            >
              🗑️ Delete {selectedCount > 0 && `(${selectedCount})`}
            </button>
          </div>
        </div>

        <span className="px-3 py-2 text-sm font-medium text-gray-700 shrink-0">
          Jeffrin2005
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-3 px-4 py-2 border-t">
        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-gray-700">Color:</span>
          <div className="flex gap-2">
            {colors.map((c) => (
              <button
                key={c}
                onClick={() => setColor(c)}
                className={`w-8 h-8 rounded-full border-2 transition-all ${
                  color === c ? 'border-gray-800 scale-110' : 'border-gray-300'
                }`}
                style={{ backgroundColor: c }}
              />
            ))}
          </div>
        </div>

        <div className="h-8 w-px bg-gray-300" />

        <div className="flex items-center gap-3">
          <span className="text-sm font-medium text-gray-700">Size:</span>
          <input
            type="range"
            min="1"
            max="20"
            value={lineWidth}
            onChange={(e) => setLineWidth(Number(e.target.value))}
            className="w-32"
          />
          <span className="text-sm text-gray-600 w-8">{lineWidth}px</span>
        </div>

        <div className="h-8 w-px bg-gray-300" />

        <button
          onClick={onExport}
          className="px-4 py-2 rounded-lg text-sm font-medium bg-green-500 text-white hover:bg-green-600 transition-colors"
        >
          💾 Export
        </button>

        <button
          onClick={onResetView}
          className="px-4 py-2 rounded-lg text-sm font-medium bg-purple-500 text-white hover:bg-purple-600 transition-colors"
        >
          🔄 Reset View
        </button>

        <button
          onClick={onClear}
          className="px-4 py-2 rounded-lg text-sm font-medium bg-red-500 text-white hover:bg-red-600 transition-colors"
        >
          Clear
        </button>
      </div>
    </div>
  )
}

export default Toolbar
