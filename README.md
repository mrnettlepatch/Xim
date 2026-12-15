# Plan de espalda y gimnasio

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

En GitHub Pages la raíz (`index.html`) redirige a `webapp/`. Allí los registros se guardan solo en el navegador de cada dispositivo. Para pasarlos de uno a otro, usa «Copiar mis datos» e «Importar datos» en Ajustes.

> No es consejo médico. Ante hormigueo, pérdida de fuerza, mareos o dolor que va a más, consulta a un profesional.
