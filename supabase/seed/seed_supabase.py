"""
Caritas Connect · Fase 2.5 — Seed de Supabase con embeddings.

Lee los CSV de AI_reco/bd_mock/data/, calcula los embeddings EN LOCAL con
sentence-transformers (mismo modelo MiniLM multilingüe, 384 dim, que usa el
RAG) y los sube a Supabase. No necesita Hugging Face.

Uso:
    pip install supabase sentence-transformers python-dotenv
    # En tu .env (o entorno):
    #   SUPABASE_URL=https://<ref>.supabase.co
    #   SUPABASE_SERVICE_ROLE_KEY=<service_role key>   (Settings -> API)
    python supabase/seed/seed_supabase.py
"""
import os
import csv
import json
import re
import random
import unicodedata

from dotenv import load_dotenv
from sentence_transformers import SentenceTransformer
from supabase import create_client

load_dotenv()

SUPABASE_URL = os.environ.get("SUPABASE_URL")
SERVICE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY")
if not SUPABASE_URL or not SERVICE_KEY:
    raise SystemExit("Faltan SUPABASE_URL y/o SUPABASE_SERVICE_ROLE_KEY en el entorno.")

supabase = create_client(SUPABASE_URL, SERVICE_KEY)

DATA_DIR = os.path.join(os.path.dirname(__file__), "..", "..", "AI_reco", "bd_mock", "data")

print("⏳ Cargando modelo de embeddings (MiniLM multilingüe)...")
model = SentenceTransformer("paraphrase-multilingual-MiniLM-L12-v2")


# ----------------------------- helpers -------------------------------
def embed(text: str) -> str:
    """Vector 384d como string '[...]' (pgvector parsea texto -> vector)."""
    return json.dumps(model.encode(text or "").tolist())


def read_csv(name: str):
    path = os.path.join(DATA_DIR, name)
    for enc in ("utf-8-sig", "latin1", "utf-8"):
        try:
            with open(path, mode="r", encoding=enc) as f:
                return list(csv.DictReader(f))
        except Exception:
            continue
    print(f"⚠️  No se pudo leer {name}")
    return []


def clean(row: dict) -> dict:
    return {
        (k.strip() if k else k): (v.strip() if isinstance(v, str) else v)
        for k, v in row.items()
        if k
    }


def _norm(s: str) -> str:
    return "".join(
        c for c in unicodedata.normalize("NFD", s or "") if unicodedata.category(c) != "Mn"
    ).upper()


def col(row: dict, *subs: str) -> str:
    """Busca una columna por subcadenas (ignora acentos/mayúsculas)."""
    for k, v in row.items():
        kn = _norm(k)
        if all(_norm(s) in kn for s in subs):
            return (v or "").strip() if isinstance(v, str) else (v or "")
    return ""


def to_int(value, default=None):
    try:
        return int(str(value).strip())
    except (TypeError, ValueError):
        return default


def to_float(value):
    try:
        return float(str(value).strip())
    except (TypeError, ValueError):
        return None


def upsert(table: str, rows: list):
    if not rows:
        print(f"  {table}: 0 filas")
        return
    try:
        supabase.table(table).upsert(rows).execute()
        print(f"  ✔ {table}: {len(rows)} filas")
    except Exception as e:
        print(f"  ❌ {table}: {e}")


def gen_id_sede(nombre: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "-", (nombre or "").strip().lower()).strip("-")
    if not s:
        return "sede-desconocida"
    return s if s.startswith("sede-") else f"sede-{s}"


# ----------------------------- loaders -------------------------------
def load_sedes():
    rows = []
    for r in read_csv("adreces_i_telefons.csv"):
        r = clean(r)
        nombre = col(r, "caritas")
        if not nombre:
            continue
        rows.append({
            "id_sede": gen_id_sede(nombre),
            "nombre": nombre,
            # "ADREÇA" aparece antes que "ADREÇA ELECTRÒNICA" en el CSV, así que
            # col() devuelve la dirección postal (no el email).
            "direccion": col(r, "adreca"),
            "codigo_postal": col(r, "postal"),
            "poblacio": col(r, "poblacio"),
            "email": col(r, "electr"),
            "horario": col(r, "horari"),
            "latitud": to_float(col(r, "latitud")),
            "longitud": to_float(col(r, "longitud")),
        })
    return rows


def load_usuarios():
    rows = []
    for r in read_csv("usuarios.csv"):
        r = clean(r)
        if not r.get("id_usuario"):
            continue
        try:
            rol = json.loads(r.get("rol") or "[]")
        except Exception:
            rol = [r.get("rol")] if r.get("rol") else []
        rows.append({
            "id_usuario": r["id_usuario"],
            "email": r.get("email"),
            "password_hash": r.get("password_hash"),
            "rol": rol,
            "fecha_registro": r.get("fecha_registro") or None,
        })
    return rows


def load_voluntarios():
    rows = []
    for r in read_csv("voluntarios.csv"):
        r = clean(r)
        if not r.get("id_voluntario"):
            continue
        texto = f"{r.get('descripcion_habilidades', '')} en {r.get('ciudad', '')}"
        rows.append({
            "id_voluntario": r["id_voluntario"],
            "nombre": r.get("nombre"),
            "ciudad": r.get("ciudad"),
            "edad": to_int(r.get("edad")),
            "descripcion_habilidades": r.get("descripcion_habilidades"),
            "texto_busqueda": texto,
            "embedding": embed(texto),
        })
    return rows


def load_donantes():
    rows = []
    for r in read_csv("donantes.csv"):
        r = clean(r)
        if not r.get("id_donante"):
            continue
        prefs_raw = r.get("preferencias_donacion", "") or ""
        prefs = [p.strip() for p in prefs_raw.split(",") if p.strip()]
        texto = f"{r.get('descripcion', '')} Prefs: {prefs_raw}"
        rows.append({
            "id_donante": r["id_donante"],
            "nombre": r.get("nombre"),
            "tipo_donante": r.get("tipo_donante"),
            "ciudad": r.get("ciudad"),
            "descripcion": r.get("descripcion"),
            "preferencias_donacion": prefs,
            "texto_busqueda": texto,
            "embedding": embed(texto),
        })
    return rows


def load_beneficiarios():
    rows = []
    for r in read_csv("beneficiarios.csv"):
        r = clean(r)
        if not r.get("id_beneficiario"):
            continue
        texto = f"{r.get('resumen_situacion', '')} {r.get('condiciones_vivienda', '')}"
        rows.append({
            "id_beneficiario": r["id_beneficiario"],
            "estado_ficha": r.get("estado_ficha"),
            "resumen_situacion": r.get("resumen_situacion"),
            "condiciones_vivienda": r.get("condiciones_vivienda"),
            "texto_busqueda": texto,
            "embedding": embed(texto),
        })
    return rows


def load_eventos():
    rows = []
    for r in read_csv("eventos.csv"):
        r = clean(r)
        if not r.get("id_evento"):
            continue
        texto = f"{r.get('titulo', '')}. {r.get('descripcion_detallada', '')}"
        rows.append({
            "id_evento": r["id_evento"],
            "titulo": r.get("titulo"),
            "ciudad": r.get("ciudad"),
            "codigo_postal": r.get("codigo_postal"),
            "plazas_disponibles": to_int(r.get("plazas_disponibles"), 0),
            "descripcion_detallada": r.get("descripcion_detallada"),
            "texto_busqueda": texto,
            "embedding": embed(texto),
        })
    return rows


def load_campanas():
    rows = []
    for r in read_csv("campañas.csv"):
        r = clean(r)
        if not r.get("id_campana"):
            continue
        texto = f"{r.get('titulo', '')}: {r.get('descripcion_necesidad', '')}"
        rows.append({
            "id_campana": r["id_campana"],
            "titulo": r.get("titulo"),
            "categoria": r.get("categoria"),
            "urgencia": r.get("urgencia"),
            "descripcion_necesidad": r.get("descripcion_necesidad"),
            "texto_busqueda": texto,
            "embedding": embed(texto),
        })
    return rows


def load_objetos(sede_ids):
    rows = []
    for r in read_csv("objetos.csv"):
        r = clean(r)
        if not r.get("id_objeto"):
            continue
        # Validar id_sede contra sedes reales; si no cuadra, asignar una al azar.
        id_sede = gen_id_sede(r.get("id_sede", ""))
        if id_sede not in sede_ids:
            id_sede = random.choice(sede_ids) if sede_ids else None
        texto = f"Objeto: {r.get('nombre', '')}. Sede: {id_sede}. {r.get('descripcion', '')}"
        rows.append({
            "id_objeto": r["id_objeto"],
            "nombre": r.get("nombre"),
            "id_sede": id_sede,
            "descripcion": r.get("descripcion"),
            "texto_busqueda": texto,
            "embedding": embed(texto),
        })
    return rows


# ------------------------------- main --------------------------------
def main():
    print("\n--- Sembrando Supabase ---")
    sedes = load_sedes()
    upsert("sedes_caritas", sedes)
    sede_ids = [s["id_sede"] for s in sedes]

    upsert("usuarios", load_usuarios())
    upsert("voluntarios", load_voluntarios())
    upsert("donantes", load_donantes())
    upsert("beneficiarios", load_beneficiarios())
    upsert("eventos", load_eventos())
    upsert("campanas_donacion", load_campanas())
    upsert("inventario_objetos", load_objetos(sede_ids))

    print("\n🚀 Seed completado.")


if __name__ == "__main__":
    main()
