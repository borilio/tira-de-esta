// Paso para abrir la caja: de su lazo cuelga una cinta con una anilla, que se mueve como
// una cuerda. Hay que tirar de ella hacia arriba hasta que se abra. Si se tira hacia
// abajo, la cinta se rompe y sale otra. El dibujo está en index.html.
import { crearMano } from './mano.js';

// Medidas en las unidades del dibujo
const NUDO = { x: 160, y: 86 }; // De donde cuelga la cinta
const RADIO_ANILLA = 16;
const GROSOR = 8; // De la cinta
const GROSOR_MINIMO = 3; // Justo antes de romperse

// Iguales en todas las pantallas. Por encima del lazo tienen que caber los dos: si se
// alargan, hay que mirar en estilos.css el sitio que queda en las pantallas bajas.
const REPOSO = 90; // Lo que mide la cinta sin estirar
const TIRON = 85; // Cuánto hay que tirar para que se abra la caja o se rompa la cinta
const TOPE = 1.5; // Lo más que se puede tirar, contado en tirones. Así, de lado no pasa nada
const CEDE = 0.45; // Cuánto sigue al dedo al estirarla: con 1, del todo

// Al romperse la cinta, en milisegundos
const GOLPE_ROTURA = 80; // Lo que vibra el móvil
const PAUSA_ROTURA = 1500; // Lo que tarda en salir otra, como poco. Mientras, pone que se vuelva a intentar

// La cuerda
const TRAMO = 18; // Distancia mínima entre puntos. Algo más que el radio de la anilla
const PASO = 1000 / 120; // Milisegundos
const GRAVEDAD = 0.125;
const ROCE = 0.9925; // Velocidad que conserva en cada paso
const PESO_ANILLA = 4; // Respecto a cada punto de la cinta
const REPASOS = 20; // Con pocos, la cinta parece de goma

// Lo que hace "No puedo, hazlo por mí": cuándo (milisegundos), hacia dónde (grados
// desde arriba, negativos a la izquierda) y cuánto estira (con 1 se abre). Sube la
// anilla, la lleva de un lado a otro, afloja y da el tirón.
const GUION = [
  { momento: 0, grados: -180, estira: 0 },
  { momento: 1000, grados: -30, estira: 0.5 },
  { momento: 1650, grados: 30, estira: 0.65 },
  { momento: 2300, grados: -28, estira: 0.75 },
  { momento: 2850, grados: 12, estira: 0.35 },
  { momento: 3150, grados: 8, estira: 1.4 },
];

// Lo que hace la mano que enseña el gesto: cuánto sube la anilla (con 1, hasta que la
// cinta queda tirante por encima del lazo), cuánto estira y los grados que se inclina al
// hacer fuerza. La tapa se mueve un poco.
const ENSAYO = [
  { momento: 0, sube: 0, estira: 0, gira: 0 },
  { momento: 300, sube: 0, estira: 0, gira: 0 },
  { momento: 1100, sube: 1, estira: 0, gira: 8 },
  { momento: 1400, sube: 1, estira: 0.5, gira: 15 },
  { momento: 1700, sube: 1, estira: 0.25, gira: 9 },
  { momento: 2000, sube: 1, estira: 0.55, gira: 17 },
  { momento: 2400, sube: 1, estira: 0.55, gira: 17 },
];
const TEMBLOR = 2.5; // Grados que tiembla, según lo que estira
const CAIDA = 1000; // Milisegundos desde que cae la cinta hasta que sale la mano

const SIN_ANIMACIONES = matchMedia('(prefers-reduced-motion: reduce)').matches;

const elemento = (id) => document.getElementById(id);

// Lo que recibe y devuelve un paso está explicado en caja.js.
export function tirarDeLaAnilla({ escena, dibujo, enElDibujo, forzar }, alTerminar) {
  const anilla = elemento('anilla');
  let puntos;
  let nudo; // El primer punto
  let punta; // El último, donde va la anilla
  let largo;
  let recogida;
  let suelta; // Ya no está unida al lazo: se ha abierto la caja o se ha roto
  let rota; // Cuándo se ha roto, o 0
  let fuerza = 0; // Del tirón. Con 1 se abre la caja y con -1 se rompe la cinta
  let dedo = null; // Dónde se está sujetando la anilla
  let desvio; // Del dedo al centro de la anilla, para que no dé un salto al cogerla
  let sola = false; // Con "No puedo, hazlo por mí"
  let ultimaX = 0;
  let ultimoFotograma = performance.now();
  let pendiente = 0;
  let desde; // De donde coge la anilla la mano que enseña el gesto

  const mano = crearMano(escena, {
    sitio: () => punta,
    coger() {
      desde = { x: punta.x, y: punta.y };
      agarrar(desde);
    },
    mover(tiempo) {
      const { sube, estira, gira } = leerGuion(ENSAYO, tiempo);
      dedo = {
        x: desde.x + (NUDO.x - desde.x) * sube,
        y: desde.y + (NUDO.y - REPOSO - desde.y) * sube - estira * TIRON,
      };
      if (tiempo >= ENSAYO.at(-1).momento) return null;
      return gira + Math.sin(tiempo / 20) * TEMBLOR * estira;
    },
    soltar: soltarAnilla,
  });

  ponerCinta();
  requestAnimationFrame(fotograma);

  // Una cinta entera: la primera, y otra cada vez que se rompe.
  function ponerCinta() {
    recogida = !SIN_ANIMACIONES;
    suelta = false;
    rota = 0;
    puntos = crearPuntos(recogida);
    nudo = puntos[0];
    punta = puntos.at(-1);
    largo = REPOSO;
    escena.classList.toggle('recogida', recogida);
    escena.classList.remove('rota');
  }

  // Después de romperse, vuelta a empezar.
  function reponer() {
    ponerCinta();
    if (!SIN_ANIMACIONES) anilla.animate({ opacity: [0, 1] }, 200);
  }

  // La cuerda avanza a pasos fijos, para que vaya igual en cualquier pantalla.
  function fotograma(ahora) {
    if (!escena.isConnected) return;
    pendiente = recogida ? 0 : Math.min(pendiente + ahora - ultimoFotograma, PASO * 8);
    ultimoFotograma = ahora;
    if (!suelta) seguirTapa();
    for (; pendiente >= PASO; pendiente -= PASO) darPaso(ahora);
    if (rota && ahora - rota >= PAUSA_ROTURA) {
      if (dedo) soltarAnilla(); // Aunque no se levante el dedo, para no quedarse esperando
      if (haCaido()) reponer();
    }

    const dx = punta.x - nudo.x;
    const distancia = Math.hypot(dx, punta.y - nudo.y) || 1;
    const lado = Math.min(Math.max((1.6 * dx) / distancia, -1), 1);

    const trazo = trazar(puntos);
    const grosor = GROSOR + (GROSOR - GROSOR_MINIMO) * Math.min(fuerza, 0);
    for (const id of ['cinta', 'sombra-cinta']) {
      elemento(id).setAttribute('d', trazo);
      elemento(id).setAttribute('stroke-width', grosor);
    }
    anilla.setAttribute('transform', `translate(${punta.x} ${punta.y})`);
    forzar(Math.max(fuerza, 0), lado);
    requestAnimationFrame(fotograma);
  }

  // La cinta cuelga del nudo, que se mueve con la tapa. Se mira dónde está dibujado.
  function seguirTapa() {
    const { left, top, width, height } = elemento('nudo').getBoundingClientRect();
    const { x, y } = enElDibujo({ clientX: left + width / 2, clientY: top + height / 2 });
    nudo.x = x;
    nudo.y = y;
  }

  function darPaso(ahora) {
    mover(puntos, SIN_ANIMACIONES ? 0 : Math.sin(ahora / 900) * 0.004);
    if (dedo) sujetar();
    if (!dedo || suelta) largo += (REPOSO - largo) * 0.05;
    ajustar(puntos, largo);

    fuerza = medirFuerza();
    if (!dedo || suelta) return;
    if (fuerza >= 1) terminar();
    if (fuerza <= -1) romper();
  }

  // Solo cuenta lo que se tira hacia arriba o hacia abajo.
  function medirFuerza() {
    if (rota) return 0;
    const distancia = Math.hypot(punta.x - nudo.x, punta.y - nudo.y) || 1;
    const sentido = (nudo.y - punta.y) / distancia; // De 1, hacia arriba, a -1, hacia abajo
    return Math.min(Math.max(((largo - REPOSO) / (TIRON * CEDE)) * sentido, -1), 1);
  }

  // La cinta empieza recogida y cae al tocar la caja. Ese toque además hace falta:
  // Chrome no deja vibrar al móvil hasta que se ha levantado el dedo una vez.
  function desplegar() {
    recogida = false;
    escena.classList.remove('recogida');
    mano.esperar(CAIDA);
  }

  // La anilla va con el dedo hasta que la cinta está tirante. A partir de ahí cuesta.
  function sujetar() {
    const dx = dedo.x - nudo.x;
    const dy = dedo.y - nudo.y;
    const distancia = Math.hypot(dx, dy) || 1;
    const sobra = suelta ? 0 : Math.max(distancia - REPOSO, 0);
    const estirada = Math.min(sobra, TOPE * TIRON) * CEDE;
    const parte = (distancia - sobra + estirada) / distancia;
    punta.x = nudo.x + dx * parte;
    punta.y = nudo.y + dy * parte;
    if (!suelta) largo = REPOSO + estirada;
  }

  function agarrar(sitio) {
    dedo = sitio;
    punta.ligereza = 0;
    escena.classList.add('agarrada');
  }

  function soltarAnilla() {
    dedo = null;
    punta.ligereza = 1 / PESO_ANILLA;
    escena.classList.remove('agarrada');
  }

  // La cinta se suelta de la caja y se queda en el dedo
  function terminar() {
    suelta = true;
    nudo.ligereza = 1;
    alTerminar();
  }

  // Se parte junto al lazo y se queda en el dedo. Al soltarla cae, y sale otra.
  function romper() {
    rota = performance.now();
    suelta = true;
    nudo.ligereza = 1;
    navigator.vibrate?.(GOLPE_ROTURA);
    escena.classList.remove('agarrada'); // Para que se lea ya el aviso, aunque no se suelte
    escena.classList.add('rota');
  }

  // Cuando ya no se ve nada de la cinta rota.
  function haCaido() {
    const { y: fondo } = enElDibujo({ clientX: 0, clientY: innerHeight });
    return puntos.every(({ y }) => y > fondo + 2 * RADIO_ANILLA);
  }

  // Lo mismo que con la mano, pero siguiendo el guion. Se incorpora a él desde donde
  // esté la anilla, que puede estar balanceándose.
  function tirarSola() {
    const inicio = performance.now();
    const { x, y } = punta;
    agarrar({ x, y });

    const guiar = (ahora) => {
      if (suelta) {
        soltarAnilla();
        return;
      }
      const tiempo = Math.max(ahora - inicio, 0);
      const { grados, estira } = leerGuion(GUION, tiempo);
      const angulo = (grados * Math.PI) / 180;
      const distancia = REPOSO + estira * TIRON;
      const parte = Math.min(tiempo / 500, 1);
      dedo = {
        x: x + (NUDO.x + Math.sin(angulo) * distancia - x) * parte,
        y: y + (NUDO.y - Math.cos(angulo) * distancia - y) * parte,
      };
      requestAnimationFrame(guiar);
    };
    requestAnimationFrame(guiar);
  }

  escena.addEventListener('pointerup', () => {
    if (recogida) desplegar();
  });

  anilla.addEventListener('pointerdown', (evento) => {
    if (recogida || suelta || sola || !evento.isPrimary || evento.button !== 0) return;
    evento.preventDefault();
    mano.quitar();
    anilla.setPointerCapture(evento.pointerId);
    const { x, y } = enElDibujo(evento);
    desvio = { x: punta.x - x, y: punta.y - y };
    agarrar({ x: punta.x, y: punta.y });
  });

  anilla.addEventListener('pointermove', (evento) => {
    if (!dedo || !anilla.hasPointerCapture(evento.pointerId)) return;
    const { x, y } = enElDibujo(evento);
    dedo = { x: x + desvio.x, y: y + desvio.y };
  });

  anilla.addEventListener('lostpointercapture', () => {
    if (!dedo) return; // Ya se había soltado
    soltarAnilla();
    if (!suelta && !sola) mano.esperar();
  });

  elemento('reintentar').addEventListener('click', () => {
    if (rota) reponer();
  });

  // Si se pasa por encima sin cogerla, la cinta se aparta un poco
  dibujo.addEventListener('pointermove', (evento) => {
    const { x, y } = enElDibujo(evento);
    const empuje = Math.min(Math.max((x - ultimaX) * 0.15, -1.5), 1.5);
    ultimaX = x;
    if (dedo || recogida) return;
    for (const punto of puntos) {
      if (punto.ligereza && Math.hypot(punto.x - x, punto.y - y) < 30) punto.x += empuje;
    }
  });

  return {
    hazloSolo() {
      sola = true;
      if (rota) ponerCinta();
      desplegar();
      mano.quitar();
      if (SIN_ANIMACIONES) terminar();
      else tirarSola();
    },
  };
}

// Cómo va un guion en un momento, con arranques y paradas suaves.
function leerGuion(guion, tiempo) {
  const siguiente = guion.findIndex(({ momento }) => momento > tiempo);
  if (siguiente === -1) return guion.at(-1);
  const a = guion[siguiente - 1];
  const b = guion[siguiente];
  const parte = (tiempo - a.momento) / (b.momento - a.momento);
  const suave = parte ** 2 * (3 - 2 * parte);
  return Object.fromEntries(Object.keys(a).map((dato) => [dato, a[dato] + (b[dato] - a[dato]) * suave]));
}

// La cinta es una fila de puntos unidos. La ligereza es lo que se deja mover cada
// uno: con 0 está sujeto. Recogida va plegada, con un tramo que baja y otro que sube,
// y algo ladeada, porque en vertical se quedaría en equilibrio.
function crearPuntos(recogida) {
  const tramos = 2 * Math.round(REPOSO / TRAMO / 2) - 1; // Impar, para que recogida acabe debajo del lazo
  const puntos = Array.from({ length: tramos + 1 }, (_, i) => {
    const x = NUDO.x + (recogida ? 4 * (i % 2) : 0);
    const y = NUDO.y + (REPOSO / tramos) * (recogida ? i % 2 : i);
    return { x, y, antesX: x, antesY: y, ligereza: 1 };
  });
  puntos[0].ligereza = 0;
  puntos[tramos].ligereza = 1 / PESO_ANILLA;
  return puntos;
}

// Cada punto sigue con la velocidad que llevaba, cae y lo empuja el viento.
function mover(puntos, viento) {
  for (const punto of puntos) {
    const { x, y } = punto;
    if (punto.ligereza) {
      punto.x += (x - punto.antesX) * ROCE + viento;
      punto.y += (y - punto.antesY) * ROCE + GRAVEDAD;
    }
    punto.antesX = x;
    punto.antesY = y;
  }
}

// Acerca o separa los puntos hasta que cada tramo mide lo que debe.
function ajustar(puntos, largo) {
  const tramo = largo / (puntos.length - 1);
  for (let repaso = 0; repaso < REPASOS; repaso++) {
    for (let i = 1; i < puntos.length; i++) {
      const a = puntos[i - 1];
      const b = puntos[i];
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const distancia = Math.hypot(dx, dy) || 0.001;
      const ajuste = (distancia - tramo) / distancia / (a.ligereza + b.ligereza);
      a.x += dx * ajuste * a.ligereza;
      a.y += dy * ajuste * a.ligereza;
      b.x -= dx * ajuste * b.ligereza;
      b.y -= dy * ajuste * b.ligereza;
    }
  }
}

// Curva que pasa entre los puntos. Acaba en el borde de la anilla, no en su centro.
function trazar(puntos) {
  const [previo, punta] = puntos.slice(-2);
  const resto = 1 - RADIO_ANILLA / (Math.hypot(punta.x - previo.x, punta.y - previo.y) || 1);
  const fin = { x: previo.x + (punta.x - previo.x) * resto, y: previo.y + (punta.y - previo.y) * resto };

  let trazo = `M${puntos[0].x} ${puntos[0].y}`;
  for (let i = 1; i < puntos.length - 1; i++) {
    const { x, y } = puntos[i];
    const siguiente = puntos[i] === previo ? fin : puntos[i + 1];
    trazo += `Q${x} ${y} ${(x + siguiente.x) / 2} ${(y + siguiente.y) / 2}`;
  }
  return `${trazo}L${fin.x} ${fin.y}`;
}
