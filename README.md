# MatGrid Studio

Generador web de wallpapers estilo **tapete de corte y plano técnico** con **cuadrícula física real 1:1 en centímetros o pulgadas**, calibrada para cualquier resolución y densidad de pantalla (PPI).

**[Abrir MatGrid Studio en vivo → https://matgrid-studio.vercel.app](https://matgrid-studio.vercel.app)**

![Vista previa de MatGrid Studio](docs/preview.png)

---

## ¿Por qué MatGrid Studio?

Cuando usas equipos con distintas resoluciones y tamaños de panel (laptops 14"/15.6", monitores 24" 1080p, 27" QHD/4K/5K, ultrawides 34"/49"), una misma cuadrícula en píxeles cambia de tamaño físico en cada pantalla. **MatGrid Studio** calcula la densidad real (`PPI` y `px/cm`) de cada monitor y renderiza un PNG a **resolución nativa exacta** para que **1 cm en el wallpaper equivalga a 1.00 cm reales sobre tu pantalla**.

---

## Características principales

- **Escala física real 1:1 (`cm` / `in`):**
  - Presets para monitores y laptops comunes (13.6", 14", 15.6", 24", 27" QHD/4K/5K, 32" 4K, 34" Ultrawide, 49" Super Ultrawide, MacBooks).
  - Cálculo por **diagonal en pulgadas**, **ancho físico medido en cm** o **PPI directo**, además de detección automática de resolución.
- **Calibrador físico 1:1 (`Calibrar 1:1`):** Modal interactivo con una tarjeta estándar ISO (`85.6 × 53.98 mm`) para colocar una tarjeta real o regla sobre el monitor y obtener el PPI nativo exacto (compensando automáticamente `devicePixelRatio`).
- **Estilos de cuadrícula extensibles (`grid-styles.js`):**
  - **Tapete de Corte:** Líneas cada 1 cm, principales cada 5 cm, sub-divisiones opcionales de 5 mm, guías angulares de 15° a 75° y numeración perimetral.
  - **Blueprint Arcos:** Malla milimetrada fina, arcos concéntricos de transportador cada 10 unidades, rayos punteados con etiquetas `15° / 30° / 45° / 60°` y ticks externos de regla.
- **Espacio para barra de tareas:** Interruptor dedicado con ajuste de altura (`24 px – 96 px`) para reservar el área inferior de Windows o macOS y centrar el grid en la zona visible sin deformar la escala 1:1.
- **Acabado, luz y sombras independientes:**
  - 6 paletas predefinidas (*Tapete Verde*, *Blueprint Azul*, *Grafito Oscuro*, *Oliva Técnico*, *Pizarra CAD*, *Papel Milimetrado*) + colores personalizados y textura sutil mate.
  - **Sombras de ventana** con penumbra óptica progresiva (más definida en la esquina superior izquierda y suavemente desenfocada al alejarse) y **Resplandor de luz** direccional con controles independientes de intensidad e inversión de dirección.
- **Bloques tipográficos encajados al grid:** Bloque central con título personalizable y triángulo de acento en esquina + bloque secundario de nota o cita alineado a la cuadrícula.
- **Lienzo infinito estilo Figma:** Zoom suave centrado en el cursor con rueda del ratón, pellizco en trackpad o pantalla táctil, arrastre libre (pan) y recentrado con doble clic o desde la pill de zoom.
- **Interfaz Nexo Core (Claro / Oscuro):** Construida con los tokens y componentes del sistema de diseño [Nexo Core](https://nexo-core-navy.vercel.app/#introduccion), sin dependencias ni paso de build.
- **Exportación PNG nativa:** Descarga directa en resolución 1:1 exacta (ej. `matgrid-2560x1440-109ppi-56x30cm.png`) sin compresión con pérdida.

---

## Cómo funciona el cálculo 1:1

A partir de la resolución nativa `(W × H)` y la diagonal física `D` en pulgadas:

```text
PPI    = √(W² + H²) / D
px/cm  = PPI / 2.54
```

Cada celda de `1 cm` se dibuja exactamente a `px/cm` píxeles y la cuadrícula entera se centra simétricamente dentro del área útil (descontando márgenes y, si está activo, el espacio inferior de la barra de tareas).

> **Consejo:** Al aplicar el PNG como fondo de pantalla en Windows o macOS, selecciona el ajuste **Rellenar** o **Centrar** usando la resolución nativa del monitor para evitar reescalado del sistema.

---

## Estructura del proyecto

```text
matgrid-studio/
├── index.html         # Estructura principal, inspector derecho y modal de calibración
├── styles.css         # Tokens y componentes Nexo Core (modo oscuro/claro) + lienzo infinito
├── app.js             # Estado, dropdowns custom, cámara Figma (zoom/pan) y calibrador 1:1
├── renderer.js        # Motor Canvas 2D, métricas físicas, penumbra óptica y exportación PNG
├── grid-styles.js     # Registro modular de estilos de cuadrícula
├── shadow-asset.js    # Textura de sombra de ventana embebida (funciona offline sin CORS)
└── docs/
    └── preview.png    # Captura de vista previa para documentación
```

---

## Cómo añadir nuevos estilos de cuadrícula

El proyecto cuenta con una arquitectura modular en `grid-styles.js`. Para sumar un nuevo estilo (por ejemplo: isométrico, puntos/dot-matrix o radar polar), solo agrega un objeto al arreglo `GRID_STYLES`:

```js
{
  id: 'mi-nuevo-grid',
  name: 'Mi Nuevo Grid',
  description: 'Descripción breve del estilo.',
  previewSvg: '<svg viewBox="0 0 40 28">...</svg>',
  drawGrid(ctx, m, cfg, helpers) {
    // Dibuja líneas, puntos, arcos o guías usando m.pxPerUnit, m.cols, m.rows, etc.
  },
  drawRulers(ctx, m, cfg, helpers) {
    // Dibuja numeración y marcas externas en los bordes
  },
}
```

El selector visual de la pestaña **Grid** y el motor de renderizado lo detectan automáticamente.

---

## Uso local y despliegue

No requiere Node, bundler ni instalación de dependencias:

1. Clona el repositorio y abre `index.html` directamente en cualquier navegador moderno, o sirve la carpeta con un servidor estático local:
   ```bash
   npx serve .
   ```
2. Para desplegar en **Vercel**, importa este repositorio con **Framework Preset: Other** (sin comando de build).

---

## Enlaces

- **App en producción:** https://matgrid-studio.vercel.app
- **Sistema de diseño:** https://nexo-core-navy.vercel.app/#introduccion
