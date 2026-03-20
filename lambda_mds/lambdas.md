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
  * **Salida IA:** JSON con el Top 3 de eventos recomendados y una carta de invitación personalizada en segunda persona.
* **`POST`** | `lambda: predict_donor_campaign_match`
  * **Descripción:** Analiza los productos o servicios que ofrece un donante y busca las campañas activas que más los necesitan.
  * **Salida IA:** JSON que sugiere la mejor campaña para donar y redacta un mensaje de agradecimiento justificando el impacto de su donación.
* **`POST`** | `lambda: predict_beneficiary_resources`
  * **Descripción:** El recomendador más complejo. Analiza la situación de vulnerabilidad descrita en la Ficha Social del beneficiario.
  * **Salida IA:** JSON que asigna directamente productos del almacén (ej. "Mantas", "Leche de fórmula") y recomienda asistencia a eventos o talleres (ej. "Comedor Social", "Taller de Inserción").
