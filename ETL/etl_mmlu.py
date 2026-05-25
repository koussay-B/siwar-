"""Extract  : lit mmlu.csv (archive/)
Transform: mappe subjects → themes, Q/A → questions + question_choices
Load     : insère dans Neon PostgreSQL

Usage :
    pip install -r requirements.txt
    python etl_mmlu.py
    python etl_mmlu.py --csv archive/mmlu_FR-FR.csv   # version française
"""

import argparse // pour les arguments en ligne de commande
import csv // pour lire le CSV de MMLU
import os // pour les opérations sur les chemins de fichiers
import sys // pour la sortie standard et les erreurs
from datetime import datetime, timezone // pour les timestamps
from typing import Optional // sécurité : pour les annotations de type

import psycopg2 // pour se connecter à PostgreSQL (Neon)

# Force UTF-8 output on Windows consoles : ywali yefhm autre langues
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

# ── Configuration base de données ─────────────────────────────────────────────
DB = dict(
    host="ep-cool-wildflower-aizd1otu-pooler.c-4.us-east-1.aws.neon.tech",
    port=5432,
    dbname="neondb",
    user="neondb_owner",
    password="npg_voKhmB5E7XDV",
    sslmode="require",
)

# ── Enum valeurs (doit correspondre au C# backend) ────────────────────────────
# QuestionType  : QCU=0, QCM=1, TrueFalse=2
QCU = 0

# ComplexityLevel : Beginner=0, Intermediate=1, Advanced=2, Expert=3
BEGINNER     = 0
INTERMEDIATE = 1
ADVANCED     = 2
EXPERT       = 3

# ── préparation / règle de transformation─────────────────────────────────
COMPLEXITY: dict[str, int] = {
    # Beginner
    "elementary_mathematics":           BEGINNER,
    "world_religions":                  BEGINNER,
    # Intermediate
    "high_school_biology":              INTERMEDIATE,
    "high_school_chemistry":            INTERMEDIATE,
    "high_school_computer_science":     INTERMEDIATE,
    "high_school_european_history":     INTERMEDIATE,
    "high_school_geography":            INTERMEDIATE,
    "high_school_government_and_politics": INTERMEDIATE,
    "high_school_macroeconomics":       INTERMEDIATE,
    "high_school_mathematics":          INTERMEDIATE,
    "high_school_microeconomics":       INTERMEDIATE,
    "high_school_physics":              INTERMEDIATE,
    "high_school_psychology":           INTERMEDIATE,
    "high_school_statistics":           INTERMEDIATE,
    "high_school_us_history":           INTERMEDIATE,
    "high_school_world_history":        INTERMEDIATE,
    "miscellaneous":                    INTERMEDIATE,
    "prehistory":                       INTERMEDIATE,
    "sociology":                        INTERMEDIATE,
    "global_facts":                     INTERMEDIATE,
    # Advanced
    "abstract_algebra":                 ADVANCED,
    "anatomy":                          ADVANCED,
    "astronomy":                        ADVANCED,
    "college_biology":                  ADVANCED,
    "college_chemistry":                ADVANCED,
    "college_computer_science":         ADVANCED,
    "college_mathematics":              ADVANCED,
    "college_medicine":                 ADVANCED,
    "college_physics":                  ADVANCED,
    "econometrics":                     ADVANCED,
    "electrical_engineering":           ADVANCED,
    "formal_logic":                     ADVANCED,
    "human_aging":                      ADVANCED,
    "international_law":                ADVANCED,
    "jurisprudence":                    ADVANCED,
    "logical_fallacies":                ADVANCED,
    "machine_learning":                 ADVANCED,
    "moral_disputes":                   ADVANCED,
    "moral_scenarios":                  ADVANCED,
    "philosophy":                       ADVANCED,
    "public_relations":                 ADVANCED,
    "security_studies":                 ADVANCED,
    "us_foreign_policy":                ADVANCED,
    "virology":                         ADVANCED,
    # Expert
    "business_ethics":                  EXPERT,
    "clinical_knowledge":               EXPERT,
    "computer_security":                EXPERT,
    "conceptual_physics":               EXPERT,
    "management":                       EXPERT,
    "marketing":                        EXPERT,
    "medical_genetics":                 EXPERT,
    "nutrition":                        EXPERT,
    "professional_accounting":          EXPERT,
    "professional_law":                 EXPERT,
    "professional_medicine":            EXPERT,
    "professional_psychology":          EXPERT,
}


# ── Helpers ───────────────────────────────────────────────────────────────────
def now() -> datetime:
    return datetime.now(timezone.utc)


def fmt_theme(subject: str) -> str:
    """'abstract_algebra' → 'Abstract Algebra'"""
    return subject.replace("_", " ").title()


def discover_user_table(cur) -> str:
    """Retourne le vrai nom de la table utilisateurs (snake_case ou PascalCase)."""
    cur.execute("""
        SELECT table_name FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name IN ('asp_net_users', 'AspNetUsers', 'aspnetusers', 'users')
        LIMIT 1
    """)
    row = cur.fetchone()
    return row[0] if row else None


def discover_company_table(cur) -> str:
    cur.execute("""
        SELECT table_name FROM information_schema.tables
        WHERE table_schema = 'public'
          AND table_name ILIKE '%compan%'
        LIMIT 1
    """)
    row = cur.fetchone()
    return row[0] if row else None

//bsh ya3rf anehou el esm es7i7 mte3 table

def discover_table(cur, *candidates: str) -> Optional[str]:
    """Retourne le premier nom de table trouvé parmi les candidats (insensible à la casse)."""
    for name in candidates:
        cur.execute("""
            SELECT table_name FROM information_schema.tables
            WHERE table_schema = 'public' AND table_name ILIKE %s LIMIT 1
        """, (name,))
        row = cur.fetchone()
        if row:
            return row[0]
    return None

//bsh yshouf ID eli mesta3mlinou fi les colonnes du table 

def detect_pascal(cur, table: str) -> bool:
    """Retourne True si la table utilise des colonnes PascalCase (ex: 'Id' au lieu de 'id')."""
    cur.execute("""
        SELECT 1 FROM information_schema.columns
        WHERE table_schema = 'public'
          AND table_name = %s
          AND column_name = 'Id'
        LIMIT 1
    """, (table,))
    return cur.fetchone() is not None


def to_pascal(name: str) -> str:
    return ''.join(w.capitalize() for w in name.split('_'))


# ── ETL principal ─────────────────────────────────────────────────────────────
def run(csv_path: str, admin_email: str, limit: Optional[int]) -> None:

    # ── Connexion ──────────────────────────────────────────────────────────────
    print("Connexion à PostgreSQL (Neon)...")
    try:
        conn = psycopg2.connect(**DB)
    except Exception as e:
        print(f"ERREUR connexion : {e}") // si la connexion échoue
        sys.exit(1)
    cur = conn.cursor()
    try:
        _run_etl(cur, conn, csv_path, admin_email, limit)
    except Exception as e: //edha t9as w houa makamlsh yelghi kolshay
        conn.rollback()
        print(f"\nERREUR inattendue : {e}")
        sys.exit(1)
    finally:
        cur.close()
        conn.close()


def _run_etl(cur, conn, csv_path: str, admin_email: str, limit: Optional[int]) -> None:

    # ── Découverte des tables réelles ──────────────────────────────────────────
    user_table     = discover_user_table(cur)
    company_table  = discover_company_table(cur)
    themes_table   = discover_table(cur, "Themes", "themes")
    questions_table = discover_table(cur, "Questions", "questions")
    choices_table  = discover_table(cur, "QuestionChoices", "question_choices", "QuestionChoice")

    if not user_table:
        print("ERREUR : table utilisateurs introuvable.")
        sys.exit(1)
    if not themes_table:
        print("ERREUR : table themes introuvable.")
        sys.exit(1)
    if not questions_table:
        print("ERREUR : table questions introuvable.")
        sys.exit(1)
    if not choices_table:
        print("ERREUR : table question_choices introuvable.")
        sys.exit(1)

    print(f"Table users    : {user_table}")
    print(f"Table companies: {company_table}")
    print(f"Table themes   : {themes_table}")
    print(f"Table questions: {questions_table}")
    print(f"Table choices  : {choices_table}")

    # ── Détection de la convention de nommage (PascalCase ou snake_case) ───────
    pascal = detect_pascal(cur, themes_table)
    print(f"Convention     : {'PascalCase' if pascal else 'snake_case'}")

    def C(name: str) -> str:
        """Retourne le nom de colonne entre guillemets dans la bonne casse."""
        return f'"{to_pascal(name)}"' if pascal else f'"{name}"'

    # ── Récupération de l'utilisateur admin ────────────────────────────────────
    # Essaie snake_case puis PascalCase pour les colonnes
    try:
        cur.execute(f'SELECT id, company_id FROM "{user_table}" WHERE email = %s LIMIT 1', (admin_email,))
    except psycopg2.Error:
        conn.rollback()
        cur.execute(f'SELECT "Id", "CompanyId" FROM "{user_table}" WHERE "Email" = %s LIMIT 1', (admin_email,))

    user_row = cur.fetchone()
    if not user_row:
        print(f"ERREUR : utilisateur '{admin_email}' introuvable. Lancez d'abord l'application pour seeder les données.")
        sys.exit(1)
    admin_id, company_id = user_row           //yhez admin_id w company_id mte3ou
    print(f"Admin trouvé   : id={admin_id}, company_id={company_id}")

    # ── Si l'admin n'a pas de company, prendre la première disponible ──────────
    if company_id is None and company_table:
        try:
            cur.execute(f'SELECT id FROM "{company_table}" WHERE enable = true LIMIT 1')
        except psycopg2.Error:
            conn.rollback()
            cur.execute(f'SELECT "Id" FROM "{company_table}" WHERE "Enable" = true LIMIT 1')
        c_row = cur.fetchone()
        if c_row:
            company_id = c_row[0]
            print(f"Company utilisée : id={company_id}")

    if not company_id:
        print("ERREUR : aucune company disponible. Créez une company dans l'application d'abord.")
        sys.exit(1)

    # ══════════════════════════════════════════════════════════════════════════
    # EXTRACT
    # ══════════════════════════════════════════════════════════════════════════
    print(f"\n[EXTRACT] Lecture de : {csv_path}")
    if not os.path.exists(csv_path):
        print(f"ERREUR : fichier introuvable → {csv_path}")
        sys.exit(1)

    records: list[dict] = []
    with open(csv_path, encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            records.append(row)
            if limit and len(records) >= limit:
                break

    print(f"         {len(records)} lignes extraites")

    # ══════════════════════════════════════════════════════════════════════════
    # TRANSFORM — collecter les sujets uniques
    # ══════════════════════════════════════════════════════════════════════════
    print("\n[TRANSFORM] Analyse des sujets...")
    subjects = sorted(set(r["Subject"].strip() for r in records)) //'set pour les sujets ywalou uniques ,sorted pour les trier par ordre alpahbetique
    print(f"            {len(subjects)} sujets uniques détectés")
    for s in subjects:
        lvl = COMPLEXITY.get(s, INTERMEDIATE) // bsh yearja3 leli ktebneha lfoug feha les theme w y3tiha niveau mta3ha
        lvl_name = ["Beginner", "Intermediate", "Advanced", "Expert"][lvl] // bsh yraja3 int li 3ndna w y7otlha esm mta3ou
        print(f"            · {fmt_theme(s):40s} → {lvl_name}") // tnadhef w t7ot les theme fi format mli7 w ywarri niveau mta3ou

    # ══════════════════════════════════════════════════════════════════════════
    # LOAD — Themes
    # ══════════════════════════════════════════════════════════════════════════
    print("\n[LOAD] Insertion des thèmes...")
    theme_id_map: dict[str, int] = {}
    for order, subject in enumerate(subjects):
        name = fmt_theme(subject)

        # Vérifier si le thème existe déjà
        cur.execute(
            f'SELECT {C("id")} FROM "{themes_table}" WHERE {C("name")} = %s AND {C("company_id")} = %s LIMIT 1',
            (name, company_id),
        )
        existing = cur.fetchone()
        if existing:
            theme_id_map[subject] = existing[0]
            print(f"       [SKIP] Thème existant : {name}")
        else:
            cur.execute(
                f"""
                INSERT INTO "{themes_table}"
                  ({C("name")}, {C("order")}, {C("company_id")}, {C("created_by_id")}, {C("created_at")}, {C("enable")})
                VALUES (%s, %s, %s, %s, %s, true)
                RETURNING {C("id")}
                """,
                (name, order, company_id, admin_id, now()),
            )
            theme_id_map[subject] = cur.fetchone()[0] // bsh y7ot id mta3 theme jdida fi map
            print(f"       [+] Thème créé      : {name}")

    conn.commit() // commit après l-insertion des thèmes 

    # ══════════════════════════════════════════════════════════════════════════
    # LOAD — Questions + Choices
    # ══════════════════════════════════════════════════════════════════════════
    total_records = len(records)
    print(f"\n[LOAD] Insertion des questions ({total_records} enregistrements)...")
    inserted = 0
    skipped  = 0

    for i, rec in enumerate(records, 1):
        subject      = rec["Subject"].strip()
        theme_id     = theme_id_map[subject]
        complexity   = COMPLEXITY.get(subject, INTERMEDIATE)
        title        = rec["Question"].strip()
        correct_ltr  = rec["Answer"].strip().upper()

        # Éviter les doublons : filtrage pour voir si la question existe deja fi la base de données bsh ykoun 
        cur.execute(
            f'SELECT {C("id")} FROM "{questions_table}" WHERE {C("title")} = %s AND {C("theme_id")} = %s LIMIT 1',
            (title, theme_id),
        )
        if cur.fetchone():
            skipped += 1
            continue

        # Insérer la question (type QCU = 0)
        cur.execute(
            f"""
            INSERT INTO "{questions_table}"
              ({C("title")}, {C("type")}, {C("complexity")}, {C("points")},
               {C("company_id")}, {C("created_by_id")}, {C("theme_id")}, {C("created_at")}, {C("enable")})
            VALUES (%s, %s, %s, 1.0, %s, %s, %s, %s, true)
            RETURNING {C("id")}
            """,
            (title, QCU, complexity, company_id, admin_id, theme_id, now()),
        )
        question_id = cur.fetchone()[0]

        # Insérer les 4 choix
        for choice_order, (col, letter) in enumerate([("A", "A"), ("B", "B"), ("C", "C"), ("D", "D")]):
            text = rec.get(col, "").strip()
            if not text:
                continue
            cur.execute(
                f"""
                INSERT INTO "{choices_table}"
                  ({C("text")}, {C("is_correct")}, {C("order")}, {C("question_id")}, {C("created_at")}, {C("enable")})
                VALUES (%s, %s, %s, %s, %s, true)
                """,
                (text, letter == correct_ltr, choice_order, question_id, now()),
            )

        inserted += 1

        # Commit par batch de 500 pour éviter les timeouts
        if inserted % 500 == 0:
            conn.commit()
            print(f"       Progress : {inserted + skipped}/{total_records} enregistrements traités ({inserted} insérés, {skipped} doublons)...")

    conn.commit()

    # ══════════════════════════════════════════════════════════════════════════
    # Résumé
    # ══════════════════════════════════════════════════════════════════════════
    print("\n" + "=" * 55)
    print("ETL TERMINÉ")
    print(f"  Thèmes    : {len(subjects)}")
    print(f"  Insérées  : {inserted} questions")
    print(f"  Ignorées  : {skipped} (doublons)")
    print("=" * 55)


# ── Entrée ────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="ETL MMLU → evalome22 PostgreSQL")
    parser.add_argument(
        "--csv",
        default=os.path.join(os.path.dirname(__file__), "archive", "mmlu.csv"),
        help="Chemin vers le fichier CSV MMLU (défaut: archive/mmlu.csv)",
    )
    parser.add_argument(
        "--email",
        default="admin@admin.com",
        help="Email de l'admin (défaut: admin@admin.com)",
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=None,
        help="Limiter le nombre de lignes (utile pour tester)",
    )
    args = parser.parse_args()
    run(csv_path=args.csv, admin_email=args.email, limit=args.limit)
