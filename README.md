# TiraDeEsta

Web para regalar códigos de juegos y suscripciones con algo más de gracia que mandarlos por un chat. Quien recibe el regalo tira de una cinta, abre una caja y rasca una tarjeta para descubrir el código.

**Pruébala en https://tira-de-esta.netlify.app**

## Cómo se usa

1. Elige un estilo: Regalo, Navidad, Cumpleaños o Amigo invisible.
2. Elige la plataforma (Steam, Xbox, PlayStation, Nintendo u otra) y pon el nombre y la imagen del regalo.
3. Escribe el código. Si el regalo llega directo a su cuenta, escribe un mensaje.
4. Añade para quién es, de parte de quién y una dedicatoria.
5. Comparte el enlace o el código QR.

## Qué pasa con tus códigos

- El regalo va entero dentro del enlace, detrás del símbolo `#`. El navegador no envía esa parte a ningún servidor.
- No hay base de datos, registro, cookies ni estadísticas.
- El enlace va codificado, pero no cifrado: quien lo tenga puede ver el regalo. Compártelo solo con su destinatario.
- Si pones una imagen, se carga desde la web donde esté alojada.

## Cómo está hecha

HTML, CSS y JavaScript, sin frameworks ni compilación. La única librería es [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT), incluida en el proyecto, que dibuja los QR. Las imágenes del buscador salen de [Wikipedia](https://en.wikipedia.org). ¡Gracias!

```
tira-de-esta/
├── index.html
├── _headers          cabeceras de seguridad para Netlify
├── css/
├── img/
│   ├── fondos/       dibujos de cada plataforma
│   ├── logos/
│   └── temas/        fondos y adornos de cada estilo
└── js/
    ├── principal.js  decide si mostrar el formulario o el regalo
    ├── enlace.js     convierte el regalo en enlace y al revés
    ├── formulario.js
    ├── tarjeta.js
    ├── caja.js       la caja de regalo
    ├── caja/         la mano que ayuda y la tarjeta al salir
    ├── mecanismos/   formas de abrir la caja
    ├── revelado.js   capa de rascar
    └── externo/      librería del QR
```

Para probarla en tu ordenador hace falta un servidor local, como la extensión Live Server de VS Code. Con doble clic en `index.html` no funciona.

## Aviso legal

TiraDeEsta no tiene ninguna relación con las marcas mencionadas. Steam, Xbox, PlayStation, Nintendo y sus logotipos son de sus respectivos dueños.
