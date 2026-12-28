// Trocitos que saltan y caen por encima de la página: las virutas de plata al
// rascar y el confeti del final. Con las animaciones desactivadas no salen.

const ROCE = 2.5; // Cuánto frena el aire el salto
const CAIDA = 320; // Velocidad a la que acaban cayendo, en píxeles por segundo
const SIN_ANIMACIONES = matchMedia('(prefers-reduced-motion: reduce)').matches;

const lienzo = document.createElement('canvas');
const lapiz = lienzo.getContext('2d');
let trozos = [];

lienzo.className = 'particulas';
lienzo.setAttribute('aria-hidden', 'true');

// Cada trozo lleva su sitio en la pantalla (x, y), la velocidad con la que salta
// (vx, vy) en píxeles por segundo, el lado, el color y la vida en milisegundos.
export function soltar(nuevos) {
  if (SIN_ANIMACIONES || !nuevos.length) return;

  // El lienzo solo está en la página mientras hay algo que dibujar.
  if (!trozos.length) {
    ponerLienzo();
    requestAnimationFrame(dibujar);
  }
  for (const trozo of nuevos) {
    trozos.push({
      ...trozo,
      nacimiento: performance.now(),
      giro: Math.random() * Math.PI,
      vueltas: (Math.random() - 0.5) * 16,
    });
  }
}

function ponerLienzo() {
  document.body.append(lienzo);
  const escala = Math.min(window.devicePixelRatio || 1, 2);
  lienzo.width = lienzo.clientWidth * escala;
  lienzo.height = lienzo.clientHeight * escala;
  lapiz.scale(escala, escala);
}

function dibujar(ahora) {
  lapiz.clearRect(0, 0, lienzo.width, lienzo.height);
  trozos = trozos.filter(({ nacimiento, vida }) => ahora - nacimiento < vida);

  for (const { x, y, vx, vy, lado, color, vida, nacimiento, giro, vueltas } of trozos) {
    const tiempo = Math.max(ahora - nacimiento, 0) / 1000;
    const salto = (1 - Math.exp(-ROCE * tiempo)) / ROCE;

    lapiz.save();
    lapiz.globalAlpha = Math.min(1, 3 * (1 - (tiempo * 1000) / vida)); // Se apagan al final
    lapiz.translate(x + vx * salto, y + (vy - CAIDA) * salto + CAIDA * tiempo);
    lapiz.rotate(giro + vueltas * tiempo);
    lapiz.scale(1, Math.cos(vueltas * tiempo * 1.5)); // Dan vueltas en el aire, como un papel
    lapiz.fillStyle = color;
    lapiz.fillRect(-lado / 2, -lado / 3, lado, lado / 1.5);
    lapiz.restore();
  }

  if (trozos.length) requestAnimationFrame(dibujar);
  else lienzo.remove();
}
