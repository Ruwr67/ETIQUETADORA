# ETIQUETADORA
Sistema de etiquetas

Genera hojas de etiquetas de perfumes listas para imprimir (PDF) para Fragancias Torre Fuerte.

## Usar
Abre `Etiquetas Torre Fuerte.html` con doble clic en Chrome o Edge. No necesita instalación ni internet.
Al imprimir, elige **Tamaño real** o escala **100 %**.

## Funciones
- Cargar perfumes a mano, pegando una lista o desde el catálogo
- Editar fuente, colores, marco, logo, medidas y papel (A4, carta, oficio)
- Guardar formatos y exportar un respaldo

El catálogo se guarda en el navegador; exporta un respaldo de vez en cuando.

## Desarrollo
Requiere Node.js 20.19 o superior.

```bash
npm install
npm run dev     # servidor de desarrollo
npm run build   # genera dist/index.html
```

Para actualizar la versión lista para usar, copia `dist/index.html` sobre `Etiquetas Torre Fuerte.html`.

Tecnologías: React, TypeScript, Vite, pdf-lib. Las licencias de las fuentes están en `fonts/`.
