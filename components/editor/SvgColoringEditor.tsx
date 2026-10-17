'use client';

import React, { useState, useRef, useCallback, useMemo } from 'react';
import { AnswerEditorData, HotspotZone } from '@/lib/types';
import { SvgColoringIllustration } from '@/components/renderers/SvgColoringIllustration';
import { getRelativeContainerCoordinates } from '@/hooks/useCanvasCoordinates';
import { resolveImageSrc } from '@/lib/utils/resolveImageSrc';
import { QuestionImageFallback } from '@/components/ui/QuestionImageFallback';
import {
  Paintbrush,
  RotateCcw,
  Image as ImageIcon,
  Trash2,
  MapPin,
  Sparkles,
  Info,
  CheckCircle2,
  Plus,
  AlertCircle
} from 'lucide-react';

const PALETTE_COLORS = [
  { name: 'Indigo Blue', hex: '#6366F1' },
  { name: 'Electric Cyan', hex: '#06B6D4' },
  { name: 'Emerald Green', hex: '#10B981' },
  { name: 'Sunny Amber', hex: '#F59E0B' },
  { name: 'Coral Rose', hex: '#F43F5E' },
  { name: 'Purple Neon', hex: '#A855F7' },
  { name: 'Deep Sapphire', hex: '#3B82F6' },
  { name: 'Tangerine', hex: '#F97316' },
  { name: 'Charcoal', hex: '#334155' },
];

interface SvgColoringEditorProps {
  data: AnswerEditorData;
  onChange: (updates: Partial<AnswerEditorData>) => void;
}

export function SvgColoringEditor({ data, onChange }: SvgColoringEditorProps) {
  const [activeColor, setActiveColor] = useState<string>(PALETTE_COLORS[0].hex);
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [draggingZoneId, setDraggingZoneId] = useState<string | null>(null);
  const [imgError, setImgError] = useState(false);
  const imageContainerRef = useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setImgError(false);
  }, [data.image_url]);

  // SVG Sandbox state (when no image_url is provided)
  const [previewFills, setPreviewFills] = useState<Record<string, string>>({
    'robot-head': '#6366F1',
    'robot-chest': '#3B82F6',
    'robot-core': '#F59E0B',
  });

  const zones: HotspotZone[] = useMemo(() => Array.isArray(data.zones) ? data.zones : [], [data.zones]);

  const handleImageClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    if (draggingZoneId) return;
    if (!imageContainerRef.current) return;

    const { x: seedX, y: seedY } = getRelativeContainerCoordinates(e, imageContainerRef);

    const newZoneNumber = zones.length + 1;
    const newZoneId = `zone_${newZoneNumber}_${Math.random().toString(36).substring(2, 9)}`;
    const newZone: HotspotZone = {
      id: newZoneId,
      label: `Zone ${newZoneNumber}`,
      seedX,
      seedY,
      x: seedX,
      y: seedY,
      width: 10,
      height: 10,
      isCorrect: true,
      correctColor: activeColor
    };

    onChange({
      zones: [...zones, newZone]
    });
    setSelectedZoneId(newZone.id);
  }, [activeColor, draggingZoneId, onChange, zones]);

  const handleUpdateZone = (zoneId: string, updates: Partial<HotspotZone>) => {
    onChange({
      zones: zones.map(z => z.id === zoneId ? { ...z, ...updates } : z)
    });
  };

  const handleRemoveZone = (zoneId: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    onChange({
      zones: zones.filter(z => z.id !== zoneId)
    });
    if (selectedZoneId === zoneId) {
      setSelectedZoneId(null);
    }
  };

  const handleClearAllZones = () => {
    onChange({ zones: [] });
    setSelectedZoneId(null);
  };

  // Seed Point Dragging Handler
  const handleMarkerMouseDown = (zoneId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedZoneId(zoneId);
    setDraggingZoneId(zoneId);

    const handleMouseMove = (moveEvent: MouseEvent) => {
      if (!imageContainerRef.current) return;
      const { x: seedX, y: seedY } = getRelativeContainerCoordinates(moveEvent, imageContainerRef);

      onChange({
        zones: zones.map(z => z.id === zoneId ? { ...z, seedX, seedY, x: seedX, y: seedY } : z)
      });
    };

    const handleMouseUp = () => {
      setDraggingZoneId(null);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  // Vector preview click handler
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

  // If an Image URL is provided, show click-to-place seed points authoring interface
  if (data.image_url) {
    return (
      <div className="space-y-6" id="svg-coloring-authoring-container">
        {/* Banner */}
        <div className="bg-primary/5 border border-primary/20 p-4 rounded-2xl flex items-start gap-3">
          <Sparkles className="w-5 h-5 text-primary shrink-0 mt-0.5" />
          <div className="text-xs text-ink space-y-1">
            <p className="font-bold text-sm text-ink">
              Interactive Click-to-Place Coloring Authoring
            </p>
            <p className="text-slate-500">
              Click anywhere on the image below to place a <strong>Seed Point</strong> for a coloring section.
              Select the <strong>Correct Color</strong> for each zone from the palette. During the quest, learners will click on these regions to flood-fill and match your expected colors.
            </p>
          </div>
        </div>

        {/* Global Palette Bar */}
        <div className="p-4 bg-white border border-slate-200 rounded-2xl shadow-sm space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Paintbrush className="w-4 h-4 text-primary" />
              <span className="text-xs font-bold text-ink uppercase tracking-wider">
                Default Placement Color
              </span>
            </div>
            <span className="text-xs font-medium text-slate-500">
              Active: {PALETTE_COLORS.find(c => c.hex.toLowerCase() === activeColor.toLowerCase())?.name || activeColor}
            </span>
          </div>

          <div className="flex items-center flex-wrap gap-2 pt-1">
            {PALETTE_COLORS.map(swatch => {
              const isSelected = activeColor.toLowerCase() === swatch.hex.toLowerCase();
              return (
                <button
                  key={swatch.hex}
                  type="button"
                  onClick={() => setActiveColor(swatch.hex)}
                  title={`${swatch.name} (${swatch.hex})`}
                  className={`group relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all duration-200 ${
                    isSelected
                      ? 'border-primary bg-primary/10 text-primary ring-2 ring-primary/20 shadow-xs'
                      : 'border-slate-200 bg-slate-50/60 hover:bg-slate-100 text-ink'
                  }`}
                >
                  <span
                    className="w-3.5 h-3.5 rounded-full border border-black/10 shadow-xs shrink-0"
                    style={{ backgroundColor: swatch.hex }}
                  />
                  <span>{swatch.name}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Interactive Seed Point Canvas on Image */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-ink uppercase tracking-wider flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-primary" />
              Click Image to Place Seed Points ({zones.length} placed)
            </label>
            {zones.length > 0 && (
              <button
                type="button"
                onClick={handleClearAllZones}
                className="text-xs font-semibold text-danger hover:text-danger/90 flex items-center gap-1 hover:underline transition-colors"
              >
                <Trash2 className="w-3 h-3" /> Clear All Zones
              </button>
            )}
          </div>

          <div
            ref={imageContainerRef}
            onClick={handleImageClick}
            className="relative w-full max-w-2xl mx-auto rounded-xl overflow-hidden border-2 border-dashed border-primary/30 hover:border-primary bg-gray-900/5 cursor-crosshair select-none shadow-xs group"
            style={{ minHeight: '320px' }}
          >
            {/* Base Uploaded Image or Error Fallback */}
            {imgError ? (
              <div className="py-12 flex justify-center">
                <QuestionImageFallback className="my-4" />
              </div>
            ) : (
              <img
                src={resolveImageSrc(data.image_url)}
                alt="Coloring template"
                crossOrigin="anonymous"
                onError={() => setImgError(true)}
                className="w-full h-auto object-contain block pointer-events-none"
              />
            )}

            {/* Floating helper badge */}
            <div className="absolute top-3 left-3 pointer-events-none bg-black/60 backdrop-blur-xs text-white text-[11px] font-semibold px-2.5 py-1 rounded-md flex items-center gap-1.5 shadow-sm opacity-90 group-hover:opacity-100 transition-opacity">
              <MapPin className="w-3 h-3 text-indigo-400" />
              Click anywhere on the image to place a seed point
            </div>

            {/* Placed Seed Point Markers */}
            {zones.map((zone, idx) => {
              const isSelected = selectedZoneId === zone.id;
              const posX = zone.seedX ?? zone.x ?? 50;
              const posY = zone.seedY ?? zone.y ?? 50;
              const color = zone.correctColor || '#6366F1';

              return (
                <div
                  key={zone.id}
                  onMouseDown={(e) => handleMarkerMouseDown(zone.id, e)}
                  onClick={(e) => {
                    e.stopPropagation();
                    setSelectedZoneId(zone.id);
                  }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 cursor-grab active:cursor-grabbing transition-transform ${
                    isSelected ? 'scale-125 z-30' : 'hover:scale-115 z-20'
                  }`}
                  style={{
                    left: `${posX}%`,
                    top: `${posY}%`
                  }}
                  title={`${zone.label}: Seed (${posX}%, ${posY}%) - ${color}`}
                >
                  <div className="relative flex flex-col items-center">
                    {/* Visual Marker Pin */}
                    <div
                      className={`w-7 h-7 rounded-full border-2 flex items-center justify-center font-black text-[11px] shadow-md transition-all ${
                        isSelected
                          ? 'border-white ring-3 ring-indigo-500 text-white ring-offset-1'
                          : 'border-white text-white'
                      }`}
                      style={{ backgroundColor: color }}
                    >
                      {idx + 1}
                    </div>

                    {/* Zone Label Tooltip */}
                    <span
                      className={`mt-1 px-1.5 py-0.5 rounded text-[10px] font-bold whitespace-nowrap shadow-xs border transition-all ${
                        isSelected
                          ? 'bg-indigo-900 text-white border-indigo-700'
                          : 'bg-white/95 text-gray-800 border-gray-300'
                      }`}
                    >
                      {zone.label || `Zone ${idx + 1}`}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Placed Zones List & Color Pickers */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold text-ink uppercase tracking-wider flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-primary" />
              Placed Zones & Correct Colors ({zones.length})
            </h4>
            <span className="text-[11px] text-slate-500">
              Each zone must be colored with its designated correct color to receive credit.
            </span>
          </div>

          {zones.length === 0 ? (
            <div className="p-8 text-center bg-slate-50/60 border-2 border-dashed border-slate-200 rounded-2xl space-y-2">
              <MapPin className="w-8 h-8 text-slate-500 mx-auto" />
              <p className="text-sm font-semibold text-ink">No seed points placed yet</p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Click on the worksheet image above to define coloring regions. A seed point marks the connected area that will be flood-filled when learners tap it.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3">
              {zones.map((zone, idx) => {
                const isSelected = selectedZoneId === zone.id;
                const zoneColor = zone.correctColor || PALETTE_COLORS[0].hex;

                return (
                  <div
                    key={zone.id}
                    onClick={() => setSelectedZoneId(zone.id)}
                    className={`flex items-center justify-between p-3 rounded-2xl border bg-white shadow-sm hover:shadow-md hover:border-primary/30 transition-all duration-200 cursor-pointer ${
                      isSelected
                        ? 'border-primary ring-2 ring-primary/20 bg-primary/5 shadow-md'
                        : 'border-slate-200'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 w-full">
                      {/* Left: Index badge, Label, and Coordinates */}
                      <div className="flex items-center gap-2.5 flex-1 min-w-0">
                        <span
                          className="w-6 h-6 rounded-full text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs"
                          style={{ backgroundColor: zoneColor }}
                        >
                          {idx + 1}
                        </span>

                        <div className="flex-1 min-w-0">
                          <input
                            type="text"
                            value={zone.label}
                            onChange={(e) => handleUpdateZone(zone.id, { label: e.target.value })}
                            placeholder={`Zone ${idx + 1}`}
                            className="bg-slate-50/70 focus:bg-white text-ink px-3 py-2 border border-transparent focus:border-primary rounded-xl outline-none transition-all duration-200 text-sm font-medium w-full"
                          />
                        </div>

                        <span className="text-[11px] font-mono text-slate-500 shrink-0 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200">
                          ({zone.seedX ?? zone.x}%, {zone.seedY ?? zone.y}%)
                        </span>
                      </div>

                      {/* Right: Color Picker from Palette & Delete button */}
                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center gap-1 bg-slate-100/70 p-1.5 rounded-xl border border-slate-200">
                          {PALETTE_COLORS.map(swatch => {
                            const isZoneColor = zoneColor.toLowerCase() === swatch.hex.toLowerCase();
                            return (
                              <button
                                key={swatch.hex}
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleUpdateZone(zone.id, { correctColor: swatch.hex });
                                }}
                                title={`Set correct color: ${swatch.name} (${swatch.hex})`}
                                className={`w-5 h-5 rounded-full border transition-transform ${
                                  isZoneColor
                                    ? 'ring-2 ring-primary ring-offset-1 scale-110 border-white'
                                    : 'border-black/10 hover:scale-110 opacity-70 hover:opacity-100'
                                }`}
                                style={{ backgroundColor: swatch.hex }}
                              />
                            );
                          })}
                        </div>

                        <button
                          type="button"
                          onClick={(e) => handleRemoveZone(zone.id, e)}
                          title="Delete Zone"
                          className="p-2 text-slate-500 hover:text-danger hover:bg-danger/10 rounded-xl transition-all duration-200"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Pure vector SVG fallback mode (when no image_url is provided)
  return (
    <div className="space-y-6">
      <div className="bg-primary/5 border border-primary/20 p-4 rounded-2xl flex items-start gap-3">
        <Info className="w-5 h-5 text-primary shrink-0 mt-0.5" />
        <div className="text-xs text-ink space-y-1">
          <p className="font-bold text-sm text-ink">
            Interactive Vector Coloring & Target Identification
          </p>
          <p className="text-slate-500">
            No Image URL is currently provided, so learners are presented with the default vector illustration.
            To use click-to-place seed points on your own worksheet image, provide an Image URL in the question metadata.
          </p>
          <ul className="list-disc list-inside font-medium mt-1 space-y-0.5 text-primary">
            <li><strong>AI Robot</strong>: The designated target entity to color.</li>
            <li><strong>Girl & Puppy</strong>: Distractor entities that should remain uncolored.</li>
          </ul>
        </div>
      </div>

      {/* Interactive Testing Sandbox in Editor */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Paintbrush className="w-4 h-4 text-primary" />
            <span className="text-xs font-bold text-ink uppercase tracking-wide">
              Live Vector Preview & Test Swatches
            </span>
          </div>
          <button
            type="button"
            onClick={() => setPreviewFills({})}
            className="flex items-center gap-1 text-xs font-bold text-slate-500 hover:text-ink bg-slate-50 hover:bg-slate-100 px-2.5 py-1.5 rounded-xl border border-slate-200 transition-all duration-200"
          >
            <RotateCcw className="w-3 h-3" />
            Reset Sandbox
          </button>
        </div>

        <div className="flex items-center gap-2 p-2 bg-white rounded-2xl border border-slate-200 shadow-sm flex-wrap">
          {PALETTE_COLORS.map(swatch => (
            <button
              key={swatch.hex}
              type="button"
              onClick={() => setActiveColor(swatch.hex)}
              className={`w-6 h-6 rounded-full transition-transform ${
                activeColor.toLowerCase() === swatch.hex.toLowerCase()
                  ? 'ring-2 ring-primary ring-offset-2 scale-110'
                  : 'hover:scale-105'
              }`}
              style={{ backgroundColor: swatch.hex }}
              title={swatch.name}
            />
          ))}
          <span className="text-xs text-slate-500 font-medium ml-2">Click any path below to test coloring</span>
        </div>

        <SvgColoringIllustration
          pathColors={previewFills}
          onPathClick={handlePreviewClick}
        />
      </div>
    </div>
  );
}
