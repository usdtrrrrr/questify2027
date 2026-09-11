/**
 * @file useSvgColoring.ts
 * @description Custom hook for managing state and logic of SVG Coloring questions.
 */

import { useState, useMemo } from 'react';

export interface SvgColoringValue {
  coloredPathIds: string[];
  pathColors: Record<string, string>;
  coloredTargets: string[];
  coloredDistractors: string[];
}

interface UseSvgColoringParams {
  value: unknown;
  onChange: (val: SvgColoringValue | string[]) => void;
  disabled?: boolean;
}

export function useSvgColoring({
  value,
  onChange,
  disabled = false
}: UseSvgColoringParams) {
  const [activeColor, setActiveColor] = useState<string>('#6366F1');
  const [history, setHistory] = useState<{ pathId: string; previousColor: string }[]>([]);

  // Parse current state from prop
  const currentData = useMemo<SvgColoringValue>(() => {
    if (!value) {
      return {
        coloredPathIds: [],
        pathColors: {},
        coloredTargets: [],
        coloredDistractors: []
      };
    }

    if (Array.isArray(value)) {
      const pathColors: Record<string, string> = {};
      const coloredTargets: string[] = [];
      const coloredDistractors: string[] = [];

      value.forEach((id: string) => {
        pathColors[id] = '#6366F1';
        if (id.startsWith('robot-') || id.includes('robot') || id.includes('target')) {
          if (!coloredTargets.includes('target-robot')) coloredTargets.push('target-robot');
        } else if (id.startsWith('girl-') || id.includes('girl')) {
          if (!coloredDistractors.includes('distractor-girl')) coloredDistractors.push('distractor-girl');
        } else if (id.startsWith('dog-') || id.includes('dog')) {
          if (!coloredDistractors.includes('distractor-dog')) coloredDistractors.push('distractor-dog');
        }
      });

      return {
        coloredPathIds: value,
        pathColors,
        coloredTargets,
        coloredDistractors
      };
    }

    if (typeof value === 'object' && value !== null) {
      const obj = value as any;
      const pathColors = obj.pathColors && typeof obj.pathColors === 'object' ? obj.pathColors : {};
      const coloredPathIds = Array.isArray(obj.coloredPathIds)
        ? obj.coloredPathIds
        : Object.keys(pathColors).filter(
            id => pathColors[id] && pathColors[id].toLowerCase() !== '#ffffff' && pathColors[id].toLowerCase() !== 'white'
          );

      return {
        coloredPathIds,
        pathColors,
        coloredTargets: Array.isArray(obj.coloredTargets) ? obj.coloredTargets : [],
        coloredDistractors: Array.isArray(obj.coloredDistractors) ? obj.coloredDistractors : []
      };
    }

    return {
      coloredPathIds: [],
      pathColors: {},
      coloredTargets: [],
      coloredDistractors: []
    };
  }, [value]);

  const { pathColors } = currentData;

  const handleColorAction = (elementId: string) => {
    if (disabled) return;

    const previousColor = pathColors[elementId] || '#ffffff';
    const newColors = { ...pathColors };

    if (activeColor.toLowerCase() === '#ffffff' || activeColor.toLowerCase() === 'white') {
      delete newColors[elementId];
    } else {
      newColors[elementId] = activeColor;
    }

    // Recalculate colored element IDs
    const newColoredPaths = Object.keys(newColors).filter(
      id => newColors[id] && newColors[id].toLowerCase() !== '#ffffff' && newColors[id].toLowerCase() !== 'white'
    );

    // Recalculate target and distractor groups if applicable
    const newTargets: string[] = [];
    const newDistractors: string[] = [];

    newColoredPaths.forEach(id => {
      if (id.startsWith('robot-') || id.includes('robot') || id.includes('target')) {
        if (!newTargets.includes('target-robot')) newTargets.push('target-robot');
      }
      if (id.startsWith('girl-') || id.includes('girl')) {
        if (!newDistractors.includes('distractor-girl')) newDistractors.push('distractor-girl');
      }
      if (id.startsWith('dog-') || id.includes('dog')) {
        if (!newDistractors.includes('distractor-dog')) newDistractors.push('distractor-dog');
      }
    });

    setHistory(prev => [...prev, { pathId: elementId, previousColor }]);

    onChange({
      coloredPathIds: newColoredPaths,
      pathColors: newColors,
      coloredTargets: newTargets,
      coloredDistractors: newDistractors
    });
  };

  const handleUndo = () => {
    if (disabled || history.length === 0) return;

    const lastAction = history[history.length - 1];
    const newHistory = history.slice(0, -1);
    setHistory(newHistory);

    const newColors = { ...pathColors };
    if (!lastAction.previousColor || lastAction.previousColor === '#ffffff' || lastAction.previousColor === 'white') {
      delete newColors[lastAction.pathId];
    } else {
      newColors[lastAction.pathId] = lastAction.previousColor;
    }

    const newColoredPaths = Object.keys(newColors).filter(
      id => newColors[id] && newColors[id].toLowerCase() !== '#ffffff' && newColors[id].toLowerCase() !== 'white'
    );

    const newTargets: string[] = [];
    const newDistractors: string[] = [];

    newColoredPaths.forEach(id => {
      if (id.startsWith('robot-') || id.includes('robot') || id.includes('target')) {
        if (!newTargets.includes('target-robot')) newTargets.push('target-robot');
      }
      if (id.startsWith('girl-') || id.includes('girl')) {
        if (!newDistractors.includes('distractor-girl')) newDistractors.push('distractor-girl');
      }
      if (id.startsWith('dog-') || id.includes('dog')) {
        if (!newDistractors.includes('distractor-dog')) newDistractors.push('distractor-dog');
      }
    });

    onChange({
      coloredPathIds: newColoredPaths,
      pathColors: newColors,
      coloredTargets: newTargets,
      coloredDistractors: newDistractors
    });
  };

  const handleClearAll = () => {
    if (disabled) return;
    setHistory([]);
    onChange({
      coloredPathIds: [],
      pathColors: {},
      coloredTargets: [],
      coloredDistractors: []
    });
  };

  return {
    activeColor,
    setActiveColor,
    history,
    currentData,
    handleColorAction,
    handleUndo,
    handleClearAll
  };
}
