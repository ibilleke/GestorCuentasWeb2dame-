# Gestor de Gastos

### Controla tu salario y tus gastos en un solo lugar, sin hojas de cálculo.

[![Node.js](https://img.shields.io/badge/Node.js-24-339933?logo=node.js&logoColor=white)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Express](https://img.shields.io/badge/Express-4-000000?logo=express&logoColor=white)](https://expressjs.com)
[![SQLite](https://img.shields.io/badge/SQLite-node:sqlite-003B57?logo=sqlite&logoColor=white)](https://nodejs.org/api/sqlite.html)
[![EJS](https://img.shields.io/badge/EJS-SSR-B4CA65?logo=ejs&logoColor=black)](https://ejs.co)
[![pnpm](https://img.shields.io/badge/pnpm-11-F69220?logo=pnpm&logoColor=white)](https://pnpm.io)
[![Tests](https://img.shields.io/badge/tests-22%20passing-067647)](#pruebas)
[![Arquitectura](https://img.shields.io/badge/arquitectura-MVC-1D2939)](#patrón-de-arquitectura-mvc)

Monolito con renderizado del lado del servidor · Examen 1 · Desarrollo Web 2

---

## Objetivo del software

**Gestor de Gastos** es una aplicación web para administrar finanzas personales. El usuario registra su **salario** y sus **gastos**, y la aplicación le muestra al instante cuánto dinero le queda disponible y qué porcentaje de su ingreso ya consumió.

### ¿Qué hace?

- **Registro e inicio de sesión** de usuarios, con contraseñas cifradas.
- **Sesiones y rutas protegidas**: nadie que no haya iniciado sesión accede a las funcionalidades internas.
- **CRUD completo de gastos**: crear, listar, editar y eliminar, cada uno con descripción, monto, categoría y fecha.
- **Panel financiero**: balance disponible (salario − gastos), barra de presupuesto (porcentaje gastado) y resumen de ingreso, total gastado y número de movimientos.
- **Aislamiento por usuario**: cada persona solo ve y modifica sus propios gastos.

### ¿Para quién?

Para cualquier persona que quiera llevar un control simple de su dinero mes a mes: estudiantes, trabajadores independientes o cualquiera que hoy usaría una libreta o una hoja de cálculo y prefiera algo más ordenado y visual.

---

## Estructura de carpetas

El proyecto separa responsabilidades por capa, siguiendo el patrón MVC.

```
examen 1 desarrollo web 2/
├── src/                        # Código de la aplicación (TypeScript)
│   ├── server.ts               # Punto de entrada: arranca el servidor HTTP
│   ├── app.ts                  # Ensamblado de Express (middlewares, rutas, vistas)
│   ├── config.ts               # Configuración por variables de entorno (.env)
│   ├── db.ts                   # Conexión SQLite y esquema (tablas)
│   ├── models/                 # MODELO — acceso a datos
│   │   ├── userModel.ts
│   │   └── gastoModel.ts
│   ├── controllers/            # CONTROLADOR — lógica de cada acción
│   │   ├── authController.ts
│   │   ├── dashboardController.ts
│   │   └── gastoController.ts
│   ├── routes/                 # Mapeo de URLs a controladores
│   │   ├── authRoutes.ts
│   │   └── gastoRoutes.ts
│   ├── middleware/             # Piezas transversales
│   │   ├── auth.ts             # Protección de rutas y datos de sesión
│   │   └── csrf.ts             # Token anti-CSRF
│   └── types/
│       └── session.d.ts        # Tipado de la sesión
├── views/                      # VISTA — plantillas EJS (HTML en el servidor)
│   ├── layout.ejs              # Plantilla base compartida
│   ├── dashboard.ejs
│   ├── error.ejs
│   ├── auth/
│   │   ├── login.ejs
│   │   └── register.ejs
│   └── gastos/
│       ├── list.ejs
│       └── form.ejs
├── public/                     # Recursos estáticos servidos al navegador
│   ├── css/styles.css
│   └── js/app.js               # JS mínimo (confirmaciones), compatible con CSP
├── tests/                      # Pruebas de integración (node:test + supertest)
│   ├── setup.ts
│   ├── auth.test.ts
│   ├── gastos.test.ts
│   ├── security.test.ts
│   └── ratelimit.test.ts
├── data/                       # Base de datos SQLite (se crea sola)
├── package.json
├── tsconfig.json               # Compilación (solo src)
├── tsconfig.test.json          # Chequeo de tipos (src + tests)
├── pnpm-workspace.yaml         # Config de pnpm (allowBuilds)
├── .env.example                # Plantilla de variables de entorno
└── README.md
```

---

## Justificación de tecnologías

| Capa | Elección | Por qué |
|------|----------|---------|
| **Lenguaje** | TypeScript | Tipado estático sobre JavaScript: detecta errores en tiempo de compilación, documenta los contratos entre capas (modelos, controladores) y hace el código más mantenible sin cambiar de ecosistema. |
| **Runtime** | Node.js 24 | Requerido por el examen; su versión 24 incluye el módulo nativo `node:sqlite`, lo que elimina dependencias que compilan binarios. |
| **Framework** | Express | El framework web más establecido de Node: minimalista, con enrutamiento y middlewares claros. Encaja de forma natural con un monolito MVC y con vistas renderizadas en el servidor. |
| **Vistas** | EJS | Plantillas HTML renderizadas **en el servidor** (requisito). Sintaxis cercana al HTML, escape automático de variables (defensa contra XSS) y una plantilla base (`layout.ejs`) reutilizable. |
| **Base de datos** | SQLite (`node:sqlite`) | **Sin servidor, portable y en un solo archivo** (requisito). Al usar el módulo nativo de Node 24 no requiere instalar ni compilar nada (`better-sqlite3` fallaba al no encontrar Python para compilar en Windows). La base se crea sola en `data/app.db`. |
| **Seguridad** | helmet · express-rate-limit · bcryptjs · CSRF propio | Cabeceras HTTP seguras, límite anti fuerza bruta, hash de contraseñas y token anti-CSRF con `node:crypto`. |
| **Gestor de paquetes** | pnpm | Instalaciones rápidas y deterministas, con almacén enlazado que ahorra espacio en disco. |
| **Pruebas** | node:test + supertest | Runner de pruebas **nativo** de Node (cero dependencias extra) y `supertest` para ejercitar la app por HTTP sin abrir un puerto. |

> **Decisión clave sobre la base de datos:** el enunciado pedía "SQLite simple, sin servidor, portable". La opción habitual, `better-sqlite3`, no tiene binario precompilado para Node 24 e intentaba compilar con `node-gyp`, que fallaba por falta de Python en el entorno. Se migró a `node:sqlite`, incluido de fábrica en Node 24: misma API, cero compilación, máxima portabilidad.

---

## Patrón de arquitectura (MVC)

La aplicación es un **monolito** organizado con el patrón **Modelo-Vista-Controlador**. Cada petición sigue un camino claro y cada capa tiene una única responsabilidad.

```mermaid
flowchart LR
    A[Navegador] -->|HTTP| B[Rutas<br/>src/routes]
    B --> C[Middleware<br/>auth · csrf]
    C --> D[Controlador<br/>src/controllers]
    D -->|consulta / escribe| E[Modelo<br/>src/models]
    E -->|SQL parametrizado| F[(SQLite<br/>data/app.db)]
    D -->|render con datos| G[Vista EJS<br/>views]
    G -->|HTML| A
```

| Capa | Dónde vive | Responsabilidad |
|------|------------|-----------------|
| **Modelo** | `src/models/` + `src/db.ts` | Define las entidades (`User`, `Gasto`) y encapsula **todo** el acceso a datos mediante consultas SQL parametrizadas (previene inyección SQL). El controlador nunca escribe SQL directamente. |
| **Vista** | `views/*.ejs` | Presentación. Plantillas EJS renderizadas en el servidor; reciben datos ya procesados y los muestran. `layout.ejs` centraliza cabecera, navegación y pie. |
| **Controlador** | `src/controllers/` | Orquesta el flujo: lee la petición, valida entradas, invoca al modelo y elige qué vista renderizar (o a dónde redirigir). Ejemplo: `gastoController.ts` implementa las cuatro operaciones del CRUD. |
| **Enrutamiento** | `src/routes/` | Traduce URLs y métodos HTTP a acciones del controlador (por ejemplo `PUT /gastos/:id → gastoController.actualizar`). |
| **Ensamblado / arranque** | `app.ts` (arma la app) y `server.ts` (la arranca) | Separar ambos permite **probar la app sin abrir un puerto**. |

**Flujo de una acción típica** (crear un gasto): el navegador envía `POST /gastos` → la ruta pasa por los middlewares de sesión y CSRF → `gastoController.crear` valida el monto y la descripción → llama a `gastoModel.crearGasto` → el modelo inserta en SQLite → el controlador redirige al panel, que vuelve a renderizarse con el nuevo gasto.

---

## Proveedor y modelo de IA

Este proyecto se desarrolló con asistencia de un **agente de programación**.

| Elemento | Detalle |
|----------|---------|
| **Herramienta / arnés** | **Oh My Pi (omp)** — un arnés (harness) de programación agéntica que le da al modelo herramientas para leer, editar y ejecutar código, navegar en un navegador real y correr pruebas. |
| **Proveedor del modelo** | **Anthropic** |
| **Modelo específico** | **Claude Opus 4** (identificador de sesión `anthropic/claude-opus-4`) |
| **Servidor MCP** | **Context7** — configurado para consultar documentación actualizada de librerías y frameworks. |

**¿Por qué este modelo?** Claude Opus 4 es el modelo de mayor capacidad de razonamiento de Anthropic, apto para tareas que abarcan **varios archivos a la vez** (refactorizaciones, separar `app`/`server`, migrar de npm a pnpm) y que exigen **verificar** el resultado, no solo escribir código. Dentro del arnés, el modelo no solo redacta: ejecuta la app, prueba los endpoints con `curl`, abre la interfaz en un navegador headless para revisar el diseño y corre la suite de pruebas.

> Para investigar buenas prácticas y cambios recientes (por ejemplo, el reemplazo de `onlyBuiltDependencies` por `allowBuilds` en **pnpm 11**) se combinó documentación oficial y búsqueda web, citando las fuentes.

---

## Constitución del arnés agéntico

El arnés **Oh My Pi** se configura por capas que condicionan cómo trabaja el agente. Así se aplicó en este proyecto:

### 1. Archivos de contexto

Convenciones que el arnés carga automáticamente al iniciar la sesión, sin que haya que pedirlo:

- **`AGENTS.md` / `.omp/AGENTS.md`** — contexto de proyecto (convenciones, arquitectura, comandos). Se inyecta en un bloque `<context>` al comienzo de la sesión.
- **`RULES.md` (sticky)** — reglas duras y persistentes que se re-adjuntan cerca de cada turno para que no se "pierdan" en conversaciones largas. En este entorno se configuró un `RULES.md` a nivel de usuario (`~/.omp/agent/RULES.md`) para fijar el **modo de comunicación por defecto**.

### 2. Reglas (rulebook)

Reglas de estilo e ingeniería que el agente **debe** respetar. Durante el desarrollo se aplicaron reglas integradas de TypeScript, entre ellas:

| Regla | Qué exige |
|-------|-----------|
| `ts-no-any` | Prohíbe `any`; usar `unknown`, tipos de dominio o guardas de tipo. |
| `ts-import-type` | Importaciones de solo-tipo con `import type`. |
| `ts-no-dynamic-import` | `await import()` solo cuando el módulo se resuelve en tiempo de ejecución (con justificación). |
| `ts-no-tiny-functions` | No extraer funciones de una sola línea sin valor real. |
| `ts-set-map` | `Record` para tablas estáticas; `Set`/`Map` para colecciones dinámicas. |
| `ts-no-return-type` | Exportar tipos con nombre en vez de `ReturnType<typeof fn>`. |

Estas reglas moldearon el código: por ejemplo, el tipo del agente de pruebas se importó con nombre (`import type { Agent }`) en lugar de `ReturnType`, y el `import` dinámico de la app en los tests lleva un comentario que justifica la excepción.

### 3. Habilidades (skills)

Conocimiento especializado que el agente carga cuando aplica:

- **`frontend-design`** — guía de diseño visual; se usó para el rediseño de la interfaz (dirección "ledger", tipografía monoespaciada tabular para el dinero, jerarquía y responsividad).
- **`caveman`** — modo de comunicación ultra-comprimido para las respuestas del chat.
- **`context7-mcp`** — uso del servidor MCP de documentación.

### 4. Instrucciones y flujo de trabajo

El comportamiento del agente sigue un ciclo disciplinado:

```mermaid
flowchart TD
    A[Entender la tarea] --> B[Investigar el código<br/>grep · glob · read]
    B --> C[Planificar<br/>lista de tareas por fases]
    C --> D[Implementar<br/>edit · write en la fuente]
    D --> E[Verificar<br/>tests · curl · navegador]
    E -->|falla| D
    E -->|ok| F[Limpieza final]
```

- **Herramientas especializadas** para cada trabajo: búsqueda por patrón (`grep`), navegación de estructura (`glob`), lectura selectiva (`read`) y ediciones quirúrgicas (`edit`).
- **Planificación por fases** con una lista de tareas visible que se va marcando a medida que avanza.
- **Verificación obligatoria** antes de dar algo por terminado: se levantó el servidor y se probaron los endpoints con `curl`, se abrió la app en un **navegador headless** para revisar el diseño y se ejecutó la **suite de 22 pruebas**.
- **Limpieza final**: eliminar datos de prueba y artefactos temporales una vez confirmado que todo funciona.

---

## Cómo ejecutar

> Requiere **Node.js 24 o superior** (por el módulo `node:sqlite`) y **pnpm**.

```bash
# 1. Instalar dependencias
pnpm install

# 2. Arrancar la aplicación
pnpm start
# Abre http://localhost:3000  ->  crea una cuenta en /register
```

### Scripts disponibles

| Comando | Acción |
|---------|--------|
| `pnpm start` | Inicia el servidor. |
| `pnpm dev` | Inicia con recarga automática al editar. |
| `pnpm test` | Ejecuta la suite de pruebas (22 tests). |
| `pnpm typecheck` | Verifica los tipos de `src` y `tests`. |
| `pnpm build` | Compila TypeScript a `dist/`. |

**Configuración opcional** (variables de entorno): copia `.env.example` a `.env`. En producción, `SESSION_SECRET` es obligatorio y la cookie de sesión pasa a `secure` (HTTPS) automáticamente.

---

## Seguridad

Buenas prácticas aplicadas siguiendo recomendaciones actuales de Express:

- **helmet** — cabeceras HTTP seguras (CSP, X-Frame-Options, `nosniff`, HSTS) y ocultación de `X-Powered-By`.
- **express-rate-limit** — límite de intentos en login y registro (anti fuerza bruta).
- **Protección CSRF** — token sincronizador por sesión, validado en toda petición que cambia estado.
- **Sesiones endurecidas** — cookie `httpOnly`, `sameSite=lax`, nombre no predeterminado y **regeneración del ID al iniciar sesión** (anti *session fixation*).
- **Contraseñas** — cifradas con `bcrypt`.
- **Inyección SQL / XSS** — consultas parametrizadas en el modelo y escape automático de EJS en las vistas.

---

## Pruebas

Suite de integración con `node:test` + `supertest`, con base de datos temporal aislada por proceso:

- **Autenticación y sesiones** — registro, login, logout y rutas protegidas.
- **CRUD de gastos** — crear, leer, editar, eliminar, validaciones y cálculo del balance.
- **Aislamiento entre usuarios** — un usuario no puede ver ni modificar los gastos de otro.
- **Seguridad** — cabeceras de helmet, atributos de la cookie y protección CSRF.
- **Rate limiting** — bloqueo tras superar el límite de intentos.

```bash
pnpm test    # 22 passing
```

---

Examen 1 · Desarrollo Web 2 · Express · TypeScript · SQLite