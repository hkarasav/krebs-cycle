import { env } from "cloudflare:workers";
import { drizzle } from "drizzle-orm/d1";
import * as schema from "./schema";

export function getD1() {
  if (!env.DB) {
    throw new Error(
      "The private dataset store is unavailable. Check the site database binding.",
    );
  }
  return env.DB;
}

export function getDb() {
  return drizzle(getD1(), { schema });
}

let schemaReady: Promise<void> | null = null;

export function ensureDatasetSchema() {
  if (!schemaReady) {
    const d1 = getD1();
    schemaReady = d1
      .batch([
        d1
          .prepare(
            `CREATE TABLE IF NOT EXISTS metabolite_datasets (
              id TEXT PRIMARY KEY NOT NULL,
              owner_email TEXT NOT NULL,
              name TEXT NOT NULL,
              sample_date TEXT NOT NULL DEFAULT '',
              lab_name TEXT NOT NULL DEFAULT '',
              notes TEXT NOT NULL DEFAULT '',
              measurements_json TEXT NOT NULL DEFAULT '{}',
              metadata_json TEXT NOT NULL DEFAULT '{}',
              created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
              updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
            )`,
          ),
        d1.prepare(
          `CREATE INDEX IF NOT EXISTS metabolite_datasets_owner_updated_idx
           ON metabolite_datasets (owner_email, updated_at)`,
        ),
      ])
      .then(() => undefined)
      .catch((error) => {
        schemaReady = null;
        throw error;
      });
  }

  return schemaReady;
}

let importProfileSchemaReady: Promise<void> | null = null;

export function ensureImportProfileSchema() {
  if (!importProfileSchemaReady) {
    const d1 = getD1();
    importProfileSchemaReady = d1
      .batch([
        d1.prepare(
          `CREATE TABLE IF NOT EXISTS lab_import_profiles (
            id TEXT PRIMARY KEY NOT NULL,
            owner_email TEXT NOT NULL,
            name TEXT NOT NULL,
            header_signature TEXT NOT NULL DEFAULT '',
            mapping_json TEXT NOT NULL DEFAULT '{}',
            created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
          )`,
        ),
        d1.prepare(
          `CREATE INDEX IF NOT EXISTS lab_import_profiles_owner_updated_idx
           ON lab_import_profiles (owner_email, updated_at)`,
        ),
      ])
      .then(() => undefined)
      .catch((error) => {
        importProfileSchemaReady = null;
        throw error;
      });
  }
  return importProfileSchemaReady;
}

let revisionSchemaReady: Promise<void> | null = null;

export function ensureRevisionSchema() {
  if (!revisionSchemaReady) {
    const d1 = getD1();
    revisionSchemaReady = d1.batch([
      d1.prepare(
        `CREATE TABLE IF NOT EXISTS dataset_revisions (
          id TEXT PRIMARY KEY NOT NULL,
          dataset_id TEXT NOT NULL,
          owner_email TEXT NOT NULL,
          snapshot_json TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
        )`,
      ),
      d1.prepare(
        `CREATE INDEX IF NOT EXISTS dataset_revisions_owner_dataset_idx
         ON dataset_revisions (owner_email, dataset_id)`,
      ),
    ]).then(() => undefined).catch((error) => { revisionSchemaReady = null; throw error; });
  }
  return revisionSchemaReady;
}
