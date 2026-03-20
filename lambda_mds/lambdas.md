## 🔐 1. Autenticación y Usuarios (Core)
Operaciones básicas de acceso y gestión de identidades. Todas estas funciones interactúan exclusivamente con DynamoDB.

* **`POST`** | `lambda: auth_login`
  * **Descripción:** Autentica a un usuario en la plataforma y devuelve un token de sesión.
* **`GET`** | `lambda: get_users`
  * **Descripción:** Obtiene el listado general de usuarios registrados en el sistema.
* **`GET`** | `lambda: get_user`
  * **Descripción:** Obtiene la información detallada de un usuario específico mediante su ID.
* **`PUT`** | `lambda: update_user`
  * **Descripción:** Modifica los datos de acceso o configuración básica de un usuario.
* **`DELETE`** | `lambda: delete_user`
  * **Descripción:** Elimina un usuario del sistema (Soft-delete o Hard-delete en DynamoDB).

---

## 👥 2. Gestión de Perfiles (CRUD + Dual Write)
Endpoints dedicados a gestionar los diferentes actores que interactúan con la ONG. Todo perfil que contenga descripciones, habilidades o situaciones complejas se guarda en DynamoDB y se vectoriza en OpenSearch.

* **`GET`** | `lambda: get_registered_volunteers`
  * **Descripción:** Recupera la lista de voluntarios activos y sus habilidades.
* **`PUT`** | `lambda: update_volunteer` *(Dual Write)*
  * **Descripción:** Actualiza el perfil de un voluntario (ej. nuevas habilidades). Re-vectoriza el perfil en OpenSearch.
* **`DELETE`** | `lambda: delete_volunteer` *(Dual Write)*
  * **Descripción:** Da de baja a un voluntario y elimina su vector de OpenSearch.

* **`GET`** | `lambda: get_registered_donators`
  * **Descripción:** Recupera la lista de donantes (empresas y particulares) y su tipología.
* **`PUT`** | `lambda: update_donator` *(Dual Write)*
  * **Descripción:** Actualiza los datos, descripción de la empresa o preferencias de donación. Se vectoriza en OpenSearch para permitir proactividad (ej. avisar a un hotel cuando se necesiten camas).
* **`DELETE`** | `lambda: delete_donator` *(Dual Write)*
  * **Descripción:** Elimina el perfil de un donante del sistema y limpia su vector.

* **`GET`** | `lambda: get_registered_beneficiaries`
  * **Descripción:** Recupera el listado de beneficiarios y el estado de su Ficha Social.
* **`PUT`** | `lambda: update_beneficiary` *(Dual Write)*
  * **Descripción:** Actualiza la situación (Ficha Social) del beneficiario. Fundamental actualizar el vector en OpenSearch para que la IA le recomiende los recursos correctos.
* **`DELETE`** | `lambda: delete_beneficiary` *(Dual Write)*
  * **Descripción:** Cierra el expediente del beneficiario y limpia sus datos del motor de búsqueda.

---

## 📅 3. Eventos y Campañas (CRUD + Dual Write)
Las operaciones en este bloque guardan la información completa en DynamoDB y sincronizan el vector matemático (Embedding) en OpenSearch para mantener el motor RAG actualizado.

* **`POST`** | `lambda: create_volunteer_event` *(Dual Write)*
  * **Descripción:** Registra un nuevo evento. Vectoriza el título y la descripción para indexarlo en OpenSearch.
* **`GET`** | `lambda: get_volunteer_events`
  * **Descripción:** Obtiene el listado completo de eventos de voluntariado disponibles.
* **`GET`** | `lambda: get_volunteer_event`
  * **Descripción:** Obtiene los detalles de un evento de voluntariado específico por su ID.
* **`PUT`** | `lambda: update_volunteer_event` *(Dual Write)*
  * **Descripción:** Modifica los detalles de un evento. Vuelve a calcular el vector y sobrescribe el documento en OpenSearch.
* **`DELETE`** | `lambda: delete_volunteer_event` *(Dual Write)*
  * **Descripción:** Cancela un evento. Elimina el registro de DynamoDB y el vector de OpenSearch para evitar falsas recomendaciones de la IA.

* **`POST`** | `lambda: create_donation_event` *(Dual Write)*
  * **Descripción:** Registra una nueva campaña de donación y vectoriza sus necesidades en OpenSearch.
* **`GET`** | `lambda: get_donation_events`
  * **Descripción:** Obtiene el listado de campañas de donación activas y necesidades de almacén.
* **`GET`** | `lambda: get_donation_event`
  * **Descripción:** Obtiene los detalles y urgencia de una campaña de donación específica.
* **`PUT`** | `lambda: update_donation_event` *(Dual Write)*
  * **Descripción:** Actualiza las necesidades de una campaña y sincroniza el nuevo vector en OpenSearch.
* **`DELETE`** | `lambda: delete_donation_event` *(Dual Write)*
  * **Descripción:** Finaliza una campaña y la elimina de las bases de datos para que no se recomiende a futuros donantes.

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
