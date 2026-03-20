## 🔐 1. Autenticación y Usuarios (Core)
Operaciones básicas de acceso y gestión de identidades. Todas estas funciones interactúan exclusivamente con DynamoDB.

* **`POST`** | `lambda: auth_login`
  * **Descripción:** Autentica a un usuario en la plataforma y devuelve un token de sesión.
* **`GET`** | `lambda: get_users`
  * **Descripción:** Obtiene el listado general de usuarios registrados en el sistema.
* **`GET`** | `lambda: get_user`
  * **Descripción:** Obtiene la información detallada de un usuario específico mediante su ID.

---

## 👥 2. Gestión de Perfiles (Lectura)
Endpoints dedicados a listar los diferentes actores que interactúan con la ONG.

* **`GET`** | `lambda: get_registered_volunteers`
  * **Descripción:** Recupera la lista de voluntarios activos y sus habilidades.
* **`GET`** | `lambda: get_registered_donators`
  * **Descripción:** Recupera la lista de donantes (empresas y particulares) y su tipología.
* **`GET`** | `lambda: get_registered_beneficiaries`
  * **Descripción:** Recupera el listado de beneficiarios y el estado de su Ficha Social.

---

## 📅 3. Eventos y Campañas (CRUD + Dual Write)
Las funciones de creación en este bloque son críticas: aplican **Escritura Dual**. Guardan la información completa en DynamoDB y envían el vector matemático (Embedding) a OpenSearch para futuras búsquedas semánticas.

* **`GET`** | `lambda: get_volunteer_events`
  * **Descripción:** Obtiene el listado completo de eventos de voluntariado disponibles.
* **`GET`** | `lambda: get_volunteer_event`
  * **Descripción:** Obtiene los detalles de un evento de voluntariado específico por su ID.
* **`POST`** | `lambda: create_volunteer_event` *(Dual Write)*
  * **Descripción:** Registra un nuevo evento. Vectoriza el título y la descripción para indexarlo en OpenSearch.
* **`GET`** | `lambda: get_donation_events`
  * **Descripción:** Obtiene el listado de campañas de donación activas y necesidades de almacén.
* **`GET`** | `lambda: get_donation_event`
  * **Descripción:** Obtiene los detalles y urgencia de una campaña de donación específica.
* **`POST`** | `lambda: create_donation_event` *(Dual Write)*
  * **Descripción:** Registra una nueva campaña de donación y vectoriza sus necesidades en OpenSearch.

---

## 🧠 4. Motores de IA y Predicción (RAG Core)
El núcleo de la innovación del proyecto. Estas Lambdas interceptan los datos, realizan búsquedas de similitud en OpenSearch y utilizan modelos LLM (Groq) para generar emparejamientos y textos personalizados.

* **`POST`** | `lambda: predict_volunteer_match`
  * **Descripción:** Cruza el perfil y las habilidades de un voluntario con los eventos activos.
  * **Ejemplo de Salida (JSON):**
    ```json
    {
      "eventos": [
        {
          "id_evento": "dde2af05-1135-4fcd-82cd-131296554858",
          "titulo": "Recogida de Juguetes en Rambla Nova",
          "match_percentage": 95,
          "justification": "Hola Pau, nos encantaría que participaras en la Recogida de Juguetes en Rambla Nova. Tu energía y dinamismo te hacen perfecto para atender el stand y clasificar juguetes por edades. Además, tu habilidad para hablar inglés y árabe podría ser muy útil para interactuar con los visitantes. ¡Serás un gran apoyo en este evento!"
        }
      ]
    }
    ```

* **`POST`** | `lambda: predict_donor_campaign_match`
  * **Descripción:** Analiza los productos o servicios que ofrece un donante y busca las campañas activas que más los necesitan.
  * **Ejemplo de Salida (JSON):**
    ```json
    {
      "campanas": [
        {
          "id_campana": "c2b1-4fcd-82cd-131296554858",
          "titulo": "Campaña de Invierno: Ropa y Abrigo",
          "match_percentage": 98,
          "justification": "Hola, en nombre de Cáritas te damos las gracias. Tu generosa oferta de abrigos y mantas polares es exactamente lo que necesitamos ahora mismo para nuestra Campaña de Invierno. Con estos artículos podremos ayudar directamente a varias familias en situación de infravivienda a afrontar la bajada de temperaturas. ¡Tu aportación tiene un impacto real e inmediato!"
        }
      ]
    }
    ```

* **`POST`** | `lambda: predict_beneficiary_objects`
  * **Descripción:** Analiza la situación de vulnerabilidad descrita en la Ficha Social y busca en el inventario/campañas los productos físicos que necesita con mayor urgencia.
  * **Ejemplo de Salida (JSON):**
    ```json
    {
      "recursos_asignados": {
        "objetos": [
          {
            "id_objeto": "obj-001",
            "nombre": "Lote de Refuerzo Alimentario e Higiene",
            "justification": "Dada la situación actual y la presencia de dos menores (4 y 7 años) en el hogar, hemos asignado este lote para garantizar el sustento básico de la familia durante este mes."
          },
          {
            "id_objeto": "obj-045",
            "nombre": "Kit de Material Escolar",
            "justification": "Para apoyar la educación de tus hijos y aliviar la carga de gastos educativos, hemos preparado este material escolar adaptado a sus edades."
          }
        ]
      }
    }
    ```

* **`POST`** | `lambda: predict_beneficiary_events`
  * **Descripción:** Analiza la Ficha Social y recomienda asistencia a eventos, talleres o servicios presenciales que ofrece la ONG para mejorar la situación a largo plazo.
  * **Ejemplo de Salida (JSON):**
    ```json
    {
      "recursos_asignados": {
        "eventos": [
          {
            "id_evento": "evt-012",
            "titulo": "Servicio de Comedor Social",
            "justification": "Te invitamos a hacer uso de nuestro comedor social. Es un espacio seguro donde tú y tus pequeños podéis recibir comidas calientes diarias mientras trabajamos juntos para estabilizar vuestra situación."
          },
          {
            "id_evento": "evt-089",
            "titulo": "Taller de Orientación Laboral",
            "justification": "Para apoyarte en la búsqueda de ingresos fijos, te sugerimos asistir a este taller donde nuestros orientadores te ayudarán a actualizar tu perfil y prepararte para nuevas oportunidades de empleo."
          }
        ]
      }
    }
    ```
