'use client';

import React, { useState, useRef } from 'react';
import { Plus, Trash2, CheckSquare, Square, Crosshair, ImagePlus } from 'lucide-react';
import { HotspotZone, AnswerEditorData } from '@/lib/types';
import { getRelativeContainerCoordinates } from '@/hooks/useCanvasCoordinates';
import { ImageDropzone } from '@/components/shared/ImageDropzone';

interface HotspotCanvasEditorProps {
  data: AnswerEditorData;
  onChange: (updates: Partial<AnswerEditorData>) => void;
}

export function HotspotCanvasEditor({ data, onChange }: HotspotCanvasEditorProps) {
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);
  const [currentDraw, setCurrentDraw] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const imageContainerRef = useRef<HTMLDivElement>(null);

  const handleAddZone = () => {
    const newZone: HotspotZone = {
      id: `zone_${data.zones.length + 1}_${Math.random().toString(36).substring(2, 9)}`,
      label: `Target ${data.zones.length + 1}`,
      x: 10,
      y: 10,
      width: 25,
      height: 15,
      isCorrect: data.zones.length === 0
    };
    onChange({ zones: [...data.zones, newZone] });
    setSelectedZoneId(newZone.id);
  };

  const handleUpdateZone = (zoneId: string, updates: Partial<HotspotZone>) => {
    onChange({
      zones: data.zones.map(z => z.id === zoneId ? { ...z, ...updates } : z)
    });
  };

  const handleRemoveZone = (zoneId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    onChange({
      zones: data.zones.filter(z => z.id !== zoneId)
    });
    if (selectedZoneId === zoneId) {
      setSelectedZoneId(null);
    }
  };

  const handleToggleZoneCorrect = (zoneId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    onChange({
      zones: data.zones.map(z => z.id === zoneId ? { ...z, isCorrect: !z.isCorrect } : z)
    });
  };

  const handleMouseDownImage = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-hotspot-zone="true"]')) {
      return;
    }
    const coords = getRelativeContainerCoordinates(e, imageContainerRef);
    setIsDrawing(true);
    setDrawStart(coords);
    setCurrentDraw({ x: coords.x, y: coords.y, width: 0, height: 0 });
    setSelectedZoneId(null);
  };

  const handleMouseMoveImage = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDrawing || !drawStart) return;
    const current = getRelativeContainerCoordinates(e, imageContainerRef);
    const x = Math.min(drawStart.x, current.x);
    const y = Math.min(drawStart.y, current.y);
    const width = Math.abs(current.x - drawStart.x);
    const height = Math.abs(current.y - drawStart.y);
    setCurrentDraw({ x, y, width, height });
  };

  const handleMouseUpImage = () => {
    if (isDrawing && currentDraw) {
      if (currentDraw.width >= 1.5 && currentDraw.height >= 1.5) {
        const newZone: HotspotZone = {
          id: `zone_${data.zones.length + 1}_${Math.random().toString(36).substring(2, 9)}`,
          label: `Target ${data.zones.length + 1}`,
          x: currentDraw.x,
          y: currentDraw.y,
          width: currentDraw.width,
          height: currentDraw.height,
          isCorrect: data.zones.length === 0
        };
        onChange({ zones: [...data.zones, newZone] });
        setSelectedZoneId(newZone.id);
      }
    }
    setIsDrawing(false);
    setDrawStart(null);
    setCurrentDraw(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
        <div>
          <span className="text-sm font-bold text-gray-700 block">Hotspot Target Zones</span>
          <p className="text-xs text-indigo-600 font-medium mt-0.5">
            Click and drag across the image below to draw a new target zone, or click any zone to select and edit it.
          </p>
        </div>
        <div className="flex items-center gap-2">
          {data.image_url && (
            <button
              type="button"
              onClick={() => onChange({ image_url: '' })}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-100 hover:bg-rose-50 text-gray-700 hover:text-rose-700 rounded-lg font-bold text-xs transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" /> Remove Image
            </button>
          )}
          <button
            type="button"
            onClick={handleAddZone}
            disabled={!data.image_url}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 disabled:opacity-40 disabled:cursor-not-allowed rounded-lg font-bold text-xs transition-colors"
          >
            <Plus className="w-3.5 h-3.5" /> Add Default Zone
          </button>
        </div>
      </div>

      {!data.zones.some(z => !!z.isCorrect) && (
        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-800 font-medium">
          ⚠️ At least one zone must have <strong>isCorrect: true</strong> marked as the correct answer.
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Image Canvas */}
        <div className="lg:col-span-2 space-y-2">
          <div className="flex items-center justify-between text-xs text-gray-500 font-medium px-1">
            <span>Interactive Canvas ({data.zones.length} zones)</span>
            <span className="text-indigo-600 font-medium">Drag to draw new zone</span>
          </div>

          {data.image_url ? (
            <div
              ref={imageContainerRef}
              onMouseDown={handleMouseDownImage}
              onMouseMove={handleMouseMoveImage}
              onMouseUp={handleMouseUpImage}
              className="relative w-full overflow-hidden rounded-2xl border-2 border-indigo-200 shadow-sm bg-gray-100 cursor-crosshair select-none"
              style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
            >
              <img
                src={data.image_url}
                alt="Hotspot Question Canvas"
                className="w-full h-auto block pointer-events-none select-none"
                draggable={false}
              />

              {data.zones.map((zone, idx) => {
                const isSelected = selectedZoneId === zone.id;
                return (
                  <div
                    key={zone.id}
                    data-hotspot-zone="true"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedZoneId(zone.id);
                    }}
                    className={`absolute transition-all cursor-pointer group rounded-md flex items-start justify-between p-1 select-none ${
                      zone.isCorrect
                        ? isSelected
                          ? 'border-4 border-emerald-500 bg-emerald-500/35 z-30 ring-2 ring-emerald-300'
                          : 'border-2 border-emerald-500 bg-emerald-500/20 hover:bg-emerald-500/30 z-10'
                        : isSelected
                          ? 'border-4 border-indigo-600 bg-indigo-600/35 z-30 ring-2 ring-indigo-300'
                          : 'border-2 border-dashed border-indigo-400 bg-indigo-400/15 hover:bg-indigo-400/25 z-10'
                    }`}
                    style={{
                      left: `${zone.x}%`,
                      top: `${zone.y}%`,
                      width: `${zone.width}%`,
                      height: `${zone.height}%`
                    }}
                    title={`${zone.label || `Zone ${idx + 1}`} (${zone.isCorrect ? 'Correct Answer' : 'Distractor'})`}
                  >
                    <span
                      className={`text-[10px] font-bold px-1.5 py-0.5 rounded leading-none truncate max-w-[85%] select-none ${
                        zone.isCorrect
                          ? 'bg-emerald-600 text-white'
                          : 'bg-indigo-600 text-white'
                      }`}
                    >
                      {zone.label || `#${idx + 1}`}
                    </span>

                    <button
                      type="button"
                      onClick={(e) => handleRemoveZone(zone.id, e)}
                      className="opacity-0 group-hover:opacity-100 hover:bg-red-600 hover:text-white bg-white/90 text-red-600 rounded p-0.5 shadow-sm transition-all"
                      title="Delete Zone"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}

              {isDrawing && currentDraw && (
                <div
                  className="absolute border-2 border-dashed border-indigo-600 bg-indigo-500/30 pointer-events-none z-40 rounded"
                  style={{
                    left: `${currentDraw.x}%`,
                    top: `${currentDraw.y}%`,
                    width: `${currentDraw.width}%`,
                    height: `${currentDraw.height}%`
                  }}
                />
              )}
            </div>
          ) : (
            <div className="p-4 bg-white border border-gray-200 rounded-2xl">
              <ImageDropzone
                value={data.image_url || ''}
                onChange={(url) => onChange({ image_url: url })}
                label="Hotspot Diagram / Image"
                helperText="Upload or drag-and-drop the diagram on which students will click hotspots"
                required={true}
              />
            </div>
          )}
        </div>

        {/* Zone Inspector */}
        <div className="space-y-4 bg-gray-50 p-4 rounded-2xl border border-gray-200">
          <h4 className="text-xs font-bold uppercase tracking-wider text-gray-700 flex items-center justify-between">
            <span>Selected Zone Inspector</span>
            {selectedZoneId && (
              <button
                type="button"
                onClick={() => setSelectedZoneId(null)}
                className="text-gray-400 hover:text-gray-600 text-[11px] font-normal"
              >
                Deselect
              </button>
            )}
          </h4>

          {(() => {
            const selectedZone = data.zones.find(z => z.id === selectedZoneId);
            if (!selectedZone) {
              return (
                <div className="py-8 text-center text-xs text-gray-500">
                  <p>Click on any zone in the image or list below to inspect and configure its label and correctness.</p>
                </div>
              );
            }

            return (
              <div className="space-y-3">
                <div>
                  <label className="text-xs font-bold text-gray-700 block mb-1">Zone Label</label>
                  <input
                    type="text"
                    value={selectedZone.label}
                    onChange={(e) => handleUpdateZone(selectedZone.id, { label: e.target.value })}
                    className="w-full bg-white px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                    placeholder="e.g. URL, Search bar"
                  />
                </div>

                <div className="pt-2 border-t border-gray-200">
                  <label className="flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={!!selectedZone.isCorrect}
                      onChange={(e) => handleUpdateZone(selectedZone.id, { isCorrect: e.target.checked })}
                      className="w-4 h-4 text-emerald-600 rounded focus:ring-emerald-500 border-gray-300"
                    />
                    <span className="text-sm font-bold text-gray-800">
                      Correct Target Zone (Answer)
                    </span>
                  </label>
                  <p className="text-[11px] text-gray-500 mt-1 pl-6">
                    When checked, player clicking this area receives credit.
                  </p>
                </div>

                <div className="pt-2 border-t border-gray-200 space-y-2">
                  <span className="text-xs font-bold text-gray-700 block">Position & Size (%)</span>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <span className="text-gray-500 text-[10px] block">X (Left)</span>
                      <input
                        type="number"
                        step="0.1"
                        value={Number((selectedZone.x ?? selectedZone.seedX ?? 0).toFixed(2))}
                        onChange={(e) => handleUpdateZone(selectedZone.id, { x: Number(e.target.value) })}
                        className="w-full bg-white px-2 py-1 border border-gray-300 rounded text-xs"
                      />
                    </div>
                    <div>
                      <span className="text-gray-500 text-[10px] block">Y (Top)</span>
                      <input
                        type="number"
                        step="0.1"
                        value={Number((selectedZone.y ?? selectedZone.seedY ?? 0).toFixed(2))}
                        onChange={(e) => handleUpdateZone(selectedZone.id, { y: Number(e.target.value) })}
                        className="w-full bg-white px-2 py-1 border border-gray-300 rounded text-xs"
                      />
                    </div>
                    <div>
                      <span className="text-gray-500 text-[10px] block">Width</span>
                      <input
                        type="number"
                        step="0.1"
                        value={Number((selectedZone.width ?? 10).toFixed(2))}
                        onChange={(e) => handleUpdateZone(selectedZone.id, { width: Number(e.target.value) })}
                        className="w-full bg-white px-2 py-1 border border-gray-300 rounded text-xs"
                      />
                    </div>
                    <div>
                      <span className="text-gray-500 text-[10px] block">Height</span>
                      <input
                        type="number"
                        step="0.1"
                        value={Number((selectedZone.height ?? 10).toFixed(2))}
                        onChange={(e) => handleUpdateZone(selectedZone.id, { height: Number(e.target.value) })}
                        className="w-full bg-white px-2 py-1 border border-gray-300 rounded text-xs"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => handleRemoveZone(selectedZone.id)}
                    className="w-full py-1.5 px-3 bg-red-50 text-red-600 hover:bg-red-100 rounded-lg text-xs font-bold transition-colors"
                  >
                    Delete This Zone
                  </button>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* List of All Zones */}
      <div className="space-y-2 pt-2">
        <span className="text-xs font-bold text-gray-700 uppercase tracking-wider block">
          All Configured Zones ({data.zones.length})
        </span>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {data.zones.map((zone, idx) => (
            <div
              key={zone.id}
              onClick={() => setSelectedZoneId(zone.id)}
              className={`flex items-center justify-between p-2.5 rounded-xl border text-sm transition-all cursor-pointer ${
                selectedZoneId === zone.id
                  ? 'border-indigo-500 bg-indigo-50/50 shadow-sm'
                  : 'border-gray-200 bg-white hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={(e) => handleToggleZoneCorrect(zone.id, e)}
                  className={`p-1 rounded transition-colors ${
                    zone.isCorrect
                      ? 'text-emerald-600 hover:text-emerald-700'
                      : 'text-gray-300 hover:text-gray-500'
                  }`}
                  title={zone.isCorrect ? 'Correct Answer' : 'Distractor'}
                >
                  {zone.isCorrect ? (
                    <CheckSquare className="w-5 h-5" />
                  ) : (
                    <Square className="w-5 h-5" />
                  )}
                </button>
                <div className="truncate">
                  <span className="font-semibold text-gray-800 block truncate">
                    {zone.label || `Zone #${idx + 1}`}
                  </span>
                  <span className="text-[11px] text-gray-400 block">
                    x: {(zone.x ?? zone.seedX ?? 0).toFixed(1)}%, y: {(zone.y ?? zone.seedY ?? 0).toFixed(1)}% | {(zone.width ?? 10).toFixed(1)}×{(zone.height ?? 10).toFixed(1)}%
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0 ml-2">
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    zone.isCorrect
                      ? 'bg-emerald-100 text-emerald-800'
                      : 'bg-gray-100 text-gray-600'
                  }`}
                >
                  {zone.isCorrect ? 'Correct' : 'Distractor'}
                </span>
                <button
                  type="button"
                  onClick={(e) => handleRemoveZone(zone.id, e)}
                  className="p-1 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                  title="Remove Zone"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
