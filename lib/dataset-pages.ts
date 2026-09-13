export type DatasetPage<T> = {
  datasets: T[];
  nextOffset: number | null;
  totalCount: number;
};

export async function collectDatasetPages<T extends { id?: string }>(
  loadPage: (offset: number) => Promise<DatasetPage<T>>,
) {
  // Restart from scratch when concurrent edits move rows between offset pages.
  // Never merge retry passes or return a list known to be incomplete.
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const result = await collectDatasetPass(loadPage);
    if (result.complete) return { datasets: result.datasets, totalCount: result.totalCount };
  }
  throw new Error("The saved-examination pages could not be continued safely.");
}

async function collectDatasetPass<T extends { id?: string }>(
  loadPage: (offset: number) => Promise<DatasetPage<T>>,
) {
  const datasets: T[] = [];
  const seenIds = new Set<string>();
  const seenOffsets = new Set<number>();
  let offset = 0;
  let totalCount = 0;
  let firstCount: number | undefined;
  let countChanged = false;

  for (let pageNumber = 0; pageNumber < 10_000; pageNumber += 1) {
    if (seenOffsets.has(offset)) {
      throw new Error("The saved-examination pages repeated unexpectedly.");
    }
    seenOffsets.add(offset);

    const page = await loadPage(offset);
    if (!Number.isInteger(page.totalCount) || page.totalCount < 0) {
      throw new Error("The saved-examination pages could not be continued safely.");
    }
    firstCount ??= page.totalCount;
    countChanged ||= page.totalCount !== firstCount;
    totalCount = page.totalCount;
    for (const dataset of page.datasets) {
      if (dataset.id && seenIds.has(dataset.id)) continue;
      if (dataset.id) seenIds.add(dataset.id);
      datasets.push(dataset);
    }

    if (page.nextOffset === null) {
      return { datasets, totalCount, complete: !countChanged && datasets.length === totalCount };
    }
    if (!Number.isInteger(page.nextOffset) || page.nextOffset <= offset) {
      throw new Error("The saved-examination pages could not be continued safely.");
    }
    offset = page.nextOffset;
  }

  throw new Error("The saved-examination library is too large to load safely.");
}
