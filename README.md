# Ripley Smart QR · Proyecto académico

Página web estática (HTML + CSS + JS, sin instalar nada) a la que lleva el código QR del cartel en tienda.

## Archivos
- `index.html`, `styles.css`, `app.js`: la página.
- `config.js`: aquí se pone la configuración del correo (ver más abajo).
- `images/`: aquí van las fotos reales de los productos (ver más abajo).
- `qr.html`: generador del código QR.

## Probar en tu computadora
Abre la carpeta en Visual Studio Code y abre `index.html` con la extensión **Live Server** (o doble clic en el archivo).

## Fotos reales de los productos
Guarda 4 fotos en la carpeta `images/` con **exactamente** estos nombres:

| Archivo | Producto |
|---|---|
| `polo-basico.jpg` | Polo básico M |
| `jeans-slim.jpg` | Jeans slim 32 |
| `cafetera.jpg` | Cafetera programable |
| `zapatillas.jpg` | Zapatillas urbanas 42 |

- Mejor si son cuadradas (por ejemplo 800 x 800 px) y pesan menos de 300 KB.
- Puedes tomarlas tú o bajarlas de bancos de fotos gratuitos (Unsplash o Pexels). Busca: "white t-shirt", "blue jeans", "coffee maker", "sneakers". No uses fotos de páginas de tiendas: tienen derechos de autor.
- Mientras una foto no exista, la página muestra una ilustración del producto en su lugar.

## Correo real (EmailJS, gratis)
Cuando alguien crea su cuenta, la página puede enviarle un correo con la información. Para eso se usa EmailJS (plan gratis: unos 200 correos al mes).

1. Crea una cuenta en https://www.emailjs.com
2. **Email Services → Add New Service**: conecta tu Gmail. Anota el **Service ID**.
3. **Email Templates → Create New Template**. En la plantilla:
   - **To Email:** `{{to_email}}`
   - **Subject:** `Información de beneficios · Proyecto académico Ripley Smart QR`
   - **Contenido:**
     ```
     Hola {{to_name}},

     Gracias por tu interés. Estos son los beneficios de ejemplo que viste en {{proyecto}}:

     {{{beneficios_html}}}

     Puedes volver a la página aquí: {{enlace}}

     Este mensaje es parte de un proyecto académico de estudiantes de la UTP. No es una comunicación oficial de la empresa y los beneficios son ilustrativos.
     ```
   Anota el **Template ID**. (Si en el correo ves etiquetas como `<ul>`, cambia `{{{beneficios_html}}}` por `{{beneficios_texto}}`.)
4. **Account → General**: copia tu **Public Key**.
5. Abre `config.js` y llena `serviceId`, `templateId` y `publicKey`. Guarda y vuelve a subir `config.js` a GitHub.
6. Prueba la página publicada con tu correo. Si el correo no llega, revisa spam.

Notas: la Public Key está hecha para ir en el navegador, es normal que sea visible. Si tu plan de EmailJS lo permite, restringe los dominios permitidos a `guzson.github.io` en su panel de seguridad. La página limita un envío por minuto por navegador y tiene un campo trampa contra bots.

## Publicar en GitHub Pages
1. Sube todos los archivos al repositorio (incluida la carpeta `images/`) con **Add file → Upload files**.
2. **Settings → Pages → Deploy from a branch**, rama `main`, carpeta `/ (root)`.
3. Tu página: `https://TU-USUARIO.github.io/NOMBRE-DEL-REPO/`.
4. Los cambios tardan 1 o 2 minutos en verse. Si no ves lo nuevo, recarga con `Ctrl + F5`.

## Crear el código QR
Con el enlace publicado, abre `qr.html` (necesita internet), pega el enlace, pulsa **Generar QR** y descarga la imagen.

## Notas
- Los datos de pedidos y stock son de ejemplo. Pedidos de prueba: `RP-204518`, `RP-300112`, `RP-100777`.
- La "cuenta" es de demostración: nombre y correo se guardan solo en el navegador de quien la crea (no hay base de datos). La encuesta tampoco se envía a ningún servidor.
- Es un prototipo de estudiantes, no un sitio oficial de la empresa.


## Cambios de la versión 5
- Arriba a la izquierda va un logo propio: guarda tu imagen como `images/logo.png`. Si no existe, se muestra el texto "Proyecto UTP". Se quitó el cuadro azul y el nombre anterior.
- Stock: 8 prendas (polo, camisa, jeans, zapatillas, zapatos, casaca, vestido, polera) con filtros por categoría. Las fotos se cargan por link desde Unsplash (se acreditan en el pie). Si un link falla, se muestra un dibujo.
- Para cambiar una foto, edita el campo `foto` de la prenda en `app.js`.
- Registro: nombre, apellidos, correo o DNI, contraseña y celular, con validación en vivo. La contraseña, el DNI y el celular NO se guardan ni se envían. Solo nombre, apellidos y correo se guardan en el navegador. Usa datos de prueba.
