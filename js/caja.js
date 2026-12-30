// La caja de regalo que sale al abrir un enlace, antes que la tarjeta. De su lazo
// cuelga una cinta con una anilla, que se mueve como una cuerda. Al tirar de ella
// se abre la caja y sale la tarjeta. El dibujo está en index.html.
import { soltar } from './particulas.js';

// Lo natural es tirar hacia arriba, para levantar la tapa. En el móvil la caja está
// más abajo (en estilos.css, con esta misma medida) y la cinta es corta.
const MOVIL = !matchMedia('(min-width: 40rem)').matches;

// Medidas en las unidades del dibujo
const NUDO = { x: 160, y: 86 }; // De donde cuelga la cinta
const LARGO = MOVIL ? 90 : 215; // De la cinta, si hay sitio
const LARGO_MINIMO = 90;
const RADIO_ANILLA = 16;
const TIRON = MOVIL ? 85 : 110; // Cuánto hay que estirar la cinta para que se abra la caja
const CEDE = 0.45; // Cuánto sigue al dedo al estirarla: con 1, del todo

// La cuerda
const TRAMO = 18; // Distancia mínima entre puntos. Algo más que el radio de la anilla
const PASO = 1000 / 120; // Milisegundos
const GRAVEDAD = 0.125;
const ROCE = 0.9925; // Velocidad que conserva en cada paso
const PESO_ANILLA = 4; // Respecto a cada punto de la cinta
const REPASOS = 20; // Con pocos, la cinta parece de goma

// En cada sacudida de la caja, el móvil da un golpe seco. La fuerza no se puede
// elegir, pero uno más largo se nota más.
const GOLPE = 40; // Milisegundos del más fuerte
const GOLPE_FINAL = 200; // Al abrirse la caja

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

const ESPERA = 1500; // Milisegundos con la caja abierta antes de que salga la tarjeta. Mientras, asoma
const ASOMO = 0.3; // Trozo de tarjeta que se ve al asomar, respecto al alto de la caja
const DURACION_SALIDA = 2800; // De la tarjeta, desde la caja hasta su sitio
const SIN_ANIMACIONES = matchMedia('(prefers-reduced-motion: reduce)').matches;

const elemento = (id) => document.getElementById(id);

// alAbrir tiene que mostrar la tarjeta. Aquí se le da la animación de salida.
export function prepararCaja({ para }, alAbrir) {
  const escena = elemento('vista-caja');
  const dibujo = elemento('caja');
  const anilla = elemento('anilla');
  const boton = elemento('tirar');
  const reposo = medirCinta(dibujo); // Lo que mide la cinta sin estirar
  let recogida = !SIN_ANIMACIONES;
  const puntos = crearPuntos(reposo, recogida);
  const nudo = puntos[0];
  const punta = puntos.at(-1); // Donde va la anilla
  let largo = reposo;
  let tension = 0; // De 0 a 1. Con 1 se abre.
  let lado = 0; // Hacia dónde se tira: -1 es la izquierda y 1 la derecha
  let dedo = null; // Dónde se está sujetando la anilla
  let desvio; // Del dedo al centro de la anilla, para que no dé un salto al cogerla
  let abierta = false;
  let ultimaX = 0;
  let ultimoFotograma = performance.now();
  let pendiente = 0;

  elemento('caja-titulo').textContent = para ? `Para ${para}` : 'Tienes un regalo';
  // Con la cinta larga, "Tira de esta" baja para no pisar la anilla
  elemento('pista').setAttribute('transform', `translate(0 ${Math.max(reposo - 160, 0)})`);
  escena.classList.toggle('recogida', recogida);
  requestAnimationFrame(fotograma);

  // La cuerda avanza a pasos fijos, para que vaya igual en cualquier pantalla.
  function fotograma(ahora) {
    if (!escena.isConnected) return;
    pendiente = recogida ? 0 : Math.min(pendiente + ahora - ultimoFotograma, PASO * 8);
    ultimoFotograma = ahora;
    if (!abierta) seguirTapa();
    for (; pendiente >= PASO; pendiente -= PASO) darPaso(ahora);

    const dx = punta.x - nudo.x;
    const distancia = Math.hypot(dx, punta.y - nudo.y) || 1;
    lado = Math.min(Math.max((1.6 * dx) / distancia, -1), 1);

    const trazo = trazar(puntos);
    elemento('cinta').setAttribute('d', trazo);
    elemento('sombra-cinta').setAttribute('d', trazo);
    anilla.setAttribute('transform', `translate(${punta.x} ${punta.y})`);
    escena.style.setProperty('--tension', tension.toFixed(3));
    escena.style.setProperty('--lado', lado.toFixed(3));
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
    if (!dedo || abierta) largo += (reposo - largo) * 0.05;
    ajustar(puntos, largo);

    tension = Math.min((largo - reposo) / (TIRON * CEDE), 1);
    if (dedo && !abierta && tension >= 1) abrir();
  }

  // La cinta empieza recogida y cae al tocar la caja. Ese toque además hace falta:
  // Chrome no deja vibrar al móvil hasta que se ha levantado el dedo una vez.
  function desplegar() {
    recogida = false;
    escena.classList.remove('recogida');
  }

  // La anilla va con el dedo hasta que la cinta está tirante. A partir de ahí cuesta.
  function sujetar() {
    const dx = dedo.x - nudo.x;
    const dy = dedo.y - nudo.y;
    const distancia = Math.hypot(dx, dy) || 1;
    const sobra = abierta ? 0 : Math.max(distancia - reposo, 0);
    const parte = 1 - (sobra * (1 - CEDE)) / distancia;
    punta.x = nudo.x + dx * parte;
    punta.y = nudo.y + dy * parte;
    if (!abierta) largo = reposo + sobra * CEDE;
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

  // Lo mismo que con la mano, pero siguiendo el guion. Se incorpora a él desde donde
  // esté la anilla, que puede estar balanceándose.
  function tirarSola() {
    const inicio = performance.now();
    const { x, y } = punta;
    agarrar({ x, y });

    const guiar = (ahora) => {
      if (abierta) {
        soltarAnilla();
        return;
      }
      const tiempo = Math.max(ahora - inicio, 0);
      const { grados, estira } = leerGuion(tiempo);
      const angulo = (grados * Math.PI) / 180;
      const distancia = reposo + estira * TIRON;
      const parte = Math.min(tiempo / 500, 1);
      dedo = {
        x: x + (NUDO.x + Math.sin(angulo) * distancia - x) * parte,
        y: y + (NUDO.y - Math.cos(angulo) * distancia - y) * parte,
      };
      requestAnimationFrame(guiar);
    };
    requestAnimationFrame(guiar);
  }

  function abrir() {
    abierta = true;
    nudo.ligereza = 1; // La cinta se suelta de la caja y se queda en el dedo
    escena.classList.add('abierta');
    escena.style.setProperty('--sentido', lado < 0 ? -1 : 1); // La tapa vuela hacia donde se tiraba
    escena.style.setProperty('--espera', `${ESPERA}ms`);
    elemento('luz').hidden = false;
    alAbrir();
    if (SIN_ANIMACIONES) {
      terminar();
      return;
    }

    const caja = elemento('caja-cuerpo').getBoundingClientRect();
    lanzarChispas(caja);
    navigator.vibrate?.(GOLPE_FINAL);
    elemento('tarjeta').inert = true;
    sacarTarjeta(caja).onfinish = terminar;
  }

  function terminar() {
    elemento('tarjeta').inert = false;
    elemento('luz').classList.add('suave');
    elemento('vista-tarjeta').focus({ preventScroll: true });
    escena.classList.add('fuera');
    setTimeout(() => escena.remove(), 400);
  }

  // De la pantalla al dibujo.
  function enElDibujo({ clientX, clientY }) {
    return new DOMPoint(clientX, clientY).matrixTransform(dibujo.getScreenCTM().inverse());
  }

  escena.addEventListener('pointerup', desplegar, { once: true });

  anilla.addEventListener('pointerdown', (evento) => {
    if (recogida || abierta || boton.disabled || !evento.isPrimary || evento.button !== 0) return;
    evento.preventDefault();
    anilla.setPointerCapture(evento.pointerId);
    const { x, y } = enElDibujo(evento);
    desvio = { x: punta.x - x, y: punta.y - y };
    agarrar({ x: punta.x, y: punta.y });
  });

  anilla.addEventListener('pointermove', (evento) => {
    if (!anilla.hasPointerCapture(evento.pointerId)) return;
    const { x, y } = enElDibujo(evento);
    dedo = { x: x + desvio.x, y: y + desvio.y };
  });

  anilla.addEventListener('lostpointercapture', soltarAnilla);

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

  // La caja y el móvil se sacuden a la vez y con la misma fuerza. Cada sacudida es
  // distinta: si fueran todas iguales, parecería que están llamando.
  dibujo.querySelector('.temblor').addEventListener('animationiteration', () => {
    const sacudida = tension * Math.random();
    escena.style.setProperty('--sacudida', sacudida.toFixed(3));
    const golpe = Math.round(GOLPE * sacudida);
    // Cada vibración corta la anterior: ya abierta, cortaría el golpe final
    if (golpe && !abierta) navigator.vibrate?.(golpe);
  });

  boton.addEventListener('click', () => {
    boton.disabled = true;
    desplegar();
    if (SIN_ANIMACIONES) abrir();
    else tirarSola();
  });
}

// Por encima del nudo tienen que caber la cinta y el tirón, para poder abrir hacia
// arriba. Si la pantalla es baja, la cinta se acorta.
function medirCinta(dibujo) {
  const { d: escala, f: arriba } = dibujo.getScreenCTM();
  const sitio = NUDO.y + arriba / escala - TIRON - 30; // 30 de margen
  return Math.min(Math.max(sitio, LARGO_MINIMO), LARGO);
}

// Momento del guion, con arranques y paradas suaves.
function leerGuion(tiempo) {
  const siguiente = GUION.findIndex(({ momento }) => momento > tiempo);
  if (siguiente === -1) return GUION.at(-1);
  const a = GUION[siguiente - 1];
  const b = GUION[siguiente];
  const parte = (tiempo - a.momento) / (b.momento - a.momento);
  const suave = parte ** 2 * (3 - 2 * parte);
  return { grados: a.grados + (b.grados - a.grados) * suave, estira: a.estira + (b.estira - a.estira) * suave };
}

// La cinta es una fila de puntos unidos. La ligereza es lo que se deja mover cada
// uno: con 0 está sujeto. Recogida va plegada, con un tramo que baja y otro que sube,
// y algo ladeada, porque en vertical se quedaría en equilibrio.
function crearPuntos(reposo, recogida) {
  const tramos = 2 * Math.round(reposo / TRAMO / 2) - 1; // Impar, para que recogida acabe debajo del lazo
  const puntos = Array.from({ length: tramos + 1 }, (_, i) => {
    const x = NUDO.x + (recogida ? 4 * (i % 2) : 0);
    const y = NUDO.y + (reposo / tramos) * (recogida ? i % 2 : i);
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

// La tarjeta sube por detrás de la caja, flota en el centro con la luz detrás y
// crece hasta su sitio. En el móvil, a su tamaño taparía la luz.
function sacarTarjeta(caja) {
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

  // Antes, cuando ya ha pasado la tapa, asoma, mira a los lados y se vuelve a esconder.
  // Va después de la otra animación para mandar sobre ella mientras dura.
  tarjeta.animate([
    { transform: `${escondida} rotate(0deg)` },
    { transform: `${escondida} rotate(0deg)`, offset: 0.5, easing: 'ease-out' },
    { transform: `${asomando} rotate(-4deg)`, offset: 0.63, easing: 'ease-in-out' },
    { transform: `${asomando} rotate(4deg)`, offset: 0.8, easing: 'ease-in' },
    { transform: `${escondida} rotate(0deg)`, offset: 0.93 },
    { transform: `${escondida} rotate(0deg)` },
  ], { duration: ESPERA });

  return salida;
}

// Desde la boca de la caja, del color de la luz.
function lanzarChispas(caja) {
  const luz = getComputedStyle(document.body).getPropertyValue('--luz').trim();
  const colores = [luz, '#ffffff', '#ffc93c'];
  soltar(Array.from({ length: 70 }, (_, i) => ({
    x: caja.left + Math.random() * caja.width,
    y: caja.top,
    vx: (Math.random() - 0.5) * 800,
    vy: -300 - Math.random() * 900,
    lado: 4 + Math.random() * 6,
    color: colores[i % colores.length],
    vida: 1000 + Math.random() * 1200,
  })));
}
