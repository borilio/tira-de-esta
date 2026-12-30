// Mecanismo de la anilla, de un solo paso: del lazo de la caja cuelga una cinta con una
// anilla, que se mueve como una cuerda. Hay que tirar de ella hacia arriba hasta que se
// abra. Si se tira hacia abajo, la cinta se rompe y sale otra.
import { leerGuion } from '../caja/guion.js';

// Medidas en las unidades del dibujo
const NUDO = { x: 160, y: 86 }; // De donde cuelga la cinta
const RADIO_ANILLA = 16;
const GROSOR = 8; // De la cinta
const GROSOR_MINIMO = 2.5; // Justo antes de romperse
const TIEMBLA = 3.5; // Lo que se mueve a los lados cuando está más tirante

// Lo que mide la cinta sin estirar, y cuánto hay que tirar de ella hacia cada lado: hacia
// arriba, para levantar la tapa, y hacia abajo, para que se rompa. Lo que cede es lo que
// sigue al dedo al estirarla: con 1, del todo. Son iguales en todas las pantallas. Por
// encima del lazo tiene que caber todo: si se alarga, hay que mirar en estilos.css el
// sitio que queda en las pantallas bajas.
const REPOSO = 90;
const ARRIBA = { tiron: 85, cede: 0.45 };
const ABAJO = { tiron: 130, cede: 0.85 };
const TOPE = 1.5; // Lo más que se puede tirar, contado en tirones. Así, de lado no pasa nada

// Después de romperse, en milisegundos
const RESBALA = 400; // Lo que se queda en el dedo, si no se suelta antes
const PAUSA_ROTURA = 1500; // Lo que tarda en salir otra, como poco. Mientras, pone que se vuelva a intentar

// La cuerda
const TRAMO = 18; // Distancia mínima entre puntos. Algo más que el radio de la anilla
const PASO = 1000 / 120; // Milisegundos
const GRAVEDAD = 0.125;
const ROCE = 0.9925; // Velocidad que conserva en cada paso
const PESO_ANILLA = 4; // Respecto a cada punto de la cinta
const REPASOS = 20; // Con pocos, la cinta parece de goma

// Lo que hace "Hazlo por mí": cuándo (milisegundos), hacia dónde (grados
// desde arriba, negativos a la izquierda) y cuánto estira (con 1 se abre). Sube la
// anilla, la lleva de un lado a otro, afloja, da el tirón y aguanta hasta que se abre.
const GUION = [
  { momento: 0, grados: -180, estira: 0 },
  { momento: 1000, grados: -30, estira: 0.5 },
  { momento: 1650, grados: 30, estira: 0.65 },
  { momento: 2300, grados: -28, estira: 0.75 },
  { momento: 2850, grados: 12, estira: 0.35 },
  { momento: 3150, grados: 8, estira: 1.4 },
  { momento: 3700, grados: -9, estira: 1.4 },
  { momento: 4250, grados: 9, estira: 1.4 },
  { momento: 4800, grados: -9, estira: 1.4 },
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
  { momento: 2900, sube: 1, estira: 0.55, gira: 17 },
];
const TEMBLOR = 2.5; // Grados que tiembla, según lo que estira

const SIN_ANIMACIONES = matchMedia('(prefers-reduced-motion: reduce)').matches;

const elemento = (id) => document.getElementById(id);

// Lo que recibe y devuelve un paso está explicado en caja.js.
export function tirarDeLaAnilla({ dibujo, enElDibujo, enUso, forzar, fallar, reiniciar, completar }) {
  const anilla = elemento('anilla');
  let puntos;
  let nudo; // El primer punto
  let punta; // El último, donde va la anilla
  let largo;
  let recogida; // Hasta que se toca la caja
  let suelta; // Ya no está unida al lazo: se ha abierto la caja o se ha roto
  let rota = 0; // Cuándo se ha roto, o 0
  let fuerza = 0; // Del tirón. Con 1 es toda, hacia arriba, y con -1 se rompe la cinta
  let dedo = null; // Dónde se está sujetando la anilla
  let desvio; // Del dedo al centro de la anilla, para que no dé un salto al cogerla
  let sola = false; // Con "Hazlo por mí"
  let ultimaX = 0;
  let ultimoFotograma = performance.now();
  let pendiente = 0;
  let desde; // De donde coge la anilla la mano que enseña el gesto

  requestAnimationFrame(fotograma);

  // La cuerda avanza a pasos fijos, para que vaya igual en cualquier pantalla.
  function fotograma(ahora) {
    if (!anilla.isConnected) return;
    pendiente = recogida ? 0 : Math.min(pendiente + ahora - ultimoFotograma, PASO * 8);
    ultimoFotograma = ahora;
    if (!suelta) seguirTapa();
    for (; pendiente >= PASO; pendiente -= PASO) darPaso(ahora);
    if (rota && dedo && ahora - rota >= RESBALA) soltar();
    if (rota && ahora - rota >= PAUSA_ROTURA && haCaido()) reiniciar();

    const dx = punta.x - nudo.x;
    const distancia = Math.hypot(dx, punta.y - nudo.y) || 1;
    const lado = Math.min(Math.max((1.6 * dx) / distancia, -1), 1);

    const onda = SIN_ANIMACIONES ? 0 : TIEMBLA * Math.abs(fuerza) * Math.sin(ahora / 11);
    const trazo = trazar(puntos, onda);
    const grosor = GROSOR + (GROSOR - GROSOR_MINIMO) * Math.min(fuerza, 0);
    for (const id of ['cinta', 'sombra-cinta']) {
      elemento(id).setAttribute('d', trazo);
      elemento(id).setAttribute('stroke-width', grosor);
    }
    anilla.setAttribute('transform', `translate(${punta.x} ${punta.y})`);
    if (forzar(fuerza, lado)) desprender();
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
    if (dedo && !suelta && fuerza <= -1) romper();
  }

  // Solo cuenta lo que se tira hacia arriba o hacia abajo.
  function medirFuerza() {
    if (rota) return 0;
    const distancia = Math.hypot(punta.x - nudo.x, punta.y - nudo.y) || 1;
    const sentido = (nudo.y - punta.y) / distancia;
    const { tiron, cede } = aguante(sentido);
    return Math.min(Math.max(((largo - REPOSO) / (tiron * cede)) * sentido, -1), 1);
  }

  // La anilla va con el dedo hasta que la cinta está tirante. A partir de ahí cuesta.
  function sujetar() {
    const dx = dedo.x - nudo.x;
    const dy = dedo.y - nudo.y;
    const distancia = Math.hypot(dx, dy) || 1;
    const sobra = suelta ? 0 : Math.max(distancia - REPOSO, 0);
    const { tiron, cede } = aguante(-dy / distancia);
    const estirada = Math.min(sobra, TOPE * tiron) * cede;
    const parte = (distancia - sobra + estirada) / distancia;
    punta.x = nudo.x + dx * parte;
    punta.y = nudo.y + dy * parte;
    if (!suelta) largo = REPOSO + estirada;
  }

  function agarrar(sitio) {
    dedo = sitio;
    punta.ligereza = 0;
  }

  function soltar() {
    dedo = null;
    punta.ligereza = 1 / PESO_ANILLA;
  }

  // La tapa ya está arriba: la cinta se suelta de la caja y se queda en el dedo
  function desprender() {
    suelta = true;
    nudo.ligereza = 1;
    completar();
  }

  // Se parte junto al lazo y se queda en el dedo. Al soltarla cae, y sale otra.
  function romper() {
    rota = performance.now();
    suelta = true;
    nudo.ligereza = 1;
    fallar();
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
        soltar();
        return;
      }
      const tiempo = Math.max(ahora - inicio, 0);
      const { grados, estira } = leerGuion(GUION, tiempo);
      const angulo = (grados * Math.PI) / 180;
      const distancia = REPOSO + estira * ARRIBA.tiron;
      const parte = Math.min(tiempo / 500, 1);
      dedo = {
        x: x + (NUDO.x + Math.sin(angulo) * distancia - x) * parte,
        y: y + (NUDO.y - Math.cos(angulo) * distancia - y) * parte,
      };
      requestAnimationFrame(guiar);
    };
    requestAnimationFrame(guiar);
  }

  anilla.addEventListener('pointerdown', (evento) => {
    if (recogida || suelta || sola || !evento.isPrimary || evento.button !== 0) return;
    evento.preventDefault();
    enUso(true);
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
    soltar();
    enUso(false);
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
    // Una cinta entera: la primera, y otra cada vez que se rompe
    preparar(guardada) {
      if (rota && guardada) anilla.animate({ opacity: [0, 1] }, 200);
      recogida = guardada;
      suelta = false;
      rota = 0;
      puntos = crearPuntos(recogida);
      nudo = puntos[0];
      punta = puntos.at(-1);
      largo = REPOSO;
    },

    // Cae y se queda colgando
    desplegar() {
      recogida = false;
    },

    hazloSolo() {
      sola = true;
      tirarSola();
    },

    gesto: {
      sitio: () => punta,
      coger() {
        desde = { x: punta.x, y: punta.y };
        agarrar(desde);
      },
      mover(tiempo) {
        const { sube, estira, gira } = leerGuion(ENSAYO, tiempo);
        dedo = {
          x: desde.x + (NUDO.x - desde.x) * sube,
          y: desde.y + (NUDO.y - REPOSO - desde.y) * sube - estira * ARRIBA.tiron,
        };
        if (tiempo >= ENSAYO.at(-1).momento) return null;
        return gira + Math.sin(tiempo / 20) * TEMBLOR * estira;
      },
      soltar,
    },
  };
}

// Lo que aguanta la cinta según el sentido en que se tira: de 1, hacia arriba, a -1, hacia
// abajo. Hacia los lados, como hacia arriba.
function aguante(sentido) {
  const abajo = Math.max(-sentido, 0);
  return {
    tiron: ARRIBA.tiron + (ABAJO.tiron - ARRIBA.tiron) * abajo,
    cede: ARRIBA.cede + (ABAJO.cede - ARRIBA.cede) * abajo,
  };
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

// Curva que pasa entre los puntos. Acaba en el borde de la anilla, no en su centro. La onda
// es lo que se aparta por el medio al temblar, como una cuerda de guitarra.
function trazar(sinTemblar, onda) {
  const ultimo = sinTemblar.length - 1;
  const dx = sinTemblar[ultimo].x - sinTemblar[0].x;
  const dy = sinTemblar[ultimo].y - sinTemblar[0].y;
  const distancia = Math.hypot(dx, dy) || 1;
  const puntos = sinTemblar.map(({ x, y }, i) => {
    const aparta = (onda * Math.sin((Math.PI * i) / ultimo)) / distancia;
    return { x: x - dy * aparta, y: y + dx * aparta };
  });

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
