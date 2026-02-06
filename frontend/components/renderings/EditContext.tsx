'use client';

import { createContext, useContext, useCallback, ReactNode } from 'react';
import { Rendering, TableRendering, SectionRendering, TableCell } from '@/types';

interface EditContextType {
  isEditing: boolean;
  renderings: Rendering[];
  updateRendering: (path: number[], updated: Rendering) => void;
  updateTableCell: (renderingPath: number[], rowIdx: number, colIdx: number, cell: TableCell) => void;
}

const EditContext = createContext<EditContextType | null>(null);

export function useEditContext() {
  const context = useContext(EditContext);
  if (!context) {
    throw new Error('useEditContext must be used within EditProvider');
  }
  return context;
}

export function useEditContextOptional() {
  return useContext(EditContext);
}

interface EditProviderProps {
  children: ReactNode;
  isEditing: boolean;
  renderings: Rendering[];
  onRenderingsChange: (renderings: Rendering[]) => void;
}

export function EditProvider({ children, isEditing, renderings, onRenderingsChange }: EditProviderProps) {
  
  // Update a rendering at the given path
  // path = [0] means renderings[0]
  // path = [0, 2] means renderings[0].children[2] (for sections)
  const updateRendering = useCallback((path: number[], updated: Rendering) => {
    if (path.length === 0) return;
    
    const newRenderings = [...renderings];
    
    if (path.length === 1) {
      newRenderings[path[0]] = updated;
    } else {
      // Navigate to the nested location
      let current: Rendering[] = newRenderings;
      for (let i = 0; i < path.length - 1; i++) {
        const idx = path[i];
        const rendering = current[idx];
        if (rendering.type === 'section') {
          // Clone the section and its children
          const clonedSection: SectionRendering = {
            ...rendering,
            children: [...rendering.children]
          };
          current[idx] = clonedSection;
          current = clonedSection.children;
        } else {
          // Can't navigate deeper into non-section types
          console.warn('Cannot navigate into non-section rendering');
          return;
        }
      }
      current[path[path.length - 1]] = updated;
    }
    
    onRenderingsChange(newRenderings);
  }, [renderings, onRenderingsChange]);

  // Update a specific table cell
  const updateTableCell = useCallback((renderingPath: number[], rowIdx: number, colIdx: number, cell: TableCell) => {
    if (renderingPath.length === 0) return;
    
    const newRenderings = [...renderings];
    
    // Navigate to the table rendering
    let current: Rendering[] = newRenderings;
    for (let i = 0; i < renderingPath.length - 1; i++) {
      const idx = renderingPath[i];
      const rendering = current[idx];
      if (rendering.type === 'section') {
        const clonedSection: SectionRendering = {
          ...rendering,
          children: [...rendering.children]
        };
        current[idx] = clonedSection;
        current = clonedSection.children;
      } else {
        return;
      }
    }
    
    const tableIdx = renderingPath[renderingPath.length - 1];
    const tableRendering = current[tableIdx];
    
    if (tableRendering.type !== 'table') {
      console.warn('updateTableCell called on non-table rendering');
      return;
    }
    
    // Clone the table and update the cell
    const newRows = tableRendering.rows.map((row, rIdx) => 
      rIdx === rowIdx 
        ? row.map((c, cIdx) => cIdx === colIdx ? cell : c)
        : row
    );
    
    const updatedTable: TableRendering = {
      ...tableRendering,
      rows: newRows
    };
    
    current[tableIdx] = updatedTable;
    onRenderingsChange(newRenderings);
  }, [renderings, onRenderingsChange]);

  return (
    <EditContext.Provider value={{ isEditing, renderings, updateRendering, updateTableCell }}>
      {children}
    </EditContext.Provider>
  );
}
