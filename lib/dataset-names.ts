export function datasetNameKey(name: string) {
  return name.normalize('NFD').replace(/\p{M}/gu, '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('el-GR').replace(/ς/g, 'σ');
}
export const DUPLICATE_DATASET_NAME = 'Another examination already uses this name. Choose a unique name, or correct the existing examination.';
