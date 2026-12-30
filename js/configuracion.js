// Datos que cambian a menudo.
// La versión del formato de los enlaces no va aquí: está en enlace.js.

export const VERSION_WEB = '0.6.3';
export const NOMBRE_VERSION = 'Estuche de Colonia';
export const FECHA_ACTUALIZACION = '2026-12-30'; // Año-mes-día

// Lo que acompaña al enlace al compartirlo. El título suele ser el asunto del correo.
export const COMPARTIR = {
  title: 'Tienes un regalo',
  text: 'Tengo un regalo para ti 🎁 Ábrelo aquí:',
};

// Botones de ayuda, con el id del campo que los lleva. Para poner otro, basta con
// añadirlo aquí. Los consejos salen debajo del texto, en una lista, y son opcionales.
export const AYUDAS = {
  'campo-imagen': {
    texto: 'En el ordenador, pulsa con el botón derecho sobre la imagen y elige "Copiar dirección de la imagen". En el móvil, mantén el dedo sobre ella, ábrela en una pestaña nueva y copia la dirección de arriba.',
    consejos: [
      'Con la lupa puedes buscar una imagen por su nombre, sin tener que copiar nada.',
      'Si lo dejas en blanco, sale el dibujo del estilo que hayas elegido.',
      'La dirección tiene que empezar por https://',
      'Mejor una dirección corta: si es muy larga, puede que no salga el QR.',
      'Si algún día borran la imagen de su web, en la tarjeta saldrá el dibujo del estilo.',
    ],
  },
  'campo-codigo': {
    texto: 'No se guarda en ningún sitio ni pasa por ningún servidor. Va dentro del enlace que vas a compartir, y solo lo verá quien tenga ese enlace.',
  },
  'campo-canje': {
    texto: 'Es la página que abre el botón "Canjear" de la tarjeta. Si la plataforma que has elegido tiene una, ya sale escrita. Puedes cambiarla, o borrarla si no quieres que salga el botón.',
  },
  'enlace-generado': {
    texto: 'El regalo entero va dentro de este enlace: el código, el mensaje y el diseño. Por eso es tan largo, y por eso no hace falta guardarlo en ningún servidor.',
    consejos: [
      'Cópialo entero: si falta un trozo, no se abrirá.',
      'Guárdalo hasta que lo haya canjeado. Si lo pierdes, tendrás que crear el regalo otra vez.',
      'No caduca y se puede abrir las veces que haga falta.',
      'Quien tenga el enlace puede ver el código, así que envíalo solo a esa persona.',
      'Si cambias algo, se crea un enlace nuevo. El anterior sigue funcionando con lo que tenía, y no se puede anular.',
    ],
  },
};

// A partir de cuántos caracteres se avisa de que el enlace es largo.
export const ENLACE_LARGO = 1000;

// Lo mismo, solo para la dirección de la imagen. En el enlace ocupa un tercio más.
export const IMAGEN_LARGA = 300;

// Letras que admite cada campo, al escribirlo y al abrir el enlace. Se pueden subir. Si se
// bajan, los regalos ya enviados que pasen del nuevo tope dejarán de abrirse.
export const TOPES = {
  para: 40,
  de: 40,
  plataforma: 40, // La que se escribe a mano
  nombre: 100,
  codigo: 100,
  entrega: 200,
  mensaje: 400,
  direccion: 1500, // La de la imagen y la de canje
};

// Saltos de línea que salen en el mensaje. Los que sobran se cambian por espacios.
export const SALTOS_MENSAJE = 5;

// Página de canje de cada plataforma, con el identificador de plataformas.js.
// No viaja en los enlaces: si se cambia aquí, vale también para los regalos ya enviados.
export const ENLACES_CANJE = {
  steam: 'https://store.steampowered.com/account/registerkey',
  xbox: 'https://redeem.microsoft.com',
  playstation: 'https://www.playstation.com/es-es/redeem/',
  nintendo: 'https://ec.nintendo.com/redeem/#/',
};
