#!/usr/bin/env node
/**
 * ETL  :  MMLU (Kaggle)  →  evalome22 PostgreSQL
 * ------------------------------------------------
 * Usage :
 *   node etl_mmlu.js                              (dataset complet anglais)
 *   node etl_mmlu.js --limit 100                  (test rapide)
 *   node etl_mmlu.js --csv archive/mmlu_FR-FR.csv (version française)
 *   node etl_mmlu.js --email companyadmin@companyadmin.com
 */

import pg from "pg";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { parse } from "csv-parse/sync";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const { Pool } = pg;

// ── Base de données (endpoint direct, sans pooler pour ETL longue durée) ──────
const DB_CONFIG = {
  host: "ep-cool-wildflower-aizd1otu.c-4.us-east-1.aws.neon.tech",
  port: 5432,
  database: "neondb",
  user: "neondb_owner",
  password: "npg_voKhmB5E7XDV",
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 60000,
  keepAlive: true,
};

// ── Enums (C# backend) ────────────────────────────────────────────────────────
const QCU = 0;
const COMPLEXITY = { BEGINNER: 0, INTERMEDIATE: 1, ADVANCED: 2, EXPERT: 3 };
const LABELS = ["Beginner", "Intermediate", "Advanced", "Expert"];

const COMPLEXITY_MAP = {
  elementary_mathematics:              COMPLEXITY.BEGINNER,
  world_religions:                     COMPLEXITY.BEGINNER,
  high_school_biology:                 COMPLEXITY.INTERMEDIATE,
  high_school_chemistry:               COMPLEXITY.INTERMEDIATE,
  high_school_computer_science:        COMPLEXITY.INTERMEDIATE,
  high_school_european_history:        COMPLEXITY.INTERMEDIATE,
  high_school_geography:               COMPLEXITY.INTERMEDIATE,
  high_school_government_and_politics: COMPLEXITY.INTERMEDIATE,
  high_school_macroeconomics:          COMPLEXITY.INTERMEDIATE,
  high_school_mathematics:             COMPLEXITY.INTERMEDIATE,
  high_school_microeconomics:          COMPLEXITY.INTERMEDIATE,
  high_school_physics:                 COMPLEXITY.INTERMEDIATE,
  high_school_psychology:              COMPLEXITY.INTERMEDIATE,
  high_school_statistics:              COMPLEXITY.INTERMEDIATE,
  high_school_us_history:              COMPLEXITY.INTERMEDIATE,
  high_school_world_history:           COMPLEXITY.INTERMEDIATE,
  miscellaneous:                       COMPLEXITY.INTERMEDIATE,
  prehistory:                          COMPLEXITY.INTERMEDIATE,
  sociology:                           COMPLEXITY.INTERMEDIATE,
  global_facts:                        COMPLEXITY.INTERMEDIATE,
  human_sexuality:                     COMPLEXITY.INTERMEDIATE,
  abstract_algebra:                    COMPLEXITY.ADVANCED,
  anatomy:                             COMPLEXITY.ADVANCED,
  astronomy:                           COMPLEXITY.ADVANCED,
  college_biology:                     COMPLEXITY.ADVANCED,
  college_chemistry:                   COMPLEXITY.ADVANCED,
  college_computer_science:            COMPLEXITY.ADVANCED,
  college_mathematics:                 COMPLEXITY.ADVANCED,
  college_medicine:                    COMPLEXITY.ADVANCED,
  college_physics:                     COMPLEXITY.ADVANCED,
  econometrics:                        COMPLEXITY.ADVANCED,
  electrical_engineering:              COMPLEXITY.ADVANCED,
  formal_logic:                        COMPLEXITY.ADVANCED,
  human_aging:                         COMPLEXITY.ADVANCED,
  international_law:                   COMPLEXITY.ADVANCED,
  jurisprudence:                       COMPLEXITY.ADVANCED,
  logical_fallacies:                   COMPLEXITY.ADVANCED,
  machine_learning:                    COMPLEXITY.ADVANCED,
  moral_disputes:                      COMPLEXITY.ADVANCED,
  moral_scenarios:                     COMPLEXITY.ADVANCED,
  philosophy:                          COMPLEXITY.ADVANCED,
  public_relations:                    COMPLEXITY.ADVANCED,
  security_studies:                    COMPLEXITY.ADVANCED,
  us_foreign_policy:                   COMPLEXITY.ADVANCED,
  virology:                            COMPLEXITY.ADVANCED,
  business_ethics:                     COMPLEXITY.EXPERT,
  clinical_knowledge:                  COMPLEXITY.EXPERT,
  computer_security:                   COMPLEXITY.EXPERT,
  conceptual_physics:                  COMPLEXITY.EXPERT,
  management:                          COMPLEXITY.EXPERT,
  marketing:                           COMPLEXITY.EXPERT,
  medical_genetics:                    COMPLEXITY.EXPERT,
  nutrition:                           COMPLEXITY.EXPERT,
  professional_accounting:             COMPLEXITY.EXPERT,
  professional_law:                    COMPLEXITY.EXPERT,
  professional_medicine:               COMPLEXITY.EXPERT,
  professional_psychology:             COMPLEXITY.EXPERT,
};

const fmtTheme = (s) => s.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
const getComplexity = (s) => COMPLEXITY_MAP[s] ?? COMPLEXITY.INTERMEDIATE;
const now = () => new Date().toISOString();

// ── Lecture CSV (gère les champs multi-lignes) ────────────────────────────────
function readCsv(filePath, limit) {
  const content = fs.readFileSync(filePath, "utf-8");
  let rows = parse(content, {
    columns: true,
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
  });
  // Garder uniquement les lignes avec un sujet MMLU valide (snake_case)
  rows = rows.filter((r) => /^[a-z][a-z0-9_]*$/.test(r["Subject"]?.trim() ?? ""));
  return limit ? rows.slice(0, limit) : rows;
}

// ── ETL ───────────────────────────────────────────────────────────────────────
async function run({ csvPath, adminEmail, limit }) {
  console.log("Connexion PostgreSQL...");
  const pool = new Pool(DB_CONFIG);
  const client = await pool.connect();

  try {
    // ── 1. Trouver l'utilisateur et sa company ────────────────────────────────
    const uRes = await client.query(
      `SELECT "Id", "CompanyId" FROM "AspNetUsers" WHERE "Email" = $1 LIMIT 1`,
      [adminEmail]
    );
    if (!uRes.rows.length) throw new Error(`Utilisateur '${adminEmail}' introuvable.`);
    const { Id: userId, CompanyId: companyId } = uRes.rows[0];
    if (!companyId) throw new Error(`L'utilisateur '${adminEmail}' n'a pas de CompanyId. Utilisez companyadmin@companyadmin.com`);

    const cRes = await client.query(`SELECT "Name" FROM "Companies" WHERE "Id" = $1`, [companyId]);
    console.log(`Utilisateur : ${adminEmail} | Company : ${cRes.rows[0]?.Name} (id=${companyId})`);

    // ── 2. Extract ────────────────────────────────────────────────────────────
    console.log(`\n[EXTRACT] ${csvPath}`);
    const records = readCsv(csvPath, limit);
    console.log(`          ${records.length} lignes valides`);

    // ── 3. Transform ──────────────────────────────────────────────────────────
    const subjects = [...new Set(records.map((r) => r["Subject"].trim()))].sort();
    console.log(`\n[TRANSFORM] ${subjects.length} sujets détectés`);
    subjects.forEach((s) => console.log(`  · ${fmtTheme(s).padEnd(42)} → ${LABELS[getComplexity(s)]}`));

    // ── 4. Load : Thèmes ──────────────────────────────────────────────────────
    console.log("\n[LOAD] Thèmes...");
    const themeIdMap = {};
    for (let order = 0; order < subjects.length; order++) {
      const subject = subjects[order];
      const name = fmtTheme(subject);
      const ex = await client.query(
        `SELECT "Id" FROM themes WHERE "Name" = $1 AND "CompanyId" = $2 LIMIT 1`,
        [name, companyId]
      );
      if (ex.rows.length) {
        themeIdMap[subject] = ex.rows[0].Id;
        console.log(`  [SKIP] ${name}`);
      } else {
        const ins = await client.query(
          `INSERT INTO themes ("Name","Order","CompanyId","CreatedById","CreatedAt","Enable")
           VALUES ($1,$2,$3,$4,$5,true) RETURNING "Id"`,
          [name, order, companyId, userId, now()]
        );
        themeIdMap[subject] = ins.rows[0].Id;
        console.log(`  [+]    ${name}`);
      }
    }

    // ── 5. Load : Questions + Choices (batch) ─────────────────────────────────
    console.log(`\n[LOAD] Questions (${records.length} lignes) — batch par sujet...`);
    let inserted = 0, skipped = 0;

    for (const subject of subjects) {
      const subjectRecords = records.filter((r) => r["Subject"].trim() === subject);
      const themeId = themeIdMap[subject];
      const complexity = getComplexity(subject);
      const ts = now();

      // Récupérer les titres déjà existants pour ce thème (éviter doublons)
      const existing = await client.query(
        `SELECT "Title" FROM questions WHERE "ThemeId" = $1 AND "CompanyId" = $2`,
        [themeId, companyId]
      );
      const existingTitles = new Set(existing.rows.map((r) => r.Title));

      const newRecords = subjectRecords.filter(
        (r) => !existingTitles.has(r["Question"]?.trim())
      );
      skipped += subjectRecords.length - newRecords.length;

      if (!newRecords.length) continue;

      // Insérer toutes les questions du sujet en une seule requête
      const qValues = newRecords.map((_, i) => {
        const base = i * 7;
        return `($${base+1},$${base+2},$${base+3},1.0,$${base+4},$${base+5},$${base+6},$${base+7},true)`;
      }).join(",");

      const qParams = newRecords.flatMap((r) => [
        r["Question"].trim(), QCU, complexity, companyId, userId, themeId, ts,
      ]);

      const qRes = await client.query(
        `INSERT INTO questions ("Title","Type","Complexity","Points","CompanyId","CreatedById","ThemeId","CreatedAt","Enable")
         VALUES ${qValues} RETURNING "Id"`,
        qParams
      );

      // Insérer tous les choix en une seule requête
      const choiceRows = [];
      const choiceParams = [];
      let ci = 1;
      qRes.rows.forEach((row, idx) => {
        const rec = newRecords[idx];
        const correct = rec["Answer"]?.trim().toUpperCase();
        [["A","A"],["B","B"],["C","C"],["D","D"]].forEach(([col, ltr], order) => {
          const text = rec[col]?.trim();
          if (!text) return;
          choiceRows.push(`($${ci},$${ci+1},$${ci+2},$${ci+3},$${ci+4},true)`);
          choiceParams.push(text, ltr === correct, order, row.Id, ts);
          ci += 5;
        });
      });

      if (choiceRows.length) {
        await client.query(
          `INSERT INTO question_choices ("Text","IsCorrect","Order","QuestionId","CreatedAt","Enable")
           VALUES ${choiceRows.join(",")}`,
          choiceParams
        );
      }

      inserted += newRecords.length;
      console.log(`  [✓] ${fmtTheme(subject).padEnd(40)} +${newRecords.length} questions`);
    }

    console.log("\n" + "=".repeat(55));
    console.log("ETL TERMINÉ");
    console.log(`  Company   : ${cRes.rows[0]?.Name} (id=${companyId})`);
    console.log(`  Thèmes    : ${subjects.length}`);
    console.log(`  Insérées  : ${inserted} questions`);
    console.log(`  Ignorées  : ${skipped} (doublons)`);
    console.log("=".repeat(55));

  } finally {
    client.release();
    await pool.end();
  }
}

// ── CLI ───────────────────────────────────────────────────────────────────────
const args = process.argv.slice(2);
const getArg = (f) => { const i = args.indexOf(f); return i !== -1 ? args[i+1] : null; };

run({
  csvPath:    getArg("--csv")   ?? path.join(__dirname, "archive", "mmlu.csv"),
  adminEmail: getArg("--email") ?? "companyadmin@companyadmin.com",
  limit:      getArg("--limit") ? parseInt(getArg("--limit")) : null,
}).catch((e) => { console.error("ERREUR :", e.message); process.exit(1); });
