import { useFormContext } from 'react-hook-form';

import {
  addBuilderItems,
  type BuilderItemType,
  type DashboardBuilderValues,
} from './dashboard-builder-form';
import { normalizeLayout, type DashboardLayout } from './dashboard-layout';

export function useDashboardBuilderItems() {
  const { getValues, setValue } = useFormContext<DashboardBuilderValues>();

  function addItems(type: BuilderItemType, ids: number[]) {
    const idsField = type === 'chart' ? 'selectedIds' : 'selectedIndicatorIds';
    const layoutField = type === 'chart' ? 'gridLayout' : 'indicatorLayout';
    const next = addBuilderItems(getValues(layoutField), getValues(idsField), type, ids);
    setValue(idsField, next.ids, { shouldDirty: true });
    setValue(layoutField, next.layout, { shouldDirty: true });
  }

  function removeItem(type: BuilderItemType, id: number) {
    const idsField = type === 'chart' ? 'selectedIds' : 'selectedIndicatorIds';
    const layoutField = type === 'chart' ? 'gridLayout' : 'indicatorLayout';
    const ids = getValues(idsField).filter((entry) => entry !== id);
    setValue(idsField, ids, { shouldDirty: true });
    setValue(
      layoutField,
      normalizeLayout(
        getValues(layoutField),
        ids.map((entry) => ({ type, id: entry })),
      ),
      { shouldDirty: true },
    );
  }

  function changeLayout(type: BuilderItemType, layout: DashboardLayout) {
    setValue(type === 'chart' ? 'gridLayout' : 'indicatorLayout', layout, { shouldDirty: true });
  }

  return { addItems, removeItem, changeLayout };
}
