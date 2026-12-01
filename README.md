# Backoffice Lugunica

Panel de proyectos en React. Permite iniciar sesion, registrar cuentas y administrar los proyectos de la cuenta activa. La lista se filtra al escribir por nombre, descripcion o tecnologia.

## API

El frontend consume `https://portfolio-api-three-black.vercel.app/api/v1`. Guarda el token de inicio de sesion en el navegador y lo envia en el header `auth-token` a las rutas protegidas. No se usa ni se crea una base de datos local.

## Desarrollo

Requiere Node.js 20.19+ o 22.12+. Instala dependencias e inicia Vite:

```powershell
npm ci
npm run dev
```

Abre la URL que muestra Vite. Para compilar los archivos estaticos:

```powershell
npm run build
```

Pruebas del filtro de proyectos:

```powershell
npm test
```

GitHub Pages se puede publicar manualmente ejecutando el workflow `Deploy Backoffice to GitHub Pages`; no se publica automaticamente desde este cambio.
