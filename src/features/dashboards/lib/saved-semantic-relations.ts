import type { SemanticRelation } from '@/features/dashboards/molecules/SemanticRelationshipGraph';

const record = (value: unknown): Record<string, unknown> | null =>
  value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
const string = (value: unknown): string => (typeof value === 'string' ? value : '');

export const savedSemanticRelations = (preview: unknown): SemanticRelation[] => {
  const parsed =
    typeof preview === 'string'
      ? (() => {
          try {
            return JSON.parse(preview) as unknown;
          } catch {
            return null;
          }
        })()
      : preview;
  const root = record(parsed);
  const definition = record(root?.definition) ?? root;
  if (Array.isArray(definition?.relationships)) {
    return definition.relationships.flatMap((value) => {
      const relation = record(value);
      const from = string(relation?.from);
      const to = string(relation?.to);
      return from && to
        ? [
            {
              from,
              to,
              fromColumn: string(relation?.from_column),
              toColumn: string(relation?.to_column),
              type: string(relation?.relation_type),
            },
          ]
        : [];
    });
  }
  const suggestions = Array.isArray(definition?.suggestions)
    ? definition.suggestions
    : definition?.source
      ? [definition]
      : Array.isArray(parsed)
        ? parsed
        : [];
  const unique = new Map<string, SemanticRelation>();
  suggestions.forEach((value) => {
    const suggestion = record(value);
    const source = string(record(suggestion?.source)?.table);
    const aliases = new Map<string, string>([['source', source]]);
    if (!Array.isArray(suggestion?.joins)) return;
    suggestion.joins.forEach((value) => {
      const join = record(value);
      const table = string(join?.table);
      const left = string(join?.left).split('.');
      const right = string(join?.right).split('.');
      const from = aliases.get(left[0] ?? '') ?? (left[0] === 'source' ? source : '');
      if (from && table && left[1] && right[1]) {
        const relation = {
          from,
          to: table,
          fromColumn: left[1],
          toColumn: right[1],
          type: 'foreign_key',
        };
        unique.set(`${from}.${left[1]}:${table}.${right[1]}`, relation);
      }
      const alias = string(join?.alias);
      if (alias && table) aliases.set(alias, table);
    });
  });
  return [...unique.values()];
};
