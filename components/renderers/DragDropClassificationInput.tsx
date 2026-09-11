'use client';

/**
 * @file DragDropClassificationInput.tsx
 * @description Interactive Drag-and-Drop and Tap-to-place renderer for Classification questions.
 * Supports desktop mouse drag & drop and mobile tap-to-place interaction without external libraries.
 */

import React, { useState, useSyncExternalStore, useMemo } from 'react';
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
  classification_zones?: ClassificationZone[];
  classification_items?: ClassificationItem[];
  [key: string]: unknown;
}

export interface DragDropClassificationEvaluation {
  correct: boolean;
  correctAnswer: { itemId: string; correctZone: string }[];
  explanation?: string;
}

interface DragDropClassificationInputProps {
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
  // Mobile touch detection using useSyncExternalStore
  const isTouch = useSyncExternalStore(
    () => () => {},
    () =>
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || (window.matchMedia && window.matchMedia('(pointer: coarse)').matches)),
    () => false
  );

  const [draggedItemId, setDraggedItemId] = useState<string | null>(null);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [dragOverZoneId, setDragOverZoneId] = useState<string | null>(null);
  const [isDragOverPool, setIsDragOverPool] = useState<boolean>(false);

  const isEvaluated = Boolean(evaluation);
  const isInputDisabled = Boolean(disabled || isEvaluated);

  const zones = useMemo(
    () => (Array.isArray(question.classification_zones) ? question.classification_zones : []),
    [question.classification_zones]
  );

  const allItems = useMemo(
    () => (Array.isArray(question.classification_items) ? question.classification_items : []),
    [question.classification_items]
  );

  // Safely normalize placements map: { [zoneId]: string[] }
  const placements = useMemo<Record<string, string[]>>(() => {
    if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      const result: Record<string, string[]> = {};
      zones.forEach(z => {
        const itemIds = (value as Record<string, unknown>)[z.id];
        result[z.id] = Array.isArray(itemIds) ? (itemIds as string[]).map(String) : [];
      });
      return result;
    }
    const empty: Record<string, string[]> = {};
    zones.forEach(z => {
      empty[z.id] = [];
    });
    return empty;
  }, [value, zones]);

  // Set of all item IDs currently placed in any zone
  const placedItemIdSet = useMemo(() => {
    const set = new Set<string>();
    Object.values(placements).forEach(list => {
      list.forEach(id => set.add(id));
    });
    return set;
  }, [placements]);

  // Items remaining in the Source Pool
  const sourcePoolItems = useMemo(() => {
    return allItems.filter(item => !placedItemIdSet.has(item.id));
  }, [allItems, placedItemIdSet]);

  // Quick lookup map: itemId -> ClassificationItem
  const itemMap = useMemo(() => {
    const map = new Map<string, ClassificationItem>();
    allItems.forEach(it => map.set(it.id, it));
    return map;
  }, [allItems]);

  // Evaluation lookup map: itemId -> correctZoneId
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

  // Helper: Move item to a target zone (removing it from any previous zone)
  const moveItemToZone = (itemId: string, targetZoneId: string) => {
    if (isInputDisabled) return;

    const nextPlacements: Record<string, string[]> = {};
    zones.forEach(z => {
      // Filter out this item if it existed in any zone
      nextPlacements[z.id] = (placements[z.id] || []).filter(id => id !== itemId);
    });

    // Add to the targeted zone
    if (!nextPlacements[targetZoneId]) {
      nextPlacements[targetZoneId] = [];
    }
    nextPlacements[targetZoneId].push(itemId);

    onChange(nextPlacements);
    setSelectedItemId(null);
  };

  // Helper: Return an item from its current zone back to the Source Pool
  const returnItemToPool = (itemId: string, e?: React.MouseEvent) => {
    if (isInputDisabled) return;
    if (e) e.stopPropagation();

    const nextPlacements: Record<string, string[]> = {};
    zones.forEach(z => {
      nextPlacements[z.id] = (placements[z.id] || []).filter(id => id !== itemId);
    });

    onChange(nextPlacements);
    if (selectedItemId === itemId) {
      setSelectedItemId(null);
    }
  };

  // Mobile Tap Handler for an Item Chip (in pool or zone)
  const handleItemTap = (itemId: string, e: React.MouseEvent) => {
    if (isInputDisabled || !isTouch) return;
    e.stopPropagation();

    if (selectedItemId === itemId) {
      setSelectedItemId(null);
    } else {
      setSelectedItemId(itemId);
    }
  };

  // Mobile Tap Handler on a Target Zone container
  const handleZoneTap = (zoneId: string) => {
    if (isInputDisabled || !isTouch || !selectedItemId) return;
    moveItemToZone(selectedItemId, zoneId);
  };

  // Mobile Tap Handler on the Source Pool container
  const handlePoolTap = () => {
    if (isInputDisabled || !isTouch || !selectedItemId) return;
    // If the selected item is currently in a zone, tapping pool returns it
    if (placedItemIdSet.has(selectedItemId)) {
      returnItemToPool(selectedItemId);
    }
  };

  const sortedCount = placedItemIdSet.size;
  const totalCount = allItems.length;

  return (
    <div
      id={`drag-drop-classification-container-${question.id}`}
      className="flex flex-col gap-6 w-full select-none"
      style={{ WebkitUserSelect: 'none', userSelect: 'none' }}
    >
      {/* 1. PROGRESS / HELP HEADER */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
        <div className="text-xs font-black uppercase tracking-wider text-primary">
          {isEvaluated
            ? 'Classification Results'
            : isTouch
            ? selectedItemId
              ? 'Tap a target zone below to place the selected item'
              : 'Tap an item to select, then tap a zone to place'
            : 'Drag items from the pool into their respective category zones'}
        </div>

        {!isEvaluated && totalCount > 0 && (
          <div className="text-xs font-bold text-foreground bg-primary/10 px-3 py-1 rounded-full border border-primary/20">
            Sorted: <span className="text-primary font-black">{sortedCount}</span> / {totalCount}
          </div>
        )}
      </div>

      {/* 2. SOURCE POOL SECTION */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center justify-between px-1">
          <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
            Source Pool ({sourcePoolItems.length})
          </span>
          {isTouch && selectedItemId && placedItemIdSet.has(selectedItemId) && !isInputDisabled && (
            <span className="text-xs font-medium text-primary animate-pulse">
              Tap here to return item to pool
            </span>
          )}
        </div>

        <div
          onClick={handlePoolTap}
          onDragOver={
            isInputDisabled || isTouch
              ? undefined
              : e => {
                  e.preventDefault();
                  setIsDragOverPool(true);
                }
          }
          onDragLeave={
            isInputDisabled || isTouch
              ? undefined
              : () => {
                  setIsDragOverPool(false);
                }
          }
          onDrop={
            isInputDisabled || isTouch
              ? undefined
              : e => {
                  e.preventDefault();
                  const itemId = e.dataTransfer.getData('text/plain');
                  if (itemId) {
                    returnItemToPool(itemId);
                  }
                  setIsDragOverPool(false);
                }
          }
          className={`p-4 sm:p-5 rounded-2xl border-2 transition-all flex flex-wrap gap-2.5 min-h-[5.5rem] items-center ${
            isDragOverPool
              ? 'border-primary bg-primary/15 border-dashed ring-2 ring-primary/40'
              : isTouch && selectedItemId && placedItemIdSet.has(selectedItemId)
              ? 'border-primary/40 bg-primary/5 border-dashed cursor-pointer hover:bg-primary/10'
              : 'border-primary/20 bg-primary/5'
          }`}
        >
          {sourcePoolItems.length === 0 ? (
            <div className="w-full text-center text-xs font-semibold text-muted-foreground py-2 italic">
              {isEvaluated ? 'All items were sorted.' : 'All items placed! Drag or tap to reorganize.'}
            </div>
          ) : (
            sourcePoolItems.map(item => {
              const isSelected = selectedItemId === item.id;
              const isDragged = draggedItemId === item.id;

              let chipClasses =
                'inline-flex items-center gap-2 p-3 rounded-xl border-2 transition-all text-sm font-semibold select-none ';

              if (isEvaluated) {
                // Item left unplaced in pool during evaluation
                chipClasses += 'border-border bg-card text-muted-foreground opacity-60';
              } else if (isDragged) {
                chipClasses += 'opacity-50 border-primary bg-primary/20';
              } else if (isSelected) {
                chipClasses +=
                  'border-primary bg-primary/15 text-primary shadow-sm ring-2 ring-primary/40 cursor-pointer';
              } else if (!isTouch) {
                chipClasses +=
                  'border-primary/30 bg-card text-foreground cursor-grab active:cursor-grabbing hover:border-primary hover:bg-primary/5 hover:shadow-xs';
              } else {
                chipClasses += 'border-primary/30 bg-card text-foreground cursor-pointer hover:border-primary';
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
                          setDraggedItemId(item.id);
                        }
                  }
                  onDragEnd={
                    isInputDisabled || isTouch
                      ? undefined
                      : () => {
                          setDraggedItemId(null);
                        }
                  }
                  onClick={e => handleItemTap(item.id, e)}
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
      <div className="space-y-2">
        <div className="px-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Target Zones ({zones.length})
        </div>

        <div
          className={`grid grid-cols-1 ${
            zones.length === 2 ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
          } gap-4 items-stretch`}
        >
          {zones.map(zone => {
            const placedIds = placements[zone.id] || [];
            const isDragOver = dragOverZoneId === zone.id;
            const isTargetedForTap = isTouch && selectedItemId && !isInputDisabled;

            let zoneCardClasses =
              'p-4 rounded-2xl border-2 transition-all flex flex-col justify-between min-h-[12rem] ';

            if (isDragOver) {
              zoneCardClasses += 'border-primary bg-primary/15 border-dashed ring-2 ring-primary/40 shadow-sm';
            } else if (isTargetedForTap) {
              zoneCardClasses +=
                'border-primary/40 bg-primary/5 border-dashed hover:bg-primary/10 hover:border-primary cursor-pointer';
            } else {
              zoneCardClasses += 'border-border bg-card border-dashed';
            }

            return (
              <div
                key={zone.id}
                onClick={() => handleZoneTap(zone.id)}
                onDragOver={
                  isInputDisabled || isTouch
                    ? undefined
                    : e => {
                        e.preventDefault();
                        setDragOverZoneId(zone.id);
                      }
                }
                onDragLeave={
                  isInputDisabled || isTouch
                    ? undefined
                    : () => {
                        setDragOverZoneId(null);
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
                        setDragOverZoneId(null);
                      }
                }
                className={zoneCardClasses}
              >
                {/* Zone Header / Label */}
                <div>
                  <div className="flex items-center justify-between pb-2 border-b border-border">
                    <span className="font-bold text-sm text-foreground">{zone.label}</span>
                    <span className="text-[11px] font-bold text-muted-foreground bg-muted px-2 py-0.5 rounded-md">
                      {placedIds.length} {placedIds.length === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  {/* Placed Items Flex Container */}
                  <div className="flex flex-wrap gap-2 pt-3 min-h-[4.5rem]">
                    {placedIds.length === 0 ? (
                      <div className="w-full text-center text-xs font-semibold text-muted-foreground/60 py-6 italic pointer-events-none">
                        {isEvaluated
                          ? 'No items placed'
                          : isTouch && selectedItemId
                          ? 'Tap here to place selected item'
                          : 'Drop items here'}
                      </div>
                    ) : (
                      placedIds.map(itemId => {
                        const itemObj = itemMap.get(itemId);
                        const itemText = itemObj ? itemObj.text : itemId;
                        const isSelected = selectedItemId === itemId;
                        const isDragged = draggedItemId === itemId;

                        // Evaluation logic for each item
                        let isItemCorrect = false;
                        let isItemWrong = false;

                        if (isEvaluated) {
                          const correctZone = correctZoneMap.get(itemId);
                          if (correctZone && correctZone === zone.id) {
                            isItemCorrect = true;
                          } else {
                            isItemWrong = true;
                          }
                        }

                        let itemClasses =
                          'group inline-flex items-center gap-2 p-2.5 sm:p-3 rounded-xl border-2 transition-all text-sm font-semibold select-none ';

                        if (isEvaluated) {
                          if (isItemCorrect) {
                            itemClasses +=
                              'border-emerald-500 bg-emerald-50 text-emerald-800 ring-2 ring-emerald-400/50 shadow-xs';
                          } else if (isItemWrong) {
                            itemClasses +=
                              'border-rose-500 bg-rose-50 text-rose-800 ring-2 ring-rose-400/50 shadow-xs';
                          }
                        } else if (isDragged) {
                          itemClasses += 'opacity-50 border-primary bg-primary/20';
                        } else if (isSelected) {
                          itemClasses +=
                            'border-primary bg-primary/15 text-primary ring-2 ring-primary/40 shadow-xs cursor-pointer';
                        } else if (!isTouch) {
                          itemClasses +=
                            'border-primary/30 bg-card text-foreground cursor-grab active:cursor-grabbing hover:border-primary hover:bg-primary/5';
                        } else {
                          itemClasses +=
                            'border-primary/30 bg-card text-foreground cursor-pointer hover:border-primary';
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
                                    setDraggedItemId(itemId);
                                  }
                            }
                            onDragEnd={
                              isInputDisabled || isTouch
                                ? undefined
                                : () => {
                                    setDraggedItemId(null);
                                  }
                            }
                            onClick={e => handleItemTap(itemId, e)}
                            className={itemClasses}
                          >
                            <span>{itemText}</span>

                            {/* Correct / Incorrect Indicator */}
                            {isEvaluated && (
                              <span className="shrink-0 ml-1">
                                {isItemCorrect && <Check className="w-3.5 h-3.5 stroke-[3] text-emerald-600" />}
                                {isItemWrong && <X className="w-3.5 h-3.5 stroke-[3] text-rose-600" />}
                              </span>
                            )}

                            {/* Return to pool "x" button */}
                            {!isInputDisabled && (
                              <button
                                type="button"
                                onClick={e => returnItemToPool(itemId, e)}
                                className="p-0.5 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded-md transition-colors shrink-0 ml-0.5"
                                title="Return item to pool"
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

                {/* Optional bottom help caption for mobile */}
                {isTouch && selectedItemId && !isInputDisabled && (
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
