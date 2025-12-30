interface PageNavigatorProps {
  currentPage: number
  totalPages: number
  onPageChange: (page: number) => void
  onAddPage: () => void
  onDeletePage: () => void
}

const PageNavigator = ({ currentPage, totalPages, onPageChange, onAddPage, onDeletePage }: PageNavigatorProps) => {
  return (
    <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2 bg-white px-4 py-3 rounded-lg shadow-lg flex items-center gap-3 z-10">
      <button
        onClick={() => onPageChange(Math.max(1, currentPage - 1))}
        disabled={currentPage === 1}
        className="px-3 py-1 rounded bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
      >
        ← Prev
      </button>
      
      <div className="flex items-center gap-2">
        <span className="text-sm font-medium">
          Page {currentPage} of {totalPages}
        </span>
      </div>

      <button
        onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
        disabled={currentPage === totalPages}
        className="px-3 py-1 rounded bg-gray-100 hover:bg-gray-200 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
      >
        Next →
      </button>

      <div className="h-6 w-px bg-gray-300" />

      <button
        onClick={onAddPage}
        className="px-3 py-1 rounded bg-green-500 hover:bg-green-600 text-white font-medium"
      >
        + Add Page
      </button>

      <button
        onClick={onDeletePage}
        disabled={totalPages === 1}
        className="px-3 py-1 rounded bg-red-500 hover:bg-red-600 text-white font-medium disabled:opacity-50 disabled:cursor-not-allowed"
      >
        🗑️ Delete
      </button>
    </div>
  )
}

export default PageNavigator
