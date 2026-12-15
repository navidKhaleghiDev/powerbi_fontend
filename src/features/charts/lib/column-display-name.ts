interface ColumnMetadata {
  name: string;
  display_name?: string | null;
}

export function getColumnDisplayName(
  columnName: string,
  columns: readonly ColumnMetadata[] = [],
): string {
  const column = columns.find((item) => item.name === columnName);

  return column?.display_name?.trim() || columnName;
}
