import boto3
import uuid
import requests
import json
import csv
import os
import re
import random  # <--- Añadido para la distribución aleatoria
from sentence_transformers import SentenceTransformer

# ---------------------------------------------------------
# 0. CONFIGURACIÓN E INICIALIZACIÓN
# ---------------------------------------------------------

print("⏳ Cargando modelo de Inteligencia Artificial (MiniLM-L12)...")
model_embed = SentenceTransformer('paraphrase-multilingual-MiniLM-L12-v2')

dynamodb = boto3.resource(
    'dynamodb', 
    endpoint_url='http://localhost:8000', 
    region_name='eu-west-1', 
    aws_access_key_id='mock', 
    aws_secret_access_key='mock'
)

OS_URL = "http://localhost:9200"

# --- LÓGICA DE IDS COHERENTES ---
def generar_id_sede(nombre_raw):
    if not nombre_raw: return "sede-desconocida"
    nombre_clean = nombre_raw.strip().lower()
    nombre_clean = re.sub(r'[^a-z0-9]+', '-', nombre_clean)
    nombre_clean = nombre_clean.strip('-')
    if nombre_clean.startswith("sede-"):
        return nombre_clean
    return f"sede-{nombre_clean}"

# --- OBTENER SEDES DESDE DYNAMO ---
def obtener_ids_sedes_reales():
    try:
        tabla = dynamodb.Table('Sedes_Caritas')
        response = tabla.scan(ProjectionExpression="id_sede")
        ids = [item['id_sede'] for item in response.get('Items', [])]
        return ids
    except Exception as e:
        print(f"⚠️ Error leyendo sedes: {e}")
        return []

# ---------------------------------------------------------
# 1. FUNCIONES DE BASE DE DATOS Y RAG
# ---------------------------------------------------------

def crear_tabla_dynamo(nombre_tabla, nombre_pk):
    try:
        table = dynamodb.create_table(
            TableName=nombre_tabla,
            KeySchema=[{'AttributeName': nombre_pk, 'KeyType': 'HASH'}],
            AttributeDefinitions=[{'AttributeName': nombre_pk, 'AttributeType': 'S'}],
            ProvisionedThroughput={'ReadCapacityUnits': 5, 'WriteCapacityUnits': 5}
        )
        table.wait_until_exists()
        print(f"✅ [DynamoDB] Tabla '{nombre_tabla}' creada.")
    except Exception:
        print(f"⚠️ [DynamoDB] La tabla '{nombre_tabla}' ya existe.")

def crear_indice_opensearch(nombre_indice):
    settings = {
        "settings": {"index": {"knn": True, "knn.algo_param.ef_search": 100}},
        "mappings": {
            "properties": {
                "id": {"type": "keyword"},
                "vector_field": {"type": "knn_vector", "dimension": 384, "method": {"name": "hnsw", "space_type": "l2", "engine": "lucene"}},
                "texto_busqueda": {"type": "text"}
            }
        }
    }
    requests.delete(f"{OS_URL}/{nombre_indice}")
    res = requests.put(f"{OS_URL}/{nombre_indice}", json=settings, headers={'Content-Type': 'application/json'})
    if res.status_code == 200: print(f"✅ [OpenSearch] Índice '{nombre_indice}' preparado.")

def insertar_dual(tabla_dynamo, index_os, item_dict, id_key, texto_para_vectorizar):
    if not item_dict.get(id_key):
        item_dict[id_key] = str(uuid.uuid4())
        
    dynamodb.Table(tabla_dynamo).put_item(Item=item_dict)
    
    if index_os and texto_para_vectorizar:
        vector = model_embed.encode([texto_para_vectorizar])[0].tolist()
        payload_os = {"id": item_dict[id_key], "vector_field": vector, "texto_busqueda": texto_para_vectorizar}
        requests.post(f"{OS_URL}/{index_os}/_doc/{item_dict[id_key]}", json=payload_os)

# ---------------------------------------------------------
# 2. FUNCIONES DE LECTURA Y CARGA
# ---------------------------------------------------------

def limpiar_diccionario(d):
    return {k.strip(): v.strip() for k, v in d.items() if k and v and v.strip()}

def abrir_csv_seguro(ruta):
    for enc in ['utf-8-sig', 'latin1', 'utf-8']:
        try:
            with open(ruta, mode='r', encoding=enc) as f:
                return list(csv.DictReader(f))
        except Exception: continue
    return []

def cargar_sedes_reales(ruta_archivo):
    print(f"📂 Procesando Sedes Reales...")
    try:
        with open(ruta_archivo, mode='r', encoding='utf-8-sig') as f: lector = list(csv.reader(f))
    except:
        with open(ruta_archivo, mode='r', encoding='latin1') as f: lector = list(csv.reader(f))
    
    encabezados = []
    for fila in lector:
        if fila and "CÀRITAS" in fila[0]: encabezados = fila; break
            
    tabla_sedes = dynamodb.Table('Sedes_Caritas')
    contador = 0
    for fila in lector:
        if not fila or len(fila) < 2 or not fila[1].strip() or "CÀRITAS" in fila[0]: continue
        item_limpio = limpiar_diccionario(dict(zip(encabezados, fila)))
        if item_limpio:
            item_limpio['id_sede'] = generar_id_sede(item_limpio.get('CÀRITAS'))
            tabla_sedes.put_item(Item=item_limpio)
            contador += 1
    print(f"✔️ {contador} sedes cargadas.")

def cargar_csv_rag_validado(ruta_archivo, tabla_dynamo, index_os, id_key, func_texto_rag):
    print(f"📂 Procesando {tabla_dynamo}...")
    filas = abrir_csv_seguro(ruta_archivo)
    sedes_existentes = obtener_ids_sedes_reales()
    
    contador = 0
    for fila in filas:
        item = limpiar_diccionario(fila)
        if not item or len(item) < 2: continue
        
        if id_key not in item or not item[id_key]: item[id_key] = str(uuid.uuid4())
            
        # VALIDACIÓN DE SEDE CON RANDOM FALLBACK
        if 'id_sede' in item:
            id_normalizado = generar_id_sede(item['id_sede'])
            if id_normalizado in sedes_existentes:
                item['id_sede'] = id_normalizado
            elif sedes_existentes:
                # Si no hay match exacto, pillamos una sede aleatoria de la lista real
                sede_aleatoria = random.choice(sedes_existentes)
                item['id_sede'] = sede_aleatoria

        texto_rag = func_texto_rag(item)
        insertar_dual(tabla_dynamo, index_os, item, id_key, texto_rag)
        contador += 1
    print(f"✔️ {contador} registros en {tabla_dynamo}.")

def cargar_usuarios_csv(ruta):
    print(f"📂 Cargando Usuarios...")
    filas = abrir_csv_seguro(ruta)
    tabla = dynamodb.Table('Usuarios')
    contador = 0
    for fila in filas:
        item = limpiar_diccionario(fila)
        if item and 'id_usuario' in item:
            tabla.put_item(Item=item)
            contador += 1
    print(f"✔️ {contador} usuarios cargados.")

# ---------------------------------------------------------
# 3. EJECUCIÓN
# ---------------------------------------------------------

if __name__ == "__main__":
    tablas_config = {
        'Usuarios': 'id_usuario',
        'Voluntarios': 'id_voluntario',
        'Donantes': 'id_donante',
        'Eventos': 'id_evento',
        'Campanas_Donacion': 'id_campana',
        'Inscripciones_Voluntariado': 'id_inscripcion',
        'Registro_Donaciones': 'id_donacion',
        'Beneficiarios': 'id_beneficiario',
        'Inventario_Objetos': 'id_objeto',
        'Sedes_Caritas': 'id_sede'
    }

    for tabla, pk in tablas_config.items():
        crear_tabla_dynamo(tabla, pk)

    indices_os = ['beneficiarios_index', 'voluntarios_index', 'donantes_index', 'eventos_index', 'campanas_index', 'objetos_index']
    for indice in indices_os:
        crear_indice_opensearch(indice)

    print("\n--- CARGANDO DATOS ---")

    # 1. SEDES PRIMERO
    cargar_sedes_reales('data/adreces_i_telefons.csv')

    # 2. USUARIOS
    cargar_usuarios_csv('data/usuarios.csv')

    # 3. VOLUNTARIOS
    cargar_csv_rag_validado('data/voluntarios.csv', 'Voluntarios', 'voluntarios_index', 'id_voluntario',
                            lambda r: f"{r.get('descripcion_habilidades', '')} en {r.get('ciudad', '')}")

    # 4. DONANTES
    cargar_csv_rag_validado('data/donantes.csv', 'Donantes', 'donantes_index', 'id_donante',
                            lambda r: f"{r.get('descripcion', '')} Prefs: {r.get('preferencias_donacion', '')}")

    # 5. EVENTOS
    cargar_csv_rag_validado('data/eventos.csv', 'Eventos', 'eventos_index', 'id_evento',
                            lambda r: f"{r.get('titulo', '')}. {r.get('descripcion_detallada', '')}")

    # 6. OBJETOS (Ahora distribuidos aleatoriamente si el ID no cuadra)
    cargar_csv_rag_validado('data/objetos.csv', 'Inventario_Objetos', 'objetos_index', 'id_objeto',
                            lambda r: f"Objeto: {r.get('nombre')}. Sede: {r.get('id_sede')}. {r.get('descripcion')}")

    # 7. BENEFICIARIOS
    cargar_csv_rag_validado('data/beneficiarios.csv', 'Beneficiarios', 'beneficiarios_index', 'id_beneficiario',
                            lambda r: f"{r.get('resumen_situacion', '')} {r.get('condiciones_vivienda', '')}")

    # 8. CAMPAÑAS
    cargar_csv_rag_validado('data/campañas.csv', 'Campanas_Donacion', 'campanas_index', 'id_campana',
                            lambda r: f"{r.get('titulo', '')}: {r.get('descripcion_necesidad', '')}")

    print("\n🚀 ¡SISTEMA LISTO! Datos distribuidos aleatoriamente por las sedes de la provincia.")