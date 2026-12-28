# Changelog

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y el proyecto usa [SemVer](https://semver.org/lang/es/).

## [1.0.1] - 2026-12-17
### Corregido
- Si Google renombra los contenedores de resultados (`#rso`, `#center_col`, `#rhs`, `#search`), el detector ya no puede esconder la página entera: deja el AIO visible y nunca oculta `#main`, `#cnt`, `#rcnt` ni el buscador.
- El AIO se detecta aunque su encabezado traiga botones extra junto al título (p. ej. "Escuchar").
- Un resultado orgánico cuyo título enlazado sea "AI Overview" ya no se oculta.
- El estado "Off" del popup ahora está traducido en los 6 idiomas, y el interruptor principal tiene nombre accesible para lectores de pantalla.
- El content script solo escribe la clase de ocultar si falta, así no provoca mutaciones extra del DOM.

### Añadido
- Tests de traducciones (mismas claves en todos los idiomas, sin textos vacíos, límites de la Chrome Web Store), de las reglas del modo Web y del content script con una API de `chrome` simulada. De 7 a 21 tests.

## [1.0.0] - 2026-11-13
### Añadido
- Modo **Ocultar**: esconde el bloque de AI Overview detectándolo por su título (10 idiomas, 6 verificados en vivo).
- Modo **Web**: redirección opcional a `udm=14` con `declarativeNetRequest`.
- Opción para ocultar la pestaña "Modo IA".
- Soporte para los 187 dominios oficiales de Google.
- Popup e interfaz en 6 idiomas: inglés, español, alemán, ruso, japonés e hindi.
- Títulos del bloque de IA verificados en google.com para en, es, de, ru, ja y hi.
