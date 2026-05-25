#!/usr/bin/env node
/**
 * Cleanup : supprime toutes les questions, choices et thèmes injectés par l'ETL
 * (identifiés par CompanyId=16, qui est la company utilisée lors du test)
 * Usage : node cleanup.js
 */
import pg from "pg";

const { Pool } = pg;

const DB_CONFIG = {
  host: "ep-cool-wildflower-aizd1otu-pooler.c-4.us-east-1.aws.neon.tech",
  port: 5432,
  database: "neondb",
  user: "neondb_owner",
  password: "npg_voKhmB5E7XDV",
  ssl: { rejectUnauthorized: false },
};

async function cleanup() {
  console.log("Connexion à PostgreSQL...");
  const pool = new Pool(DB_CONFIG);
  const client = await pool.connect();

  try {
    // Nettoyer toutes les companies ETL (16 et 1 pour les questions ETL)
    for (const companyId of [16, 1]) {
      const { rowCount: c1 } = await client.query(`
        DELETE FROM question_choices
        WHERE "QuestionId" IN (
          SELECT "Id" FROM questions WHERE "CompanyId" = $1
            AND "Title" IN (SELECT "Title" FROM questions WHERE "CompanyId" = $1)
        )
      `, [companyId]);

      const { rowCount: c2 } = await client.query(
        `DELETE FROM questions WHERE "CompanyId" = $1`, [companyId]
      );
      console.log(`Company ${companyId} → Supprimé : ${c1} choices, ${c2} questions`);

      const { rowCount: c3a } = await client.query(`
        UPDATE campaigns SET "ThemeId" = NULL
        WHERE "ThemeId" IN (SELECT "Id" FROM themes WHERE "CompanyId" = $1)
      `, [companyId]);

      const { rowCount: c3 } = await client.query(
        `DELETE FROM themes WHERE "CompanyId" = $1`, [companyId]
      );
      console.log(`Company ${companyId} → Mis à jour : ${c3a} campagnes, Supprimé : ${c3} thèmes`);
    }

    console.log("\nBase de données nettoyée. Vous pouvez relancer l'ETL.");
  } finally {
    client.release();
    await pool.end();
  }
}

cleanup().catch((e) => {
  console.error("Erreur :", e.message);
  process.exit(1);
});
