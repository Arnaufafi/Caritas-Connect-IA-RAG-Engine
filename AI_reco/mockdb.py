import boto3
import uuid

# Conectamos al DynamoDB Local del Docker
# Usamos credenciales falsas ('mock') porque en local no son necesarias
dynamodb = boto3.resource(
    'dynamodb', 
    endpoint_url='http://localhost:8000', 
    region_name='eu-west-1', 
    aws_access_key_id='mock', 
    aws_secret_access_key='mock'
)

def crear_tabla(nombre_tabla, nombre_pk):
    """Crea una tabla en DynamoDB definiendo solo la Primary Key (HASH)"""
    try:
        table = dynamodb.create_table(
            TableName=nombre_tabla,
            KeySchema=[{'AttributeName': nombre_pk, 'KeyType': 'HASH'}],
            AttributeDefinitions=[{'AttributeName': nombre_pk, 'AttributeType': 'S'}],
            ProvisionedThroughput={'ReadCapacityUnits': 5, 'WriteCapacityUnits': 5}
        )
        table.wait_until_exists()
        print(f"✅ Tabla '{nombre_tabla}' creada con éxito.")
    except Exception as e:
        print(f"⚠️ La tabla '{nombre_tabla}' ya existe o hubo un error.")

# 1. CREAMOS LAS TABLAS
tablas_config = {
    'Usuarios': 'id_usuario',
    'Voluntarios': 'id_voluntario',
    'Donantes': 'id_donante',
    'Eventos': 'id_evento',
    'Campanas_Donacion': 'id_campana',
    'Inscripciones_Voluntariado': 'id_inscripcion',
    'Registro_Donaciones': 'id_donacion',
    'Beneficiarios': 'id_beneficiario'
}

print("Iniciando creación de tablas...")
for tabla, pk in tablas_config.items():
    crear_tabla(tabla, pk)

# 2. INSERTAMOS MOCK DATA AMPLIADO
print("\nInsertando mock data ampliado para la demo...")

# Generamos UUIDs fijos para poder relacionarlos en las tablas intermedias
# Voluntarios
id_vol_marc = str(uuid.uuid4())
id_vol_elena = str(uuid.uuid4())
id_vol_pau = str(uuid.uuid4())

# Donantes
id_don_hotel = str(uuid.uuid4())
id_don_super = str(uuid.uuid4())
id_don_particular = str(uuid.uuid4())

# Eventos y Campañas
id_evento_juguetes = str(uuid.uuid4())
id_evento_comedor = str(uuid.uuid4())
id_campana_invierno = str(uuid.uuid4())
id_campana_muebles = str(uuid.uuid4())


# -- BENEFICIARIOS (Ficha Social) --
tabla_beneficiarios = dynamodb.Table('Beneficiarios')
beneficiarios_mock = [
    {
        'id_beneficiario': str(uuid.uuid4()),
        'parroquia_asignada': 'Cáritas Diocesana de Tarragona',
        'estado_ficha': 'Activa',
        'resumen_situacion': 'Familia monoparental, madre con 2 menores (4 y 7 años). Riesgo de exclusión severo, sin ingresos fijos. Necesitan refuerzo alimentario y material escolar.',
        'condiciones_vivienda': 'Piso compartido en Campclar, subalquilan una habitación con derecho a baño y cocina.'
    },
    {
        'id_beneficiario': str(uuid.uuid4()),
        'parroquia_asignada': 'Parroquia Sant Pere (Reus)',
        'estado_ficha': 'En Valoración',
        'resumen_situacion': 'Hombre de 55 años, parado de larga duración. Problemas de movilidad reducida.',
        'condiciones_vivienda': 'Infrahabitatge. Vive en un asentamiento en las afueras sin acceso regular a agua corriente ni calefacción.'
    },
    {
        'id_beneficiario': str(uuid.uuid4()),
        'parroquia_asignada': 'Cáritas Salou',
        'estado_ficha': 'Activa',
        'resumen_situacion': 'Pareja joven con un bebé recién nacido. Ambos perdieron el empleo recientemente en el sector hostelería.',
        'condiciones_vivienda': 'Piso de alquiler, aviso de desahucio inminente. Duermen en colchones en el suelo.'
    },
    {
        'id_beneficiario': str(uuid.uuid4()),
        'parroquia_asignada': 'Cáritas Diocesana de Tarragona',
        'estado_ficha': 'Cerrada',
        'resumen_situacion': 'Mujer joven migrante, completó el taller de inserción laboral y encontró trabajo fijo hace dos meses.',
        'condiciones_vivienda': 'Habitación alquilada estable.'
    }
]
for item in beneficiarios_mock:
    tabla_beneficiarios.put_item(Item=item)


# -- VOLUNTARIOS --
tabla_voluntarios = dynamodb.Table('Voluntarios')
voluntarios_mock = [
    {
        'id_voluntario': id_vol_marc,
        'id_usuario': str(uuid.uuid4()),
        'ciudad': 'Tarragona',
        'codigo_postal': '43001',
        'edad': 28,
        'descripcion_habilidades': 'Tengo furgoneta propia y disponibilidad de mañanas. Puedo cargar peso y hacer rutas de reparto.'
    },
    {
        'id_voluntario': id_vol_elena,
        'id_usuario': str(uuid.uuid4()),
        'ciudad': 'Reus',
        'codigo_postal': '43201',
        'edad': 45,
        'descripcion_habilidades': 'Psicóloga y profesora. Experiencia tratando con niños y personas mayores. Solo fines de semana.'
    },
    {
        'id_voluntario': id_vol_pau,
        'id_usuario': str(uuid.uuid4()),
        'ciudad': 'Tarragona',
        'codigo_postal': '43003',
        'edad': 21,
        'descripcion_habilidades': 'Estudiante universitario. Muy proactivo, hablo inglés y árabe. Ideal para clasificar ropa o comida.'
    }
]
for item in voluntarios_mock:
    tabla_voluntarios.put_item(Item=item)


# -- DONANTES --
tabla_donantes = dynamodb.Table('Donantes')
donantes_mock = [
    {
        'id_donante': id_don_hotel,
        'id_usuario': str(uuid.uuid4()),
        'tipo_donante': 'Empresa',
        'ciudad': 'Salou',
        'codigo_postal': '43840',
        'descripcion': 'Complejo hotelero renovando mobiliario.',
        'preferencias_donacion': '["muebles", "ropa de cama"]'
    },
    {
        'id_donante': id_don_super,
        'id_usuario': str(uuid.uuid4()),
        'tipo_donante': 'Empresa',
        'ciudad': 'Tarragona',
        'codigo_postal': '43002',
        'descripcion': 'Cadena de supermercados local.',
        'preferencias_donacion': '["alimentos", "productos de higiene"]'
    },
    {
        'id_donante': id_don_particular,
        'id_usuario': str(uuid.uuid4()),
        'tipo_donante': 'Particular',
        'ciudad': 'Reus',
        'codigo_postal': '43202',
        'descripcion': 'Familia donando ropa de invierno y juguetes en buen estado.',
        'preferencias_donacion': '["ropa", "juguetes"]'
    }
]
for item in donantes_mock:
    tabla_donantes.put_item(Item=item)


# -- EVENTOS --
tabla_eventos = dynamodb.Table('Eventos')
eventos_mock = [
    {
        'id_evento': id_evento_juguetes,
        'titulo': 'Recogida de Juguetes en Rambla Nova',
        'ciudad': 'Tarragona',
        'codigo_postal': '43001',
        'plazas_disponibles': 5,
        'descripcion_detallada': 'Evento al aire libre el sábado por la mañana. Se necesita gente dinámica para atender el stand y clasificar juguetes por edades.'
    },
    {
        'id_evento': id_evento_comedor,
        'titulo': 'Apoyo Comedor Social',
        'ciudad': 'Reus',
        'codigo_postal': '43201',
        'plazas_disponibles': 2,
        'descripcion_detallada': 'Se requiere personal para ayudar a servir comidas al mediodía y limpiar las instalaciones. Imprescindible trato humano y empatía.'
    }
]
for item in eventos_mock:
    tabla_eventos.put_item(Item=item)


# -- CAMPAÑAS DE DONACIÓN --
tabla_campanas = dynamodb.Table('Campanas_Donacion')
campanas_mock = [
    {
        'id_campana': id_campana_invierno,
        'categoria': 'Ropa y Abrigo',
        'urgencia': 'Alta',
        'descripcion_necesidad': 'Campaña contra el frío. Urgen mantas, sacos de dormir y abrigos para personas en situación de calle o infravivienda.'
    },
    {
        'id_campana': id_campana_muebles,
        'categoria': 'Mobiliario',
        'urgencia': 'Media',
        'descripcion_necesidad': 'Se necesitan camas, cunas y colchones para familias reubicadas recientemente.'
    }
]
for item in campanas_mock:
    tabla_campanas.put_item(Item=item)


# -- INSCRIPCIONES (Tabla Intermedia) --
tabla_inscripciones = dynamodb.Table('Inscripciones_Voluntariado')
inscripciones_mock = [
    {
        'id_inscripcion': str(uuid.uuid4()),
        'id_voluntario': id_vol_elena,
        'id_evento': id_evento_juguetes,
        'fecha_inscripcion': '2024-03-20'
    }
]
for item in inscripciones_mock:
    tabla_inscripciones.put_item(Item=item)


# -- REGISTRO DONACIONES (Tabla Intermedia) --
tabla_reg_donaciones = dynamodb.Table('Registro_Donaciones')
reg_donaciones_mock = [
    {
        'id_donacion': str(uuid.uuid4()),
        'id_donante': id_don_hotel,
        'id_campana': id_campana_muebles,
        'cantidad_detalles': '10 colchones individuales y 5 cunas en perfecto estado.',
        'fecha_donacion': '2024-03-18'
    },
    {
        'id_donacion': str(uuid.uuid4()),
        'id_donante': id_don_particular,
        'id_campana': id_campana_invierno,
        'cantidad_detalles': '3 bolsas grandes con abrigos de adulto y 2 mantas polares.',
        'fecha_donacion': '2024-03-19'
    }
]
for item in reg_donaciones_mock:
    tabla_reg_donaciones.put_item(Item=item)

print("✅ Todos los datos ampliados insertados correctamente en DynamoDB Local.")