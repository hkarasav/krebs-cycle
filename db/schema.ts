import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const treatmentRecords = sqliteTable('treatment_records', {
  id: text('id').primaryKey(),
  ownerKey: text('owner_key').notNull(),
  kind: text('kind').notNull(),
  payloadJson: text('payload_json').notNull(),
  revision: integer('revision').notNull().default(1),
}, table => [index('treatment_records_owner_id_idx').on(table.ownerKey, table.id)]);

export const metaboliteDatasets = sqliteTable(
  "metabolite_datasets",
  {
    id: text("id").primaryKey(),
    ownerEmail: text("owner_email").notNull(),
    name: text("name").notNull(),
    nameKey: text("name_key"),
    sampleDate: text("sample_date").notNull().default(""),
    labName: text("lab_name").notNull().default(""),
    notes: text("notes").notNull().default(""),
    measurementsJson: text("measurements_json").notNull().default("{}"),
    metadataJson: text("metadata_json").notNull().default("{}"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    uniqueIndex("metabolite_datasets_owner_name_key_unique").on(table.ownerEmail, table.nameKey),
    index("metabolite_datasets_owner_updated_idx").on(
      table.ownerEmail,
      table.updatedAt,
    ),
  ],
);

export const labImportProfiles = sqliteTable(
  "lab_import_profiles",
  {
    id: text("id").primaryKey(),
    ownerEmail: text("owner_email").notNull(),
    name: text("name").notNull(),
    headerSignature: text("header_signature").notNull().default(""),
    mappingJson: text("mapping_json").notNull().default("{}"),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
    updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [
    index("lab_import_profiles_owner_updated_idx").on(table.ownerEmail, table.updatedAt),
  ],
);

export const datasetRevisions = sqliteTable(
  "dataset_revisions",
  {
    id: text("id").primaryKey(),
    datasetId: text("dataset_id").notNull(),
    ownerEmail: text("owner_email").notNull(),
    snapshotJson: text("snapshot_json").notNull(),
    createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  },
  (table) => [index("dataset_revisions_owner_dataset_idx").on(table.ownerEmail, table.datasetId)],
);
