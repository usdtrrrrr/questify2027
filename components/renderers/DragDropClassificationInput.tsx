/**
 * @file DragDropClassificationInput.tsx
 * @description Drag-and-Drop & Tap-to-Place interactive classification input component.
 * Allows categorizing unsorted items from a Source Pool into multiple Target Zones.
 * Supports HTML5 native drag-and-drop for desktop and touch-friendly tap-to-place for mobile devices.
 */

'use client';

import React, { useState, useEffect, useSyncExternalStore, useMemo } from 'react';
import { X, Check } from 'lucide-react';

export interface ClassificationZone {
  id: string;
  label: string;
}

export interface ClassificationItem {
  id: string;
  text: string;
  correct_zone?: string;
}

export interface DragDropClassificationQuestion {
  id: string;
  classification_zones: ClassificationZone[];
  classification_items: ClassificationItem[];
  [key: string]: unknown;
}

export interface DragDropClassificationEvaluation {
  correct: boolean;
  correctAnswer: { itemId: string; correctZone: string }[];
  explanation?: string;
}

export interface DragDropClassificationInputProps {
  question: DragDropClassificationQuestion;
  value?: Record<string, string[]> | null | unknown;
  onChange: (val: Record<string, string[]>) => void;
  evaluation?: DragDropClassificationEvaluation | null;
  disabled?: boolean;
}

export function DragDropClassificationInput({
  question,
  value,
  onChange,
  evaluation,
  disabled
}: DragDropClassificationInputProps) {
  const [isTouch, setIsTouch] = useState(false);

  useEffect(() => {
    if (
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches))
    ) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setIsTouch(true);
    }
  }, []);

  const [draggedItem, setDraggedItem] = useState<string | null>(null);
  const [selectedItem, setSelectedItem] = useState<string | null>(null);
  const [dragOverZone, setDragOverZone] = useState<string | null>(null);

  const isEvaluated = Boolean(evaluation);
  const isInputDisabled = Boolean(disabled || isEvaluated);

  const zones = useMemo(
    () => (Array.isArray(question.classification_zones) ? question.classification_zones : []),
    [question.classification_zones]
  );

  const items = useMemo(
    () => (Array.isArray(question.classification_items) ? question.classification_items : []),
    [question.classification_items]
  );

  // Normalize current placements: Record<zoneId, string[]>
  const currentPlacements = useMemo<Record<string, string[]>>(() => {
    const map: Record<string, string[]> = {};
    zones.forEach(z => {
      map[z.id] = [];
    });

    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const valObj = value as Record<string, unknown>;
      zones.forEach(z => {
        const itemIds = valObj[z.id];
        if (Array.isArray(itemIds)) {
          map[z.id] = itemIds.map(String);
        }
      });
    }

    return map;
  }, [value, zones]);

  // Set of all placed item IDs across all zones
  const placedItemIds = useMemo(() => {
    const set = new Set<string>();
    Object.values(currentPlacements).forEach(list => {
      list.forEach(id => set.add(id));
    });
    return set;
  }, [currentPlacements]);

  // Items remaining in the Source Pool (not placed in any zone)
  const poolItems = useMemo(() => {
    return items.filter(it => !placedItemIds.has(it.id));
  }, [items, placedItemIds]);

  // Quick lookup map: itemId -> ClassificationItem
  const itemMap = useMemo(() => {
    const map = new Map<string, ClassificationItem>();
    items.forEach(it => map.set(it.id, it));
    return map;
  }, [items]);

  // Correct answer lookup map: itemId -> correctZone
  const correctZoneMap = useMemo(() => {
    const map = new Map<string, string>();
    if (isEvaluated && Array.isArray(evaluation?.correctAnswer)) {
      evaluation!.correctAnswer.forEach(ans => {
        if (ans && ans.itemId) {
          map.set(ans.itemId, ans.correctZone);
        }
      });
    }
    return map;
  }, [isEvaluated, evaluation]);

  // Move an item to a target zone
  const moveItemToZone = (itemId: string, targetZoneId: string) => {
    if (isInputDisabled) return;

    const nextPlacements: Record<string, string[]> = {};
    zones.forEach(z => {
      nextPlacements[z.id] = (currentPlacements[z.id] || []).filter(id => id !== itemId);
    });

    if (!nextPlacements[targetZoneId]) {
      nextPlacements[targetZoneId] = [];
    }
    nextPlacements[targetZoneId].push(itemId);

    onChange(nextPlacements);
    setSelectedItem(null);
  };

  // Return an item from its zone back to the Source Pool
  const removeItemFromZone = (itemId: string, e?: React.MouseEvent) => {
    if (isInputDisabled) return;
    if (e) e.stopPropagation();

    const nextPlacements: Record<string, string[]> = {};
    zones.forEach(z => {
      nextPlacements[z.id] = (currentPlacements[z.id] || []).filter(id => id !== itemId);
    });

    onChange(nextPlacements);
    if (selectedItem === itemId) {
      setSelectedItem(null);
    }
  };

  // Mobile item tap handler
  const handleItemClick = (itemId: string, e?: React.MouseEvent) => {
    if (isInputDisabled || !isTouch) return;
    if (e) e.stopPropagation();

    if (selectedItem === itemId) {
      setSelectedItem(null);
    } else {
      setSelectedItem(itemId);
    }
  };

  // Mobile zone tap handler
  const handleZoneClick = (zoneId: string) => {
    if (isInputDisabled || !isTouch || !selectedItem) return;
    moveItemToZone(selectedItem, zoneId);
  };

  const sortedCount = placedItemIds.size;
  const totalCount = items.length;

  return (
    <div
      id={`drag-drop-classification-container-${question.id}`}
      className="flex flex-col gap-6 w-full select-none"
      style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
    >
      {/* 1. PROGRESS INDICATOR (BEFORE CHECK) */}
      {!isEvaluated && (
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold uppercase tracking-wider text-primary">
            {isTouch
              ? selectedItem
                ? 'Tap a target zone to place the selected item'
                : 'Tap an item to select, then tap a zone'
              : 'Drag items from pool into target zones'}
          </span>
          <span className="text-xs font-bold text-slate-700 bg-primary/10 border border-primary/20 px-3 py-1 rounded-full">
            Sorted: <strong className="text-primary font-black">{sortedCount}</strong> / {totalCount}
          </span>
        </div>
      )}

      {/* 2. SOURCE POOL (FLEX-WRAP OF UNPLACED ITEMS) */}
      <div className="flex flex-col gap-2">
        <div className="text-xs font-black text-slate-700 uppercase tracking-wider px-1">
          Source Pool ({poolItems.length})
        </div>

        <div
          className={`p-4 rounded-2xl border-2 border-primary/20 bg-primary/5 flex flex-wrap gap-2.5 min-h-[5.5rem] items-center transition-all ${
            isTouch && selectedItem && placedItemIds.has(selectedItem) && !isInputDisabled
              ? 'border-primary/40 border-dashed cursor-pointer hover:bg-primary/10'
              : ''
          }`}
          onClick={() => {
            if (isTouch && selectedItem && placedItemIds.has(selectedItem)) {
              removeItemFromZone(selectedItem);
            }
          }}
        >
          {poolItems.length === 0 ? (
            <div className="w-full text-center text-xs font-semibold text-slate-400 py-3 italic">
              {isEvaluated ? 'All items were sorted.' : 'All items placed in zones!'}
            </div>
          ) : (
            poolItems.map(item => {
              const isSelected = !isInputDisabled && selectedItem === item.id;
              const isDragged = !isInputDisabled && draggedItem === item.id;

              let chipClasses =
                'inline-flex items-center gap-2 p-3 rounded-xl border-2 transition-all text-sm font-semibold select-none ';

              if (isEvaluated) {
                // Item left in Pool when evaluated: light gray border, considered incorrect/missed
                chipClasses += 'border-slate-200 bg-slate-100/80 text-slate-400 opacity-60';
              } else if (isDragged) {
                chipClasses += 'opacity-50 border-primary bg-primary/20';
              } else if (isSelected) {
                chipClasses +=
                  'border-primary bg-primary/15 text-primary shadow-sm ring-2 ring-primary/40 cursor-pointer';
              } else if (!isTouch) {
                chipClasses +=
                  'border-primary/30 bg-white text-ink cursor-grab active:cursor-grabbing hover:border-primary/60 hover:shadow-xs';
              } else {
                chipClasses += 'border-primary/30 bg-white text-ink cursor-pointer hover:border-primary/60';
              }

              return (
                <div
                  key={item.id}
                  draggable={!isInputDisabled && !isTouch}
                  onDragStart={
                    isInputDisabled || isTouch
                      ? undefined
                      : e => {
                          e.dataTransfer.setData('text/plain', item.id);
                          setDraggedItem(item.id);
                        }
                  }
                  onDragEnd={
                    isInputDisabled || isTouch
                      ? undefined
                      : () => {
                          setDraggedItem(null);
                        }
                  }
                  onClick={e => handleItemClick(item.id, e)}
                  className={chipClasses}
                >
                  <span>{item.text}</span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 3. TARGET ZONES GRID */}
      <div className="flex flex-col gap-2">
        <div className="text-xs font-black text-slate-700 uppercase tracking-wider px-1">
          Target Zones ({zones.length})
        </div>

        <div
          className={`grid grid-cols-1 ${
            zones.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
          } gap-4 items-stretch`}
        >
          {zones.map(zone => {
            const placedIds = currentPlacements[zone.id] || [];
            const isDragOver = !isInputDisabled && dragOverZone === zone.id;
            const isTargetedForTap = isTouch && selectedItem && !isInputDisabled;

            let zoneClasses =
              'p-4 rounded-2xl border-2 border-dashed border-primary/30 bg-white transition-all flex flex-col justify-between min-h-[12rem] ';

            if (isDragOver) {
              zoneClasses += 'border-primary bg-primary/15 ring-2 ring-primary/40 shadow-sm';
            } else if (isTargetedForTap) {
              zoneClasses += 'border-primary/60 bg-primary/5 hover:bg-primary/10 cursor-pointer';
            }

            return (
              <div
                key={zone.id}
                onClick={() => handleZoneClick(zone.id)}
                onDragOver={
                  isInputDisabled || isTouch
                    ? undefined
                    : e => {
                        e.preventDefault();
                        setDragOverZone(zone.id);
                      }
                }
                onDragLeave={
                  isInputDisabled || isTouch
                    ? undefined
                    : () => {
                        setDragOverZone(null);
                      }
                }
                onDrop={
                  isInputDisabled || isTouch
                    ? undefined
                    : e => {
                        e.preventDefault();
                        const itemId = e.dataTransfer.getData('text/plain');
                        if (itemId) {
                          moveItemToZone(itemId, zone.id);
                        }
                        setDragOverZone(null);
                      }
                }
                className={zoneClasses}
              >
                <div>
                  {/* Zone Label */}
                  <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                    <span className="font-bold text-sm text-ink">{zone.label}</span>
                    <span className="text-[11px] font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-md">
                      {placedIds.length}
                    </span>
                  </div>

                  {/* Placed Chips Container */}
                  <div className="flex flex-wrap gap-2 pt-3 min-h-[4.5rem]">
                    {placedIds.length === 0 ? (
                      <div className="w-full text-center text-xs font-semibold text-slate-400 py-6 italic pointer-events-none">
                        {isEvaluated
                          ? 'No items placed'
                          : isTouch && selectedItem
                          ? 'Tap here to place selected item'
                          : 'Drop items here'}
                      </div>
                    ) : (
                      placedIds.map(itemId => {
                        const itemObj = itemMap.get(itemId);
                        const itemText = itemObj ? itemObj.text : itemId;
                        const isSelected = !isInputDisabled && selectedItem === itemId;
                        const isDragged = !isInputDisabled && draggedItem === itemId;

                        // Evaluation check
                        let isCorrect = false;
                        let isWrong = false;

                        if (isEvaluated) {
                          const correctZone = correctZoneMap.get(itemId);
                          if (correctZone && correctZone === zone.id) {
                            isCorrect = true;
                          } else {
                            isWrong = true;
                          }
                        }

                        let chipClasses =
                          'inline-flex items-center gap-1.5 p-2.5 sm:p-3 rounded-xl border-2 transition-all text-sm font-semibold select-none ';

                        if (isEvaluated) {
                          if (isCorrect) {
                            chipClasses += 'border-success bg-success/10 text-success ring-2 ring-success/50';
                          } else if (isWrong) {
                            chipClasses += 'border-danger bg-danger/10 text-danger ring-2 ring-danger/50';
                          }
                        } else if (isDragged) {
                          chipClasses += 'opacity-50 border-primary bg-primary/20';
                        } else if (isSelected) {
                          chipClasses +=
                            'border-primary bg-primary/15 text-primary ring-2 ring-primary/40 shadow-xs cursor-pointer';
                        } else if (!isTouch) {
                          chipClasses +=
                            'border-primary/30 bg-white text-ink cursor-grab active:cursor-grabbing hover:border-primary/60 hover:shadow-xs';
                        } else {
                          chipClasses += 'border-primary/30 bg-white text-ink cursor-pointer hover:border-primary/60';
                        }

                        return (
                          <div
                            key={itemId}
                            draggable={!isInputDisabled && !isTouch}
                            onDragStart={
                              isInputDisabled || isTouch
                                ? undefined
                                : e => {
                                    e.dataTransfer.setData('text/plain', itemId);
                                    setDraggedItem(itemId);
                                  }
                            }
                            onDragEnd={
                              isInputDisabled || isTouch
                                ? undefined
                                : () => {
                                    setDraggedItem(null);
                                  }
                            }
                            onClick={e => handleItemClick(itemId, e)}
                            className={chipClasses}
                          >
                            <span>{itemText}</span>

                            {/* Evaluation Status Icon */}
                            {isEvaluated && (
                              <span className="shrink-0 ml-0.5">
                                {isCorrect && <Check className="w-3.5 h-3.5 stroke-[3] text-success" />}
                                {isWrong && <X className="w-3.5 h-3.5 stroke-[3] text-danger" />}
                              </span>
                            )}

                            {/* Remove "x" Button: visible only when not disabled & not evaluated */}
                            {!isInputDisabled && (
                              <button
                                type="button"
                                onClick={e => removeItemFromZone(itemId, e)}
                                className="p-0.5 text-slate-400 hover:text-danger hover:bg-danger/10 rounded-md transition-colors shrink-0 ml-0.5"
                                title="Remove item back to pool"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Touch hint for target zone */}
                {isTouch && selectedItem && !isInputDisabled && (
                  <div className="pt-2 text-[11px] font-bold text-primary text-center pointer-events-none">
                    Tap to drop here
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
