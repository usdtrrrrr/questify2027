'use client';

import React, { useState } from 'react';
import { AnswerEditorData } from '@/lib/types';
import { SvgColoringIllustration } from '@/components/renderers/SvgColoringIllustration';
import { HotspotCanvasEditor } from './HotspotCanvasEditor';
import { Info, Paintbrush, RotateCcw, Image as ImageIcon } from 'lucide-react';

interface SvgColoringEditorProps {
  data: AnswerEditorData;
  onChange: (updates: Partial<AnswerEditorData>) => void;
}

export function SvgColoringEditor({ data, onChange }: SvgColoringEditorProps) {
  const [previewFills, setPreviewFills] = useState<Record<string, string>>({
    'robot-head': '#6366F1',
    'robot-chest': '#3B82F6',
    'robot-core': '#F59E0B',
  });
  const [activeColor, setActiveColor] = useState('#6366F1');

  const handlePreviewClick = (pathId: string) => {
    setPreviewFills(prev => {
      const next = { ...prev };
      if (next[pathId] === activeColor) {
        delete next[pathId];
      } else {
        next[pathId] = activeColor;
      }
      return next;
    });
  };

  const handleResetPreview = () => {
    setPreviewFills({});
  };

  // If an Image URL is provided, allow drawing and configuring coloring zones directly on the uploaded image
  if (data.image_url) {
    return (
      <div className="space-y-4">
        <div className="bg-indigo-50/70 border border-indigo-200 p-4 rounded-xl flex items-start gap-3">
          <ImageIcon className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
          <div className="text-xs text-indigo-950 space-y-1">
            <p className="font-bold text-sm text-indigo-900">
              Interactive Image Coloring Surface
            </p>
            <p>
              Your uploaded worksheet image will be used as the interactive coloring surface for learners.
              Draw or configure the coloring sections/zones on the image below:
            </p>
          </div>
        </div>

        <HotspotCanvasEditor data={data} onChange={onChange} />
      </div>
    );
  }

  // Pure vector SVG fallback mode
  return (
    <div className="space-y-6">
      <div className="bg-indigo-50/70 border border-indigo-200 p-4 rounded-xl flex items-start gap-3">
        <Info className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" />
        <div className="text-xs text-indigo-950 space-y-1">
          <p className="font-bold text-sm text-indigo-900">
            Interactive SVG Coloring & Target Identification
          </p>
          <p>
            Learners are presented with a scalable vector illustration containing semantic entities:
          </p>
          <ul className="list-disc list-inside font-medium mt-1 space-y-0.5 text-indigo-800">
            <li><strong>AI Robot</strong>: The designated target to color.</li>
            <li><strong>Girl (Child)</strong> & <strong>Puppy (Dog)</strong>: Distractor entities that should remain uncolored.</li>
          </ul>
        </div>
      </div>

      {/* Interactive Testing Sandbox in Editor */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Paintbrush className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-bold text-gray-700 uppercase tracking-wide">
              Live Vector Preview & Test Swatches
            </span>
          </div>
          <button
            type="button"
            onClick={handleResetPreview}
            className="flex items-center gap-1 text-xs font-bold text-gray-500 hover:text-gray-700 bg-gray-100 hover:bg-gray-200 px-2.5 py-1 rounded-lg transition-colors"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Sandbox
          </button>
        </div>

        <div className="flex items-center gap-2 p-2 bg-gray-50 rounded-xl border border-gray-200">
          {['#6366F1', '#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6'].map(color => (
            <button
              key={color}
              type="button"
              onClick={() => setActiveColor(color)}
              className={`w-6 h-6 rounded-full transition-transform ${
                activeColor === color ? 'ring-2 ring-indigo-600 ring-offset-2 scale-110' : 'hover:scale-105'
              }`}
              style={{ backgroundColor: color }}
            />
          ))}
          <span className="text-xs text-gray-500 font-medium ml-2">Click any path below to test coloring</span>
        </div>

        <SvgColoringIllustration
          pathColors={previewFills}
          onPathClick={handlePreviewClick}
        />
      </div>
    </div>
  );
}
