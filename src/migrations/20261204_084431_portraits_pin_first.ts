import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "portraits" ADD COLUMN "pin_first" boolean DEFAULT false;
  ALTER TABLE "_portraits_v" ADD COLUMN "version_pin_first" boolean DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "portraits" DROP COLUMN "pin_first";
  ALTER TABLE "_portraits_v" DROP COLUMN "version_pin_first";`)
}
