import { dimensionGranularities, type DimensionGranularity } from './local-workbook';

import type { DragEvent } from 'react';

export const fieldType = 'netbi/field';
export const sheetType = 'netbi/sheet';
export const tableType = 'netbi/table';

export const beginDrag = (event: DragEvent, type: string, value: string) => {
  const transfer = event.dataTransfer;
  transfer.setData(type, value);
  transfer.effectAllowed = 'copy';
};

export const receiveDrag = (type: string, receive: (value: string) => void) => ({
  onDragOver: (event: DragEvent) => {
    if (event.dataTransfer.types.includes(type)) event.preventDefault();
  },
  onDrop: (event: DragEvent) => {
    const value = event.dataTransfer.getData(type);
    if (value) {
      event.preventDefault();
      event.stopPropagation();
      receive(value);
    }
  },
});

export interface CatalogField {
  table: string;
  column: string;
  granularity?: DimensionGranularity;
}

export const parseCatalogField = (value: string): CatalogField | null => {
  try {
    const field: unknown = JSON.parse(value);
    if (
      !field ||
      typeof field !== 'object' ||
      !('table' in field) ||
      typeof field.table !== 'string' ||
      !('column' in field) ||
      typeof field.column !== 'string'
    )
      return null;
    return {
      table: field.table,
      column: field.column,
      ...('granularity' in field &&
      dimensionGranularities.some((value) => value === field.granularity)
        ? { granularity: field.granularity as DimensionGranularity }
        : {}),
    };
  } catch {
    return null;
  }
};
