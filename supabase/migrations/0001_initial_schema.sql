-- =====================================================================
-- Caritas Connect · Fase 2.1 — Esquema inicial (Postgres + pgvector)
-- Sustituye a la vez DynamoDB (datos) y OpenSearch (vectores kNN).
-- Embeddings: 384 dimensiones (paraphrase-multilingual-MiniLM-L12-v2),
-- distancia coseno (operador <=>).
-- =====================================================================

create extension if not exists vector;

-- ---------------------------------------------------------------------
-- 1. USUARIOS (cuenta + roles)
--    Fase 2.2: enlazar `id_usuario` con auth.users de Supabase Auth.
-- ---------------------------------------------------------------------
create table if not exists usuarios (
  id_usuario     text primary key,
  email          text unique not null,
  password_hash  text,
  rol            text[] not null default '{}',
  fecha_registro timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- 2. SEDES (columnas renombradas a snake_case; el CSV venía en catalán)
-- ---------------------------------------------------------------------
create table if not exists sedes_caritas (
  id_sede        text primary key,
  nombre         text,                 -- antes "CÀRITAS"
  direccion      text,                 -- antes "ADREÇA"
  codigo_postal  text,                 -- antes "C.POSTAL"
  poblacio       text,                 -- antes "POBLACIÓ"
  email          text,
  horario        text,                 -- antes "HORARI D'ATENCIÓ"
  latitud        double precision,
  longitud       double precision
);

-- ---------------------------------------------------------------------
-- 3. VOLUNTARIOS  (id_voluntario = id_usuario)               [vector]
-- ---------------------------------------------------------------------
create table if not exists voluntarios (
  id_voluntario           text primary key,
  nombre                  text,
  ciudad                  text,
  edad                    int,
  descripcion_habilidades text,
  texto_busqueda          text,
  embedding               vector(384)
);

-- ---------------------------------------------------------------------
-- 4. DONANTES  (id_donante = id_usuario)                     [vector]
-- ---------------------------------------------------------------------
create table if not exists donantes (
  id_donante            text primary key,
  nombre                text,
  tipo_donante          text,
  ciudad                text,
  descripcion           text,
  preferencias_donacion text[],
  texto_busqueda        text,
  embedding             vector(384)
);

-- ---------------------------------------------------------------------
-- 5. BENEFICIARIOS  (id_beneficiario = id_usuario)           [vector]
--    ciudad/codigo_postal: nullable (los lee el frontend, no el CSV).
-- ---------------------------------------------------------------------
create table if not exists beneficiarios (
  id_beneficiario     text primary key,
  estado_ficha        text,
  resumen_situacion   text,
  condiciones_vivienda text,
  ciudad              text,
  codigo_postal       text,
  texto_busqueda      text,
  embedding           vector(384)
);

-- ---------------------------------------------------------------------
-- 6. EVENTOS                                                  [vector]
--    fecha/horario son TEXTO libre ("A convenir", "Lo antes posible").
--    fecha/horario/plazas_totales/id_creador/estado: los rellena la app.
-- ---------------------------------------------------------------------
create table if not exists eventos (
  id_evento            text primary key,
  titulo               text,
  ciudad               text,
  codigo_postal        text,
  fecha                text,
  horario              text,
  plazas_disponibles   int,
  plazas_totales       int,
  descripcion_detallada text,
  id_creador           text,
  estado               text default 'Activo',
  created_at           timestamptz not null default now(),
  texto_busqueda       text,
  embedding            vector(384)
);

-- ---------------------------------------------------------------------
-- 7. CAMPAÑAS DE DONACIÓN                                     [vector]
-- ---------------------------------------------------------------------
create table if not exists campanas_donacion (
  id_campana           text primary key,
  titulo               text,
  categoria            text,
  urgencia             text,
  descripcion_necesidad text,
  texto_busqueda       text,
  embedding            vector(384)
);

-- ---------------------------------------------------------------------
-- 8. INVENTARIO DE OBJETOS                                    [vector]
--    categoria/stock: nullable (los usa el frontend, no el CSV).
-- ---------------------------------------------------------------------
create table if not exists inventario_objetos (
  id_objeto       text primary key,
  nombre          text,
  id_sede         text references sedes_caritas(id_sede) on delete set null,
  categoria       text,
  descripcion     text,
  stock           int,
  texto_busqueda  text,
  embedding       vector(384)
);

-- ---------------------------------------------------------------------
-- 9. INSCRIPCIONES DE VOLUNTARIADO (transaccional, sin vector)
--    id_voluntario / id_evento: relación lógica (eventos se crean en runtime).
-- ---------------------------------------------------------------------
create table if not exists inscripciones_voluntariado (
  id_inscripcion    text primary key,
  id_voluntario     text,
  id_evento         text,
  fecha_inscripcion timestamptz not null default now(),
  estado            text default 'Confirmada',
  origen            text
);

-- ---------------------------------------------------------------------
-- 10. REGISTRO DE DONACIONES (creada por el sistema original; hoy vacía)
-- ---------------------------------------------------------------------
create table if not exists registro_donaciones (
  id_donacion text primary key,
  id_donante  text,
  id_campana  text,
  descripcion text,
  fecha       timestamptz not null default now()
);

-- ---------------------------------------------------------------------
-- Índices vectoriales (HNSW, coseno) sobre las 6 entidades con embedding
-- ---------------------------------------------------------------------
create index if not exists idx_voluntarios_embedding on voluntarios using hnsw (embedding vector_cosine_ops);
create index if not exists idx_donantes_embedding    on donantes    using hnsw (embedding vector_cosine_ops);
create index if not exists idx_beneficiarios_embedding on beneficiarios using hnsw (embedding vector_cosine_ops);
create index if not exists idx_eventos_embedding     on eventos     using hnsw (embedding vector_cosine_ops);
create index if not exists idx_campanas_embedding    on campanas_donacion using hnsw (embedding vector_cosine_ops);
create index if not exists idx_objetos_embedding     on inventario_objetos using hnsw (embedding vector_cosine_ops);

-- Índices auxiliares de filtrado habitual
create index if not exists idx_eventos_ciudad on eventos (lower(ciudad));
create index if not exists idx_eventos_creador on eventos (id_creador);
create index if not exists idx_inscripciones_voluntario on inscripciones_voluntariado (id_voluntario);

-- =====================================================================
-- Row Level Security: se ACTIVA en todas las tablas (deny-all por defecto).
--
-- La anon key es pública (viaja en el frontend); sin RLS cualquiera podría
-- leer/escribir vía la API REST automática de Supabase — incluido el campo
-- confidencial de los beneficiarios. Con RLS activado y SIN políticas,
-- anon/authenticated quedan bloqueadas, mientras que las Edge Functions
-- (service_role key) siguen con acceso total porque saltan RLS.
--
-- El seed (Fase 2.5) y las Edge Functions usan service_role / SQL Editor,
-- así que no se ven afectados. Fase 2.2/2.4: añadir políticas concretas
-- (p. ej. SELECT público de eventos y sedes) según qué lea el frontend.
-- =====================================================================
alter table usuarios                   enable row level security;
alter table sedes_caritas              enable row level security;
alter table voluntarios                enable row level security;
alter table donantes                   enable row level security;
alter table beneficiarios              enable row level security;
alter table eventos                    enable row level security;
alter table campanas_donacion          enable row level security;
alter table inventario_objetos         enable row level security;
alter table inscripciones_voluntariado enable row level security;
alter table registro_donaciones        enable row level security;
