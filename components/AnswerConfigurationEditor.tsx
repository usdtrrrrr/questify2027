'use client';

import React, { useState, useRef } from 'react';
import { 
  ArrowLeftRight, 
  ArrowUp, 
  ArrowDown, 
  Plus, 
  Trash2, 
  CheckSquare, 
  Square, 
  Crosshair 
} from 'lucide-react';
import { HotspotZone } from '@/lib/types';

export interface AnswerEditorData {
  question_type: string;
  image_url?: string;
  options: string[];
  correct_answer: string[];
  statements: string[];
  matching_pairs: { sideA: string; sideB: string }[];
  zones: HotspotZone[];
}

interface AnswerConfigurationEditorProps {
  data: AnswerEditorData;
  onChange: (updates: Partial<AnswerEditorData>) => void;
}

export function AnswerConfigurationEditor({ data, onChange }: AnswerConfigurationEditorProps) {
  // Hotspot-specific interactive state
  const [selectedZoneId, setSelectedZoneId] = useState<string | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [drawStart, setDrawStart] = useState<{ x: number; y: number } | null>(null);
  const [currentDraw, setCurrentDraw] = useState<{ x: number; y: number; width: number; height: number } | null>(null);
  const imageContainerRef = useRef<HTMLDivElement>(null);

  // --- Choice Handlers ---
  const handleOptionChange = (index: number, value: string) => {
    const oldVal = data.options[index];
    const newOptions = [...data.options];
    newOptions[index] = value;

    let newCorrect = [...data.correct_answer];
    if (newCorrect.includes(oldVal)) {
      newCorrect = newCorrect.map(c => (c === oldVal ? value : c));
    }
    onChange({ options: newOptions, correct_answer: newCorrect });
  };

  const handleAddOption = () => {
    const newOpt = `Option ${data.options.length + 1}`;
    onChange({ options: [...data.options, newOpt] });
  };

  const handleRemoveOption = (index: number) => {
    const removedOpt = data.options[index];
    const newOptions = data.options.filter((_, i) => i !== index);
    const newCorrect = data.correct_answer.filter(c => c !== removedOpt);
    onChange({ options: newOptions, correct_answer: newCorrect });
  };

  const handleToggleCorrectOption = (opt: string) => {
    if (data.question_type === 'single_choice') {
      onChange({ correct_answer: [opt] });
    } else {
      if (data.correct_answer.includes(opt)) {
        onChange({ correct_answer: data.correct_answer.filter(c => c !== opt) });
      } else {
        onChange({ correct_answer: [...data.correct_answer, opt] });
      }
    }
  };

  // --- Multiple True / False & Matrix Choice Handlers ---
  const handleStatementChange = (index: number, text: string) => {
    const newStatements = [...data.statements];
    newStatements[index] = text;
    onChange({ statements: newStatements });
  };

  const handleStatementTruthToggle = (index: number, isOpt1: boolean) => {
    const opt1 = data.options?.[0] || (data.question_type === 'matrix_choice' ? 'Đúng' : 'True');
    const opt2 = data.options?.[1] || (data.question_type === 'matrix_choice' ? 'Sai' : 'False');
    const newAnswers = [...data.correct_answer];
    while (newAnswers.length < data.statements.length) {
      newAnswers.push(opt1);
    }
    newAnswers[index] = isOpt1 ? opt1 : opt2;
    onChange({ correct_answer: newAnswers });
  };

  const handleAddStatement = () => {
    const opt1 = data.options?.[0] || (data.question_type === 'matrix_choice' ? 'Đúng' : 'True');
    const newStatements = [...data.statements, `Statement ${data.statements.length + 1}`];
    const newAnswers = [...data.correct_answer];
    while (newAnswers.length < data.statements.length) {
      newAnswers.push(opt1);
    }
    newAnswers.push(opt1);
    onChange({ statements: newStatements, correct_answer: newAnswers });
  };

  const handleRemoveStatement = (index: number) => {
    const newStatements = data.statements.filter((_, i) => i !== index);
    const newAnswers = data.correct_answer.filter((_, i) => i !== index);
    onChange({ statements: newStatements, correct_answer: newAnswers });
  };

  // --- Matching Handlers ---
  const handlePairChange = (index: number, side: 'sideA' | 'sideB', value: string) => {
    const newPairs = [...data.matching_pairs];
    newPairs[index] = { ...newPairs[index], [side]: value };
    onChange({ matching_pairs: newPairs });
  };

  const handleAddPair = () => {
    const newPairs = [
      ...data.matching_pairs,
      { sideA: `Item ${data.matching_pairs.length + 1}`, sideB: `Match ${data.matching_pairs.length + 1}` }
    ];
    onChange({ matching_pairs: newPairs });
  };

  const handleRemovePair = (index: number) => {
    const newPairs = data.matching_pairs.filter((_, i) => i !== index);
    onChange({ matching_pairs: newPairs });
  };

  const handleSwapPair = (index: number) => {
    const newPairs = [...data.matching_pairs];
    const pair = newPairs[index];
    newPairs[index] = { sideA: pair.sideB, sideB: pair.sideA };
    onChange({ matching_pairs: newPairs });
  };

  // --- Ordering Handlers ---
  const handleOrderingItemChange = (index: number, value: string) => {
    const newOptions = [...data.options];
    newOptions[index] = value;
    onChange({ options: newOptions, correct_answer: newOptions });
  };

  const handleAddOrderingItem = () => {
    const newOptions = [...data.options, `Step ${data.options.length + 1}`];
    onChange({ options: newOptions, correct_answer: newOptions });
  };

  const handleRemoveOrderingItem = (index: number) => {
    const newOptions = data.options.filter((_, i) => i !== index);
    onChange({ options: newOptions, correct_answer: newOptions });
  };

  const handleMoveOrderingItem = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= data.options.length) return;
    const newOptions = [...data.options];
    const [moved] = newOptions.splice(index, 1);
    newOptions.splice(targetIndex, 0, moved);
    onChange({ options: newOptions, correct_answer: newOptions });
  };

  // --- Hotspot Handlers ---
  const handleAddZone = () => {
    const newZone: HotspotZone = {
      id: `zone_${Date.now()}`,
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

  const getRelativeCoordinates = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!imageContainerRef.current) return { x: 0, y: 0 };
    const rect = imageContainerRef.current.getBoundingClientRect();
    const clientX = e.clientX;
    const clientY = e.clientY;
    const x = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((clientY - rect.top) / rect.height) * 100));
    return { x, y };
  };

  const handleMouseDownImage = (e: React.MouseEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('[data-hotspot-zone="true"]')) {
      return;
    }
    const coords = getRelativeCoordinates(e);
    setIsDrawing(true);
    setDrawStart(coords);
    setCurrentDraw({ x: coords.x, y: coords.y, width: 0, height: 0 });
    setSelectedZoneId(null);
  };

  const handleMouseMoveImage = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isDrawing || !drawStart) return;
    const current = getRelativeCoordinates(e);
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
          id: `zone_${Date.now()}`,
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
    <div className="space-y-4">
      {/* 1. Single / Multiple Choice */}
      {['single_choice', 'multiple_choice'].includes(data.question_type) && (
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-gray-700">Options</span>
            <button 
              type="button"
              onClick={handleAddOption}
              className="text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-colors"
            >
              + Add Option
            </button>
          </div>
          {data.options.length === 0 && (
            <p className="text-sm text-gray-500 italic">No options added yet. Click &quot;+ Add Option&quot; to add one.</p>
          )}
          {data.options.map((opt, i) => {
            const isCorrect = data.correct_answer.includes(opt);
            const isRadio = data.question_type === 'single_choice';

            return (
              <div key={i} className="flex items-center gap-3">
                <input
                  type={isRadio ? 'radio' : 'checkbox'}
                  name="correct_answer_choice"
                  checked={isCorrect}
                  onChange={() => handleToggleCorrectOption(opt)}
                  className="w-5 h-5 text-indigo-600 focus:ring-indigo-500 rounded border-gray-300 cursor-pointer"
                  title="Mark as correct answer"
                />
                <input
                  type="text"
                  value={opt}
                  onChange={(e) => handleOptionChange(i, e.target.value)}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-xl focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm"
                  placeholder={`Option ${i + 1}`}
                />
                <button 
                  type="button"
                  onClick={() => handleRemoveOption(i)}
                  className="p-2 text-gray-400 hover:text-red-600 transition-colors"
                  title="Remove option"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* 2. Multiple True / False & Matrix Choice */}
      {['multiple_true_false', 'matrix_choice'].includes(data.question_type) && (
        <div className="space-y-4">
          {/* Custom Matrix Choice Column Labels */}
          {data.question_type === 'matrix_choice' && (
            <div className="p-3 bg-indigo-50/60 rounded-xl border border-indigo-100 flex flex-wrap items-center gap-3">
              <span className="text-xs font-bold text-indigo-950">Column Options:</span>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={data.options[0] || 'Đúng'}
                  onChange={(e) => {
                    const newOpts = [e.target.value, data.options[1] || 'Sai'];
                    onChange({ options: newOpts });
                  }}
                  placeholder="Option 1 (e.g. Đúng)"
                  className="bg-white px-2.5 py-1 border border-indigo-200 rounded-lg text-xs font-bold text-indigo-700 focus:ring-2 focus:ring-indigo-500 outline-none w-28"
                />
                <span className="text-gray-400 text-xs font-bold">/</span>
                <input
                  type="text"
                  value={data.options[1] || 'Sai'}
                  onChange={(e) => {
                    const newOpts = [data.options[0] || 'Đúng', e.target.value];
                    onChange({ options: newOpts });
                  }}
                  placeholder="Option 2 (e.g. Sai)"
                  className="bg-white px-2.5 py-1 border border-indigo-200 rounded-lg text-xs font-bold text-rose-700 focus:ring-2 focus:ring-indigo-500 outline-none w-28"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-bold text-gray-700">Statements & Answers</span>
            <button 
              type="button"
              onClick={handleAddStatement}
              className="text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-colors"
            >
              + Add Statement
            </button>
          </div>
          {data.statements.length === 0 && (
            <p className="text-sm text-gray-500 italic">No statements added yet. Click &quot;+ Add Statement&quot; to add one.</p>
          )}
          {data.statements.map((stmt, i) => {
            const opt1 = data.options?.[0] || (data.question_type === 'matrix_choice' ? 'Đúng' : 'True');
            const opt2 = data.options?.[1] || (data.question_type === 'matrix_choice' ? 'Sai' : 'False');
            const currentAnswer = data.correct_answer[i] || opt1;
            const isOpt1Selected = currentAnswer === opt1 || 
              (opt1.toLowerCase() === 'true' && currentAnswer.toLowerCase() === 'true') ||
              (opt1 === 'Đúng' && (currentAnswer === 'Đúng' || currentAnswer.toLowerCase() === 'true'));

            return (
              <div key={i} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-200">
                <span className="font-bold text-xs text-gray-500 w-6 shrink-0">{i + 1}.</span>
                <input
                  type="text"
                  value={stmt}
                  onChange={(e) => handleStatementChange(i, e.target.value)}
                  className="flex-1 bg-white px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm"
                  placeholder={`Statement ${i + 1}`}
                />
                <div className="flex items-center gap-1.5 shrink-0 justify-end">
                  <button
                    type="button"
                    onClick={() => handleStatementTruthToggle(i, true)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                      isOpt1Selected 
                        ? 'bg-emerald-600 text-white shadow-sm' 
                        : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    {opt1.toUpperCase()}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatementTruthToggle(i, false)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-black transition-all ${
                      !isOpt1Selected 
                        ? 'bg-rose-600 text-white shadow-sm' 
                        : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-100'
                    }`}
                  >
                    {opt2.toUpperCase()}
                  </button>
                  <button 
                    type="button"
                    onClick={() => handleRemoveStatement(i)}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors ml-1"
                    title="Remove statement"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 3. Matching */}
      {data.question_type === 'matching' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-2">
            <div>
              <span className="text-sm font-bold text-gray-700 block">Matching Pairs (Side A ↔ Side B)</span>
              <p className="text-xs text-gray-500">Each pair defined here will be the correct match.</p>
            </div>
            <button 
              type="button"
              onClick={handleAddPair}
              className="text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-colors"
            >
              + Add Pair
            </button>
          </div>
          {data.matching_pairs.length === 0 && (
            <p className="text-sm text-gray-500 italic">No matching pairs added yet. Click &quot;+ Add Pair&quot; to add one.</p>
          )}
          <div className="space-y-3">
            {data.matching_pairs.map((pair, i) => (
              <div key={i} className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-200">
                <span className="font-bold text-xs text-gray-500 w-6 shrink-0">{i + 1}.</span>
                <input
                  type="text"
                  value={pair.sideA}
                  onChange={(e) => handlePairChange(i, 'sideA', e.target.value)}
                  className="flex-1 bg-white px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm"
                  placeholder="Side A (e.g. Concept)"
                />
                <button
                  type="button"
                  onClick={() => handleSwapPair(i)}
                  className="p-1.5 self-center text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                  title="Swap Side A and Side B"
                >
                  <ArrowLeftRight className="w-4 h-4" />
                </button>
                <input
                  type="text"
                  value={pair.sideB}
                  onChange={(e) => handlePairChange(i, 'sideB', e.target.value)}
                  className="flex-1 bg-white px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm"
                  placeholder="Side B (e.g. Definition)"
                />
                <button 
                  type="button"
                  onClick={() => handleRemovePair(i)}
                  className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors self-center sm:self-auto"
                  title="Remove pair"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 4. Ordering */}
      {data.question_type === 'ordering' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between mb-1">
            <div>
              <span className="text-sm font-bold text-gray-700 block">Sequence Items (Correct Order)</span>
              <p className="text-xs text-amber-600 font-medium mt-0.5">
                This order IS the correct answer — the player will see these items shuffled.
              </p>
            </div>
            <button 
              type="button"
              onClick={handleAddOrderingItem}
              className="text-sm font-bold text-indigo-600 hover:text-indigo-700 transition-colors"
            >
              + Add Item
            </button>
          </div>
          
          {data.options.length === 0 && (
            <p className="text-sm text-gray-500 italic">No sequence items added yet. Click &quot;+ Add Item&quot; to add one.</p>
          )}
          
          <div className="space-y-3">
            {data.options.map((item, i) => (
              <div key={i} className="flex items-center gap-3 bg-gray-50 p-3 rounded-xl border border-gray-200">
                <div className="flex items-center justify-center w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 text-xs font-bold shrink-0">
                  {i + 1}
                </div>
                
                <input
                  type="text"
                  value={item}
                  onChange={(e) => handleOrderingItemChange(i, e.target.value)}
                  className="flex-1 bg-white px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all text-sm"
                  placeholder={`Step / Item ${i + 1}`}
                />

                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleMoveOrderingItem(i, 'up')}
                    disabled={i === 0}
                    className="p-1.5 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-500 rounded-lg transition-colors"
                    title="Move up"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleMoveOrderingItem(i, 'down')}
                    disabled={i === data.options.length - 1}
                    className="p-1.5 text-gray-500 hover:text-indigo-600 hover:bg-indigo-50 disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-gray-500 rounded-lg transition-colors"
                    title="Move down"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>
                  <button 
                    type="button"
                    onClick={() => handleRemoveOrderingItem(i)}
                    className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                    title="Remove item"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 5. Hotspot */}
      {data.question_type === 'hotspot' && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
            <div>
              <span className="text-sm font-bold text-gray-700 block">Hotspot Target Zones</span>
              <p className="text-xs text-indigo-600 font-medium mt-0.5">
                Click and drag across the image below to draw a new target zone, or click any zone to select and edit it.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAddZone}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg font-bold text-xs transition-colors"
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
                <div className="p-12 text-center border-2 border-dashed border-gray-300 rounded-2xl bg-gray-50">
                  <Crosshair className="w-10 h-10 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-gray-700">No Image URL specified</p>
                  <p className="text-xs text-gray-500 mt-1">
                    Enter an Image URL in the question settings above to view and draw hotspot zones.
                  </p>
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
                            value={Number(selectedZone.x.toFixed(2))}
                            onChange={(e) => handleUpdateZone(selectedZone.id, { x: Number(e.target.value) })}
                            className="w-full bg-white px-2 py-1 border border-gray-300 rounded text-xs"
                          />
                        </div>
                        <div>
                          <span className="text-gray-500 text-[10px] block">Y (Top)</span>
                          <input
                            type="number"
                            step="0.1"
                            value={Number(selectedZone.y.toFixed(2))}
                            onChange={(e) => handleUpdateZone(selectedZone.id, { y: Number(e.target.value) })}
                            className="w-full bg-white px-2 py-1 border border-gray-300 rounded text-xs"
                          />
                        </div>
                        <div>
                          <span className="text-gray-500 text-[10px] block">Width</span>
                          <input
                            type="number"
                            step="0.1"
                            value={Number(selectedZone.width.toFixed(2))}
                            onChange={(e) => handleUpdateZone(selectedZone.id, { width: Number(e.target.value) })}
                            className="w-full bg-white px-2 py-1 border border-gray-300 rounded text-xs"
                          />
                        </div>
                        <div>
                          <span className="text-gray-500 text-[10px] block">Height</span>
                          <input
                            type="number"
                            step="0.1"
                            value={Number(selectedZone.height.toFixed(2))}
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
                        x: {zone.x.toFixed(1)}%, y: {zone.y.toFixed(1)}% | {zone.width.toFixed(1)}×{zone.height.toFixed(1)}%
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
      )}
    </div>
  );
}

export function validateAndFormatQuestion(data: {
  question_text: string;
  category: string;
  points: number;
  explanation: string;
  image_url: string;
  required: boolean;
  question_type: string;
  options: string[];
  correct_answer: string[];
  statements: string[];
  matching_pairs: { sideA: string; sideB: string }[];
  zones: HotspotZone[];
}): { error?: string; payload?: any } {
  if (!data.question_text || !data.question_text.trim()) {
    return { error: 'Question text is required.' };
  }

  const payload: any = {
    question_text: data.question_text.trim(),
    text: data.question_text.trim(),
    category: data.category || 'General',
    points: Number(data.points) || 1,
    explanation: data.explanation ? data.explanation.trim() : '',
    image_url: data.image_url ? data.image_url.trim() : '',
    required: !!data.required,
    question_type: data.question_type,
    type: data.question_type
  };

  const qType = data.question_type;

  if (['single_choice', 'multiple_choice'].includes(qType)) {
    if (data.options.length < 2) {
      return { error: 'Please provide at least 2 options.' };
    }
    if (data.options.some(opt => !opt.trim())) {
      return { error: 'Option text cannot be empty.' };
    }
    if (data.correct_answer.length === 0) {
      return { error: 'Please select at least one correct answer.' };
    }
    const invalidAnswers = data.correct_answer.filter(ans => !data.options.includes(ans));
    if (invalidAnswers.length > 0) {
      return { error: 'One or more selected correct answers are not in the options list.' };
    }
    payload.options = data.options.map(opt => opt.trim());
    payload.correct_answer = data.correct_answer.map(ans => ans.trim());
  } else if (['multiple_true_false', 'matrix_choice'].includes(qType)) {
    if (data.statements.length === 0) {
      return { error: 'Please provide at least one statement.' };
    }
    if (data.statements.some(stmt => !stmt.trim())) {
      return { error: 'Statement text cannot be empty.' };
    }
    payload.statements = data.statements.map(stmt => stmt.trim());

    // Pull custom labels from existing data.options if present, falling back to ["True", "False"] (or ["Đúng", "Sai"] for matrix_choice)
    let opt1 = 'True';
    let opt2 = 'False';
    if (Array.isArray(data.options) && data.options.length >= 2 && data.options[0]?.trim() && data.options[1]?.trim()) {
      opt1 = data.options[0].trim();
      opt2 = data.options[1].trim();
    } else if (Array.isArray(data.options) && data.options.length === 1 && data.options[0]?.trim()) {
      opt1 = data.options[0].trim();
      opt2 = opt1.toLowerCase() === 'đúng' ? 'Sai' : 'False';
    } else if (qType === 'matrix_choice') {
      opt1 = 'Đúng';
      opt2 = 'Sai';
    }
    payload.options = [opt1, opt2];

    payload.correct_answer = data.statements.map((_, i) => {
      const val = data.correct_answer[i];
      if (!val) return opt1;
      const strVal = String(val).trim();
      if (
        strVal.toLowerCase() === opt1.toLowerCase() ||
        (opt1.toLowerCase() === 'true' && strVal.toLowerCase() === 'true') ||
        (opt1 === 'Đúng' && (strVal === 'Đúng' || strVal.toLowerCase() === 'true'))
      ) {
        return opt1;
      }
      if (
        strVal.toLowerCase() === opt2.toLowerCase() ||
        (opt2.toLowerCase() === 'false' && strVal.toLowerCase() === 'false') ||
        (opt2 === 'Sai' && (strVal === 'Sai' || strVal.toLowerCase() === 'false'))
      ) {
        return opt2;
      }
      return strVal;
    });
  } else if (qType === 'matching') {
    if (data.matching_pairs.length < 2) {
      return { error: 'Matching questions require at least 2 pairs.' };
    }
    if (data.matching_pairs.some(p => !p.sideA.trim() || !p.sideB.trim())) {
      return { error: 'Both sides of each matching pair must be filled out.' };
    }
    payload.options = [];
    payload.correct_answer = data.matching_pairs.map(p => `${p.sideA.trim()}|${p.sideB.trim()}`);
  } else if (qType === 'ordering') {
    if (data.options.length < 2) {
      return { error: 'Ordering questions require at least 2 items.' };
    }
    if (data.options.some(item => !item.trim())) {
      return { error: 'Ordering items cannot be empty.' };
    }
    const trimmedItems = data.options.map(item => item.trim());
    payload.options = trimmedItems;
    payload.correct_answer = trimmedItems;
  } else if (qType === 'hotspot') {
    if (!data.image_url || !data.image_url.trim()) {
      return { error: 'Hotspot questions require an Image URL.' };
    }
    if (data.zones.length === 0) {
      return { error: 'Hotspot questions require at least one target zone.' };
    }
    const hasCorrect = data.zones.some(z => !!z.isCorrect);
    if (!hasCorrect) {
      return { error: 'At least one zone must have isCorrect: true.' };
    }
    payload.zones = data.zones.map(z => ({
      id: z.id,
      label: z.label.trim() || 'Target Zone',
      x: Number(z.x),
      y: Number(z.y),
      width: Number(z.width),
      height: Number(z.height),
      isCorrect: !!z.isCorrect
    }));
    payload.options = [];
    payload.correct_answer = [];
  }

  return { payload };
}
