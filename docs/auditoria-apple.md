# Auditoría Apple (HIG + iOS/Safari + App Store)

Fecha: 25/11/2026 · Revisión sobre iPhone 13 (390×844) emulado, en todas las pantallas (login, Hoy, Gráfica, Registrar, Aprender, Ajustes, Panel admin, Ficha de usuario), en claro y oscuro.

## Resultado

| Área | Criterio | Antes | Ahora |
| --- | --- | --- | --- |
| Objetivos táctiles | ≥ 44×44 pt (HIG) | ❌ ES/EN 32 pt, ver contraseña 40 pt, días de la gráfica 36 pt, filtros/botones pequeños 36 pt, enlaces de texto 16–20 pt | ✅ 0 elementos por debajo de 44 pt |
| Zoom automático de iOS | Campos ≥ 16 px | ❌ Todos los campos 14–15 px | ✅ 16 px en táctil |
| Tamaño mínimo de texto | ≥ 11 pt | ❌ Números de día a 10 px | ✅ Mínimo 11 px |
| Contraste (WCAG AA) | Texto ≥ 4,5:1 · gráficos ≥ 3:1 | ❌ Error sobre rosa 2,84:1 · texto secundario 4,29:1 · sello verde 2,64:1 | ✅ Texto ≥ 4,8:1 en claro y oscuro · sello verde 3,6:1 · sello amarillo con borde |
| Reducir movimiento | Respetar el ajuste del sistema | ⚠️ Solo CSS; animaciones JS ignoraban el ajuste | ✅ `MotionConfig reducedMotion="user"` + animaciones infinitas desactivadas |
| VoiceOver / teclado | Etiquetas, foco en modales | ⚠️ El diálogo no retenía el foco | ✅ Foco atrapado en diálogos, Escape para cerrar, `aria-*` en sellos, anillo y navegación |
| Áreas seguras | Notch / indicador de inicio | ✅ `viewport-fit=cover` + `env(safe-area-inset-*)` | ✅ |
| Modo oscuro | Soporte completo | ✅ | ✅ + `theme-color` por esquema y `color-scheme` |
| PWA en iOS | Meta etiquetas Apple | ⚠️ Solo `apple-touch-icon` | ✅ `apple-mobile-web-app-capable`, `-title`, `-status-bar-style`, `format-detection` |
| iPad | Todas las orientaciones | ❌ Manifiesto bloqueado en vertical | ✅ `orientation: any` |
| Desbordamiento horizontal | Ninguno | ✅ | ✅ |
| Eliminar cuenta desde la app | App Store 5.1.1(v) / RGPD | ❌ No existía | ✅ Ajustes → «Eliminar mi cuenta» (con contraseña) |
| Portabilidad de datos | RGPD art. 20 | ❌ | ✅ Ajustes → «Descargar mis datos» (JSON) |
| Aviso sanitario | App Store 1.4.1 | ✅ Aviso visible: no sustituye consejo médico | ✅ |
| Inicio de sesión de terceros | Sign in with Apple (4.8) | No aplica: no hay login de terceros | — |

## Pendiente (requiere decisión o contenido)

1. **Política de privacidad**: obligatoria para App Store y RGPD (datos de salud = categoría especial). Necesita texto legal propio; añadir enlace en login y Ajustes.
2. **Dynamic Type**: la app escala con el zoom de texto de Safari (unidades `rem`), pero no lee el tamaño de texto del sistema (`-apple-system-body`). Activarlo exige revisar maquetas a 17 px base.
3. **Pantallas de arranque** (`apple-touch-startup-image`) para la PWA instalada: opcional, una imagen por tamaño de dispositivo.
4. **Publicar en App Store**: hoy es una PWA instalable desde Safari. Para la tienda haría falta un envoltorio nativo (p. ej. Capacitor), cuenta de Apple Developer (99 $/año), las etiquetas de privacidad («nutrition labels») declarando datos de salud, y aportar valor nativo (p. ej. notificaciones de recordatorio) para cumplir la guía 4.2.

## Cómo repetir la auditoría

Con la app en marcha, el script de Playwright mide en cada pantalla: objetivos táctiles < 44 pt, campos < 16 px, texto < 11 px y desbordamiento horizontal. Los contrastes se calcularon con la fórmula de luminancia relativa de WCAG 2.x sobre los tokens de `src/index.css`.

## Liquid Glass (actualización)

Aspecto basado en el lenguaje Liquid Glass de Apple (iOS 26 y posteriores):

- **Materiales** (`src/index.css`): `glass` / `glass-strong` (barras, hojas, avisos: desenfoque + saturación), `glass-card` (contenedores de contenido, translúcido sin desenfoque para un scroll fluido), `glass-clear` (controles secundarios), `glass-tint` (acciones principales con el color #1E536E) y `glass-lens` (selección que se desliza). Todos tienen borde de luz y un reflejo especular que sigue al dedo o al ratón.
- **Navegación**: barra de pestañas flotante en cápsula con lente animada que se compacta al hacer scroll; botón de acción separado; barra lateral flotante en escritorio; cabecera transparente con difuminado del contenido que pasa por debajo; en vistas de edición se oculta la barra de pestañas y aparece «Volver».
- **Controles**: cápsulas y esquinas concéntricas, ligera expansión al pulsar, interruptor estilo iOS con «gota» que se estira.
- **Accesibilidad**: con «Reducir transparencia» los materiales pasan a ser opacos; con «Aumentar contraste» se refuerzan los bordes; con «Reducir movimiento» se desactivan el reflejo dinámico y las animaciones.
- Revalidado: objetivos táctiles ≥ 44 pt, campos de 16 px, texto ≥ 11 px y sin desbordamiento en todas las pantallas.
