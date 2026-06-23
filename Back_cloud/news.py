import json
import os
import boto3
import smtplib
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from dotenv import load_dotenv

load_dotenv()

# --- 1. CONFIGURACIÓN DYNAMODB (Basado en tu script) ---
try:
    dynamodb = boto3.resource(
        'dynamodb', 
        endpoint_url='http://localhost:8000', 
        region_name='eu-west-1',
        aws_access_key_id='mock', 
        aws_secret_access_key='mock'
    )
except Exception as e:
    print(f"❌ Error al inicializar DynamoDB: {e}")

# --- 2. CREDENCIALES DE CORREO (desde variables de entorno) ---
SMTP_SERVER = os.environ.get("SMTP_SERVER", "smtp.gmail.com")
SMTP_PORT = int(os.environ.get("SMTP_PORT", "465"))
SMTP_USER = os.environ.get("SMTP_USER", "")
SMTP_PASS = os.environ.get("SMTP_PASS", "")

# --- 3. FUNCIONES DE BASE DE DATOS ---
def get_all_events():
    """Obtiene todos los eventos de la tabla con tus campos exactos."""
    table = dynamodb.Table('Eventos')
    response = table.scan()
    items = response.get('Items', [])
    # Ordenamos por plazas_disponibles (como métrica de urgencia/popularidad)
    return sorted(items, key=lambda x: int(x.get('plazas_disponibles', 0)), reverse=True)

def get_volunteers():
    """Obtiene a los voluntarios de tu tabla."""
    table = dynamodb.Table('Voluntarios')
    response = table.scan()
    return response.get('Items', [])

# --- 4. GENERACIÓN DE HTML ---
def generate_event_card(event, is_local=False):
    """Genera el HTML para un evento usando la estructura de la tabla Eventos."""
    titulo = event.get('titulo', 'Evento sin título')
    ciudad = event.get('ciudad', 'Desconocida')
    plazas = event.get('plazas_disponibles', 'Varias')
    desc = event.get('descripcion_detallada', '')[:100] + '...' # Truncamos descripción
    
    border_color = "#007bff" if is_local else "#eaeaea"
    icon = "📍" if is_local else "🔥"

    return f"""
    <div style="padding: 15px; border: 1px solid {border_color}; border-radius: 5px; margin-bottom: 15px; background-color: #fafafa;">
        <h3 style="margin: 0; color: #212529; font-size: 16px;">{titulo}</h3>
        <p style="color: #495057; font-size: 13px; margin: 5px 0;">
            {icon} <b>Ciudad:</b> {ciudad} | <b>Plazas:</b> {plazas}
        </p>
        <p style="color: #666; font-size: 12px;">{desc}</p>
        <a href="#" style="background-color: #007bff; color: white; padding: 8px 12px; text-decoration: none; border-radius: 4px; font-size: 12px; display: inline-block; margin-top: 5px;">Inscribirse</a>
    </div>
    """

def get_email_template(nombre_voluntario, ciudad, html_locales, html_otros):
    """Monta la estructura principal del correo HTML."""
    seccion_locales = f"<h2>Recomendados en {ciudad}</h2>{html_locales}" if html_locales else ""
    seccion_otros = f"<h2>Otras oportunidades</h2>{html_otros}" if html_otros else ""

    return f"""
    <html>
    <body style="font-family: Arial, sans-serif; color: #333; background-color: #f4f4f4; padding: 20px;">
        <div style="max-width: 600px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px;">
            <h1 style="color: #007bff;">¡Hola {nombre_voluntario}!</h1>
            <p>Aquí tienes las oportunidades de voluntariado más destacadas de esta semana:</p>
            {seccion_locales}
            {seccion_otros}
            <hr style="border: 0; border-top: 1px solid #eee; margin-top: 30px;">
            <p style="font-size: 11px; color: #999; text-align: center;">Recibes esto porque eres voluntario activo.</p>
        </div>
    </body>
    </html>
    """

# --- 5. LÓGICA DE ENVÍO SMTP ---
def send_email_smtp(destinatario, asunto, cuerpo_html):
    """Envía el correo usando SMTP_SSL de Gmail (Basado en tu código)."""
    msg = MIMEMultipart("alternative")
    msg['Subject'] = asunto
    msg['From'] = SMTP_USER
    msg['To'] = destinatario

    # Adjuntamos la versión HTML
    msg.attach(MIMEText(cuerpo_html, "html"))

    # Conexión y envío exacto al de tu script
    with smtplib.SMTP_SSL(SMTP_SERVER, SMTP_PORT) as server:
        server.login(SMTP_USER, SMTP_PASS)
        server.send_message(msg)

# --- 6. MANEJADOR DE LA LAMBDA ---
def lambda_handler(event, context):
    try:
        all_events = get_all_events()
        volunteers = get_volunteers()
        tabla_usuarios = dynamodb.Table('Usuarios') # <-- Necesitamos esta tabla
        
        enviados = 0
        
        for vol in volunteers:
            # 1. Sacamos los datos de la tabla Voluntarios
            v_id = vol.get('id_voluntario')
            v_nombre = vol.get('nombre', 'Voluntario')
            v_ciudad = vol.get('ciudad', '').strip()
            
            # 2. Vamos a buscar su email a la tabla Usuarios
            v_email = None
            if v_id:
                try:
                    res_usuario = tabla_usuarios.get_item(Key={'id_usuario': v_id})
                    if 'Item' in res_usuario:
                        v_email = res_usuario['Item'].get('email')
                except Exception as e:
                    print(f"Error buscando email para {v_id}: {e}")

            # Si le falta el email o la ciudad, pasamos al siguiente
            if not v_email or not v_ciudad:
                continue 

            # 3. Match de ciudad con los eventos
            locales = [e for e in all_events if e.get('ciudad', '').strip().lower() == v_ciudad.lower()]
            otros = [e for e in all_events if e.get('ciudad', '').strip().lower() != v_ciudad.lower()][:3]

            if not locales and not otros:
                continue # Si no hay eventos en absoluto, no enviamos nada

            # 4. Generar HTML y Enviar
            html_locales = "".join([generate_event_card(e, True) for e in locales])
            html_otros = "".join([generate_event_card(e, False) for e in otros])
            cuerpo_html = get_email_template(v_nombre, v_ciudad, html_locales, html_otros)

            print(f"⏳ Enviando newsletter a: {v_email} ({v_ciudad})")
            send_email_smtp(v_email, "Tu Newsletter Semanal de Voluntariado ❤️", cuerpo_html)
            print(f"✅ ¡Enviado con éxito a {v_email}!")
            enviados += 1

        return {
            'statusCode': 200,
            'body': json.dumps(f"Newsletter enviada correctamente a {enviados} voluntarios.")
        }

    except Exception as e:
        print(f"❌ Error crítico en la Lambda: {e}")
        return {'statusCode': 500, 'body': str(e)}

# Bloque para probarlo en local directamente ejecutando este archivo:
if __name__ == "__main__":
    lambda_handler(None, None)