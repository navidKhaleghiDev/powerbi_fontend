import cubejs from '@cubejs-client/core';

export const cubeDefaults = {
  url: import.meta.env.VITE_CUBE_API_URL?.trim().replace(/\/+$/, '') ?? '',
  token: import.meta.env.VITE_CUBE_TOKEN?.trim() ?? '',
};

export const createCubeClient = (url: string, token: string) =>
  cubejs(token, { apiUrl: url.replace(/\/+$/, '') });

export const loadCubeMeasure = async (
  client: ReturnType<typeof createCubeClient>,
  measure: string,
): Promise<string | number | null> => {
  const result = await client.load({ measures: [measure] });
  const value: unknown = result.rawData()[0]?.[measure];
  if (value === null) return null;
  if (typeof value !== 'string' && typeof value !== 'number') {
    throw new Error('Cube returned no measure value');
  }
  return value;
};
