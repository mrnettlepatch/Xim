# Xim

Plan anual de 52 semanas para cuidar la espalda (cervicales, hombros, zona dorsal y lumbar) con tres días de gimnasio y una rutina de 10 minutos cada noche, más una webapp para seguirlo día a día.

## Contenido

- [`plan-anual-espalda-gimnasio.md`](plan-anual-espalda-gimnasio.md): el plan completo. Calendario de 52 semanas, 4 bloques de ejercicios de gimnasio, rutinas de noche por niveles, hábito diario del fisio y notas de técnica de cada ejercicio.
- [`fisioterapia-espalda-resumen.md`](fisioterapia-espalda-resumen.md): resumen de los ejercicios de fisioterapia guardados que sirven de base a las rutinas de noche.
- [`webapp/`](webapp): app de seguimiento diario. Permite marcar los ejercicios hechos y apuntar kilos y repeticiones, y muestra el progreso.

## Webapp

`webapp/index.html` es una sola página con los datos del plan incrustados. Se genera a partir del Markdown:

```bash
cd webapp && python3 build.py
```

- `build_data.py` lee el plan en Markdown y produce `data.json`.
- `figures.js` dibuja en SVG las ilustraciones por fases de cada ejercicio que se ven en «Cómo se hace».
- `build.py` incrusta los datos y las ilustraciones en `app.src.html` y escribe `index.html`.

La página guarda los registros con la base de datos de los artefactos de Claude. Si no está disponible, los guarda en el `localStorage` del navegador.

En GitHub Pages la raíz (`index.html`) redirige a `webapp/`. Allí los registros se guardan en el navegador de cada dispositivo y, si conectas una hoja de Google, también en esa hoja, que los sincroniza entre el móvil y el ordenador. Sin hoja, puedes pasarlos de un dispositivo a otro con «Copiar mis datos» e «Importar datos» en Ajustes.

## Guardar en una hoja de Google

La app puede guardar cada día en una hoja de cálculo tuya mediante un pequeño script ([`webapp/google-sheets.gs`](webapp/google-sheets.gs)). La hoja tendrá tres pestañas: **Días** (un resumen legible por día: semáforo, ejercicios, notas), **Series** (una fila por serie con kg y reps, útil para hacer gráficas) y **Ajustes**.

1. Crea una hoja de cálculo nueva en [sheets.new](https://sheets.new) y ponle un nombre, por ejemplo «Xim».
2. En la hoja, abre **Extensiones → Apps Script**. Borra lo que haya y pega todo el contenido de [`google-sheets.gs`](webapp/google-sheets.gs).
3. En la línea `const CLAVE = '…'` cambia el texto por una contraseña larga inventada (no uses una que ya uses en otro sitio). Guarda con el icono del disquete.
4. Pulsa **Implementar → Nueva implementación**. En el engranaje elige **Aplicación web**. Pon **Ejecutar como: yo** y **Quién tiene acceso: cualquier usuario**. Pulsa **Implementar** y autoriza el acceso a tu cuenta (Google avisará de que la app no está verificada: es tu propio script; entra en «Configuración avanzada» → «Ir a …»).
5. Copia la **URL de la aplicación web** (termina en `/exec`).
6. En la app, ve a **Ajustes → Hoja de Google**, pega la URL y la clave y pulsa **Conectar**. Lo que ya tenías en ese navegador se sube a la hoja.
7. En cada dispositivo donde uses la app, repite el paso 6 con la misma URL y clave.

Notas:

- La URL y la clave se guardan solo en el navegador de cada dispositivo, no en este repositorio.
- Sin conexión, la app sigue guardando en el navegador y envía los cambios en cuanto vuelve a haber red. Al abrirla, trae lo que hayas apuntado en otro dispositivo; si un mismo día se cambió en los dos, gana el cambio más reciente.
- Puedes mirar la hoja y añadir gráficas o pestañas propias, pero no edites la columna «Datos de la app (no tocar)» de la pestaña Días: es la que lee la app.
- Si cambias el script, publica una versión nueva en **Implementar → Gestionar implementaciones → Editar → Versión: nueva** para que la URL siga siendo la misma.

> No es consejo médico. Ante hormigueo, pérdida de fuerza, mareos o dolor que va a más, consulta a un profesional.
