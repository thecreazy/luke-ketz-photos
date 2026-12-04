import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// The visit counter (see src/lib/stats.ts). These tables are not Payload collections: they are
// written with plain SQL on every visit and read by the "Statistics" admin page.
export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "stats_days" (
    "day" date PRIMARY KEY,
    "views" integer NOT NULL DEFAULT 0,
    "visitors" integer NOT NULL DEFAULT 0
  );
  CREATE TABLE "stats_pages" (
    "day" date NOT NULL,
    "path" varchar NOT NULL,
    "views" integer NOT NULL DEFAULT 0,
    PRIMARY KEY ("day", "path")
  );
  -- Anonymous, rotating every day: used only to count a visitor once and to skip reloads.
  CREATE TABLE "stats_visitors" (
    "day" date NOT NULL,
    "hash" varchar NOT NULL,
    PRIMARY KEY ("day", "hash")
  );
  CREATE TABLE "stats_seen" (
    "hash" varchar NOT NULL,
    "path" varchar NOT NULL,
    "seen_at" timestamp(3) with time zone NOT NULL DEFAULT now(),
    PRIMARY KEY ("hash", "path")
  );`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "stats_seen";
  DROP TABLE "stats_visitors";
  DROP TABLE "stats_pages";
  DROP TABLE "stats_days";`)
}
