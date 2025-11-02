'use client'

import { useState } from 'react'
import { getTooltip } from '@/lib/tooltips'

type SpecTooltipProps = {
  term: string
  children: React.ReactNode
}

export default function SpecTooltip({ term, children }: SpecTooltipProps) {
  const [showTooltip, setShowTooltip] = useState(false)
  const explanation = getTooltip(term)

  return (
    <div className="relative inline-block">
      <span
        className="cursor-help border-b border-dotted border-blue-400 hover:border-blue-600"
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        {children}
      </span>

      {showTooltip && (
        <div className="absolute z-50 w-64 p-3 mt-2 text-sm text-white bg-gray-900 rounded-lg shadow-lg left-0 top-full pointer-events-none">
          <div className="font-semibold mb-1">{term}</div>
          <div className="text-gray-300">{explanation}</div>
          {/* Arrow */}
          <div className="absolute -top-2 left-4 w-0 h-0 border-l-8 border-r-8 border-b-8 border-transparent border-b-gray-900"></div>
        </div>
      )}
    </div>
  )
}

