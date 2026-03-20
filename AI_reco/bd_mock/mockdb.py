import boto3
import uuid
import requests
import json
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

# ---------------------------------------------------------
# 1. FUNCIONES DE CREACIÓN DE TABLAS E ÍNDICES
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
        "settings": {
            "index": {
                "knn": True,
                "knn.algo_param.ef_search": 100
            }
        },
        "mappings": {
            "properties": {
                "id": {"type": "keyword"},
                "vector_field": {
                    "type": "knn_vector",
                    "dimension": 384, 
                    "method": {
                        "name": "hnsw",
                        "space_type": "l2",
                        "engine": "lucene"
                    }
                },
                "texto_busqueda": {"type": "text"}
            }
        }
    }
    
    requests.delete(f"{OS_URL}/{nombre_indice}")
    response = requests.put(f"{OS_URL}/{nombre_indice}", json=settings, headers={'Content-Type': 'application/json'})
    
    if response.status_code == 200:
        print(f"✅ [OpenSearch] Índice '{nombre_indice}' preparado.")
    else:
        print(f"❌ [OpenSearch] Error: {response.text}")

def insertar_dual(tabla_dynamo, index_os, item_dict, id_key, texto_para_vectorizar):
    tabla = dynamodb.Table(tabla_dynamo)
    tabla.put_item(Item=item_dict)
    
    if index_os and texto_para_vectorizar:
        vector = model_embed.encode([texto_para_vectorizar])[0].tolist()
        payload_os = {
            "id": item_dict[id_key],
            "vector_field": vector,
            "texto_busqueda": texto_para_vectorizar
        }
        requests.post(f"{OS_URL}/{index_os}/_doc/{item_dict[id_key]}", json=payload_os)

# ---------------------------------------------------------
# 2. EJECUCIÓN: CREACIÓN DE ESTRUCTURAS
# ---------------------------------------------------------

print("\n--- INICIANDO PREPARACIÓN DE BASES DE DATOS ---")

tablas_config = {
    'Usuarios': 'id_usuario',
    'Voluntarios': 'id_voluntario',
    'Donantes': 'id_donante',
    'Eventos': 'id_evento',
    'Campanas_Donacion': 'id_campana',
    'Inscripciones_Voluntariado': 'id_inscripcion',
    'Registro_Donaciones': 'id_donacion',
    'Beneficiarios': 'id_beneficiario',
    'Inventario_Objetos': 'id_objeto'
}

for tabla, pk in tablas_config.items():
    crear_tabla_dynamo(tabla, pk)

indices_os = ['beneficiarios_index', 'voluntarios_index', 'donantes_index', 'eventos_index', 'campanas_index', 'objetos_index']
for indice in indices_os:
    crear_indice_opensearch(indice)

# ---------------------------------------------------------
# 3. EJECUCIÓN: INGESTA DE MOCK DATA AMPLIADA
# ---------------------------------------------------------

print("\n--- INSERTANDO DATOS MULTIPLICADOS (DUAL WRITE) ---")

# -- VOLUNTARIOS --
id_pau = "vol-pau-1234"
id_marc = "vol-marc-5678"
id_elena = "vol-elena-9012"

voluntarios_mock = [
    {
        'id_voluntario': id_pau,
        'nombre': 'Pau',
        'ciudad': 'Tarragona',
        'edad': 21,
        'descripcion_habilidades': 'Estudiante universitario. Muy proactivo, hablo inglés y árabe. Ideal para clasificar ropa o interactuar con migrantes.'
    },
    {
        'id_voluntario': id_marc,
        'nombre': 'Marc',
        'ciudad': 'Reus',
        'edad': 35,
        'descripcion_habilidades': 'Tengo furgoneta propia. Fuerte físicamente, puedo cargar peso. Trabajo en logística y me conozco bien las carreteras de la provincia.'
    },
    {
        'id_voluntario': id_elena,
        'nombre': 'Elena',
        'ciudad': 'Tarragona',
        'edad': 48,
        'descripcion_habilidades': 'Profesora de primaria y psicóloga. Mucha paciencia y tacto. Acostumbrada a tratar con niños con dificultades de aprendizaje y personas mayores.'
    }
]
for item in voluntarios_mock:
    texto_rag = f"{item['descripcion_habilidades']} en {item['ciudad']}"
    insertar_dual('Voluntarios', 'voluntarios_index', item, 'id_voluntario', texto_rag)
print("✔️ Voluntarios insertados.")


# -- DONANTES --
id_don_hotel = "don-hotel-1234"
id_don_super = "don-super-5678"
id_don_particular = "don-part-9012"

donantes_mock = [
    {
        'id_donante': id_don_hotel,
        'nombre': 'Hotel Sol Salou',
        'tipo_donante': 'Empresa',
        'ciudad': 'Salou',
        'descripcion': 'Complejo hotelero en proceso de renovación total de habitaciones.',
        'preferencias_donacion': 'Muebles, camas, colchones, sábanas y toallas en buen estado.'
    },
    {
        'id_donante': id_don_super,
        'nombre': 'Supermercados Camp',
        'tipo_donante': 'Empresa',
        'ciudad': 'Tarragona',
        'descripcion': 'Cadena de supermercados con excedentes semanales.',
        'preferencias_donacion': 'Alimentos no perecederos, productos de higiene básica y limpieza.'
    },
    {
        'id_donante': id_don_particular,
        'nombre': 'Familia Martínez',
        'tipo_donante': 'Particular',
        'ciudad': 'Reus',
        'descripcion': 'Familia limpiando armarios por cambio de temporada.',
        'preferencias_donacion': 'Ropa de abrigo para adultos y niños, sacos de dormir.'
    }
]
for item in donantes_mock:
    texto_rag = f"{item['descripcion']} Preferencias: {item['preferencias_donacion']} en {item['ciudad']}"
    insertar_dual('Donantes', 'donantes_index', item, 'id_donante', texto_rag)
print("✔️ Donantes insertados.")


# -- CAMPAÑAS DE DONACIÓN --
campanas_mock = [
    {
        'id_campana': str(uuid.uuid4()),
        'titulo': 'Campaña de Invierno: Ropa y Abrigo',
        'categoria': 'Ropa',
        'urgencia': 'Alta',
        'descripcion_necesidad': 'Ante la bajada de temperaturas, necesitamos urgentemente abrigos, mantas y ropa térmica para personas sin hogar.'
    },
    {
        'id_campana': str(uuid.uuid4()),
        'titulo': 'Amueblando Nuevos Hogares',
        'categoria': 'Mobiliario',
        'urgencia': 'Media',
        'descripcion_necesidad': 'Varias familias han conseguido piso de alquiler social pero están vacíos. Necesitamos camas, mesas, sillas y ropa de cama.'
    },
    {
        'id_campana': str(uuid.uuid4()),
        'titulo': 'Despensa Solidaria',
        'categoria': 'Alimentación',
        'urgencia': 'Alta',
        'descripcion_necesidad': 'El banco de alimentos está bajo mínimos. Urgen conservas, leche, legumbres y productos de higiene personal.'
    }
]
for item in campanas_mock:
    texto_rag = f"{item['titulo']}: {item['descripcion_necesidad']}"
    insertar_dual('Campanas_Donacion', 'campanas_index', item, 'id_campana', texto_rag)
print("✔️ Campañas insertadas.")


# -- EVENTOS --
eventos_mock = [
    {
        'id_evento': str(uuid.uuid4()),
        'titulo': 'Recogida de Juguetes Rambla Nova',
        'ciudad': 'Tarragona',
        'descripcion_detallada': 'Atención al público en stand exterior. Necesitamos gente joven y dinámica para atraer a donantes, hablar idiomas y clasificar los juguetes recibidos.'
    },
    {
        'id_evento': str(uuid.uuid4()),
        'titulo': 'Ruta de Reparto Banco de Alimentos',
        'ciudad': 'Reus',
        'descripcion_detallada': 'Buscamos voluntarios con vehículo industrial o furgoneta para mover palets de comida desde el almacén central a las diferentes parroquias. Requiere esfuerzo físico.'
    },
    {
        'id_evento': str(uuid.uuid4()),
        'titulo': 'Taller de Refuerzo Escolar',
        'ciudad': 'Tarragona',
        'descripcion_detallada': 'Clases de repaso de matemáticas y lengua para niños de 6 a 12 años en riesgo de exclusión. Imprescindible habilidades docentes y empatía.'
    },
    {
        'id_evento': str(uuid.uuid4()),
        'titulo': 'Apoyo Comedor Social',
        'ciudad': 'Reus',
        'descripcion_detallada': 'Se requiere personal para ayudar a servir comidas calientes al mediodía, limpiar mesas y dar un trato cálido a los asistentes.'
    },
    {
        'id_evento': str(uuid.uuid4()),
        'titulo': 'Acompañamiento a Tercera Edad',
        'ciudad': 'Tarragona',
        'descripcion_detallada': 'Visitas a domicilio para combatir la soledad no deseada en ancianos. Dar paseos, leerles o simplemente conversar con ellos.'
    }
]
for item in eventos_mock:
    texto_rag = f"{item['titulo']} en {item['ciudad']}. {item['descripcion_detallada']}"
    insertar_dual('Eventos', 'eventos_index', item, 'id_evento', texto_rag)
print("✔️ Eventos insertados.")

# -- OBJETOS EN INVENTARIO --
objetos_mock = [
    {
        'id_objeto': str(uuid.uuid4()),
        'nombre': 'Lote Alimentos Infantiles',
        'descripcion': 'Leche de fórmula, potitos y cereales para bebés de 0 a 24 meses.'
    },
    {
        'id_objeto': str(uuid.uuid4()),
        'nombre': 'Kit Material Escolar Primaria',
        'descripcion': 'Mochila, libretas, estuches y lápices para niños en edad escolar.'
    },
    {
        'id_objeto': str(uuid.uuid4()),
        'nombre': 'Mantas y Radiador Eléctrico',
        'descripcion': 'Pack de abrigo para viviendas sin calefacción o familias en pobreza energética.'
    },
    {
        'id_objeto': str(uuid.uuid4()),
        'nombre': 'Silla de ruedas plegable',
        'descripcion': 'Silla de ruedas manual, ideal para personas con movilidad reducida severa.'
    }
]
for item in objetos_mock:
    texto_rag = f"{item['nombre']}: {item['descripcion']}"
    insertar_dual('Inventario_Objetos', 'objetos_index', item, 'id_objeto', texto_rag)
print("✔️ Objetos de inventario insertados.")

# -- BENEFICIARIOS --
beneficiarios_mock = [
    {
        'id_beneficiario': "ben-familia-1",
        'estado_ficha': 'Activa',
        'resumen_situacion': 'Madre soltera con bebé de 8 meses y un niño de 7 años. Perdió el empleo recientemente.',
        'condiciones_vivienda': 'Piso frío, les han cortado el gas por impago.'
    },
    {
        'id_beneficiario': "ben-anciano-2",
        'estado_ficha': 'Activa',
        'resumen_situacion': 'Hombre de 78 años, viudo. Pensión mínima. Sufrió un ictus y apenas puede caminar.',
        'condiciones_vivienda': 'Vive solo en un cuarto piso sin ascensor.'
    }
]
for item in beneficiarios_mock:
    texto_rag = f"{item['resumen_situacion']} {item['condiciones_vivienda']}"
    insertar_dual('Beneficiarios', 'beneficiarios_index', item, 'id_beneficiario', texto_rag)
print("✔️ Beneficiarios insertados.")

print("\n🚀 ¡Bases de datos ampliadas y listas!")
print(f"👉 ID de prueba PAU (Estudiante): {id_pau}")
print(f"👉 ID de prueba MARC (Transportista): {id_marc}")
print(f"👉 ID de prueba HOTEL (Donante Muebles): {id_don_hotel}")
print(f"👉 ID de prueba SUPERMERCADO (Donante Comida): {id_don_super}")