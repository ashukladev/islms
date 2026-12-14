import {
  type Database,
  phases,
  programmes,
  seedAcademicCatalogue,
} from "@incepto/db";
import { Inject, Injectable } from "@nestjs/common";
import { asc, eq } from "drizzle-orm";
import { AUTH_DATABASE } from "../auth/database.token.js";

@Injectable()
export class ProgrammesRepository {
  constructor(@Inject(AUTH_DATABASE) private readonly db: Database) {}

  async ensureSeeded(): Promise<void> {
    await seedAcademicCatalogue(this.db);
  }

  async findAllWithPhases() {
    const programmeRows = await this.db
      .select()
      .from(programmes)
      .orderBy(asc(programmes.sortOrder), asc(programmes.name));

    const phaseRows = await this.db
      .select()
      .from(phases)
      .orderBy(asc(phases.phaseNo));

    return { programmeRows, phaseRows };
  }

  async findBySlugWithPhases(slug: string) {
    const [programme] = await this.db
      .select()
      .from(programmes)
      .where(eq(programmes.slug, slug))
      .limit(1);

    if (!programme) {
      return null;
    }

    const phaseRows = await this.db
      .select()
      .from(phases)
      .where(eq(phases.programmeId, programme.id))
      .orderBy(asc(phases.phaseNo));

    return { programme, phaseRows };
  }
}
