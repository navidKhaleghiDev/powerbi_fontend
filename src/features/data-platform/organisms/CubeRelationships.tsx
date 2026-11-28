import { useTranslations } from 'use-intl';

import { Button } from '@/shared/ui/atoms/button/button';
import { Input } from '@/shared/ui/atoms/input/input';
import { SelectField, SelectOption } from '@/shared/ui/atoms/select/select';

export interface ModelTable {
  schema: string;
  name: string;
  columns: { name: string; type: string; primaryKey: boolean }[];
}
export interface ModelRelationship {
  id: number;
  table: string;
  cube: string;
  source: string;
  target: string;
  relationship: string;
}
interface Props {
  tables: ModelTable[];
  columns: ModelTable['columns'];
  value: ModelRelationship[];
  onChange: (value: ModelRelationship[]) => void;
}
export const CubeRelationships = ({ tables, columns, value, onChange }: Props) => {
  const t = useTranslations('cubeRelationships');
  const update = (id: number, patch: Partial<ModelRelationship>) =>
    onChange(value.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  return (
    <fieldset className="space-y-3">
      <legend className="font-medium">{t('title')}</legend>
      <p className="text-sm text-slate-500">{t('help')}</p>
      {value.map((item) => {
        const target = tables.find((table) => `${table.schema}.${table.name}` === item.table);
        return (
          <div key={item.id} className="grid gap-3 rounded-lg border p-3 sm:grid-cols-2">
            <label>
              {t('table')}
              <SelectField
                className="block w-full rounded-md border bg-white p-2"
                value={item.table}
                onValueChange={(selectedValue) => {
                  const table = tables.find(
                    (entry) => `${entry.schema}.${entry.name}` === selectedValue,
                  );
                  update(item.id, {
                    table: selectedValue,
                    cube: table?.name ?? '',
                    target: '',
                  });
                }}
              >
                <SelectOption value="">{t('choose')}</SelectOption>
                {tables.map((table) => (
                  <SelectOption
                    key={`${table.schema}.${table.name}`}
                    value={`${table.schema}.${table.name}`}
                  >
                    {table.schema}.{table.name}
                  </SelectOption>
                ))}
              </SelectField>
            </label>
            <label>
              {t('cube')}
              <Input
                dir="ltr"
                value={item.cube}
                onChange={(event) => update(item.id, { cube: event.target.value })}
              />
            </label>
            <label>
              {t('source')}
              <SelectField
                className="block w-full rounded-md border bg-white p-2"
                value={item.source}
                onValueChange={(selectedValue) => update(item.id, { source: selectedValue })}
              >
                <SelectOption value="">{t('choose')}</SelectOption>
                {columns.map((column) => (
                  <SelectOption key={column.name} value={column.name}>
                    {column.name}
                  </SelectOption>
                ))}
              </SelectField>
            </label>
            <label>
              {t('target')}
              <SelectField
                className="block w-full rounded-md border bg-white p-2"
                value={item.target}
                onValueChange={(selectedValue) => update(item.id, { target: selectedValue })}
              >
                <SelectOption value="">{t('choose')}</SelectOption>
                {target?.columns.map((column) => (
                  <SelectOption key={column.name} value={column.name}>
                    {column.name}
                  </SelectOption>
                ))}
              </SelectField>
            </label>
            <label>
              {t('relationship')}
              <SelectField
                className="block w-full rounded-md border bg-white p-2"
                value={item.relationship}
                onValueChange={(selectedValue) => update(item.id, { relationship: selectedValue })}
              >
                {['many_to_one', 'one_to_many', 'one_to_one'].map((type) => (
                  <SelectOption key={type} value={type}>
                    {t(type)}
                  </SelectOption>
                ))}
              </SelectField>
            </label>
            <Button
              type="button"
              variant="outline"
              onClick={() => onChange(value.filter((entry) => entry.id !== item.id))}
            >
              {t('remove')}
            </Button>
          </div>
        );
      })}
      <Button
        type="button"
        variant="outline"
        disabled={value.length >= 20}
        onClick={() =>
          onChange([
            ...value,
            {
              id: Math.max(0, ...value.map((item) => item.id)) + 1,
              table: '',
              cube: '',
              source: '',
              target: '',
              relationship: 'many_to_one',
            },
          ])
        }
      >
        {t('add')}
      </Button>
    </fieldset>
  );
};
