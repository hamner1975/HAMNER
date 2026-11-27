# HAMNER — Portafolio y servicios

Sitio web publicado con GitHub Pages.

## URLs importantes

| Recurso | URL |
|---|---|
| Web pública | https://hamner1975.github.io/HAMNER/ |
| Panel de administración | https://hamner1975.github.io/HAMNER/admin.html |
| Datos publicados | https://hamner1975.github.io/HAMNER/data.json |
| Repositorio | https://github.com/hamner1975/HAMNER |

## Panel de administración

1. Abre `admin.html`.
2. Ingresa la frase de acceso.
3. Cambia la frase temporal desde **Ajustes → Seguridad**.
4. Edita el perfil, servicios o proyectos.
5. Usa **Vista previa** para revisar el borrador local.
6. Pulsa **Exportar data.json**.
7. Reemplaza el archivo `data.json` de la raíz del proyecto.
8. Haz commit y push.

Los cambios del panel se guardan en el `localStorage` del navegador. No se publican solos: siempre debes exportar `data.json` y subirlo al repositorio.

## Publicar cambios

```powershell
git add .
git commit -m "Actualizar contenido del portafolio"
git push
```

GitHub Pages tarda normalmente entre 1 y 3 minutos en actualizar el sitio.

## Probar en local

No abras `index.html` con doble clic. Usa **VS Code + Live Server** o:

```powershell
python -m http.server 5500
```

Luego abre:

```text
http://localhost:5500
http://localhost:5500/admin.html
```

## SEO

- Canonical: https://hamner1975.github.io/HAMNER/
- Sitemap: https://hamner1975.github.io/HAMNER/sitemap.xml
- Robots: https://hamner1975.github.io/HAMNER/robots.txt
- Imagen social: https://hamner1975.github.io/HAMNER/assets/img/og-image.jpg

## Pendientes

- [ ] Cambiar la frase de acceso temporal del panel.
- [ ] Probar el formulario de contacto en producción.
- [ ] Probar el botón de WhatsApp en móvil.
- [x] Completar SEO: canonical, `og:image`, `robots.txt`, `sitemap.xml` y JSON-LD.
- [ ] Verificar el sitio en Google Search Console.
- [ ] Reemplazar los proyectos de ejemplo por proyectos reales.

## Tecnologías

- HTML5 semántico.
- Bootstrap 5.3 por CDN.
- Bootstrap Icons.
- Vue 3 por CDN.
- SweetAlert2.
- Formspree para el formulario de contacto.
- GitHub Pages para el hosting estático.
