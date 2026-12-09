export function staticAsset(filename: string): string {
  return `${import.meta.env.BASE_URL}assets/${filename}`;
}
