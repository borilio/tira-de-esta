// El último paso de cualquier mecanismo: sacar la tarjeta de la caja, que ya está abierta.
// Lo hace la caja sola. La tarjeta asoma un momento, sale y crece.

export const ESPERA = 2800; // Milisegundos con la caja abierta antes de que salga la tarjeta. Mientras, asoma
const ASOMO = 0.3; // Trozo de tarjeta que se ve al asomar, respecto al alto de la caja
const DURACION_SALIDA = 2800; // De la tarjeta, desde la caja hasta su sitio

const elemento = (id) => document.getElementById(id);

// Lo que recibe y devuelve un paso está explicado en caja.js.
export function sacarLaTarjeta({ completar }) {
  return {
    hazloSolo() {
      animarSalida().onfinish = completar;
    },
  };
}

// La tarjeta sube por detrás de la caja, flota en el centro con la luz detrás y
// crece hasta su sitio. En el móvil, a su tamaño taparía la luz.
function animarSalida() {
  const caja = elemento('caja-cuerpo').getBoundingClientRect();
  const tarjeta = elemento('tarjeta');
  const sitio = tarjeta.getBoundingClientRect();
  const centro = caja.left + caja.width / 2;
  const medio = caja.top + caja.height / 2;

  // Dentro no puede asomar, y al subir no puede ser más ancha que la caja
  const dentro = (0.8 * caja.height) / sitio.height;
  const flotando = Math.min((0.62 * innerHeight) / sitio.height, (0.62 * innerWidth) / sitio.width);
  const saliendo = Math.min((0.85 * caja.width) / sitio.width, (medio - 16) / sitio.height, flotando);

  // Asomada, lo más grande que puede ser sin salirse de la caja por abajo ni por los lados
  const asomo = ASOMO * caja.height;
  const asomada = Math.min((0.95 * caja.height + asomo) / sitio.height, (0.85 * caja.width) / sitio.width);

  const en = (x, y, escala) =>
    `translate(${x - sitio.left - sitio.width / 2}px, ${y - sitio.top - sitio.height / 2}px) scale(${escala})`;
  const escondida = en(centro, medio, dentro);
  const asomando = en(centro, caja.top - asomo + (asomada * sitio.height) / 2, asomada);

  const salida = tarjeta.animate([
    { transform: escondida, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' },
    { transform: en(centro, medio - (saliendo * sitio.height) / 2, saliendo), offset: 0.28, easing: 'ease-in-out' },
    { transform: en(innerWidth / 2, innerHeight / 2, flotando), offset: 0.5, easing: 'ease-in-out' },
    { transform: en(innerWidth / 2, innerHeight / 2 - 8, flotando * 1.05), offset: 0.74, easing: 'ease-in-out' },
    { transform: 'none' },
  ], { duration: DURACION_SALIDA, delay: ESPERA, fill: 'backwards' });

  // Antes, cuando ya ha pasado la tapa, asoma, mira a un lado, al otro, otra vez al primero
  // y se vuelve a esconder. Va después de la otra animación para mandar sobre ella mientras
  // dura. Los momentos van a la vez que "calmar", en estilos.css.
  tarjeta.animate([
    { transform: `${escondida} rotate(0deg)` },
    { transform: `${escondida} rotate(0deg)`, offset: 0.27, easing: 'ease-out' },
    { transform: `${asomando} rotate(-5deg)`, offset: 0.35 },
    { transform: `${asomando} rotate(-5deg)`, offset: 0.44, easing: 'ease-in-out' },
    { transform: `${asomando} rotate(5deg)`, offset: 0.55 },
    { transform: `${asomando} rotate(5deg)`, offset: 0.65, easing: 'ease-in-out' },
    { transform: `${asomando} rotate(-4deg)`, offset: 0.76 },
    { transform: `${asomando} rotate(-4deg)`, offset: 0.84, easing: 'ease-in' },
    { transform: `${escondida} rotate(0deg)`, offset: 0.92 },
    { transform: `${escondida} rotate(0deg)` },
  ], { duration: ESPERA });

  return salida;
}
