// Cómo se descubre el regalo al abrir un enlace: rascando con una moneda, como en
// un rasca y gana. La tarjeta se pinta entera en tarjeta.js: este archivo solo la
// tapa y la destapa.
import { soltar } from './particulas.js';

const CODIGO_LIMPIO = 0.9; // Parte de las letras que tiene que verse para descubrir un código
const SUFICIENTE = 0.65; // Parte rascada de la capa para descubrir un mensaje de entrega
const DURACION_SOLA = 3000; // Lo que tarda en rascar "No puedo, hazlo por mí"
const DURACION_VIAJE = 300; // Lo que tarda antes la moneda en ir al principio
const CELDA = 4; // Tamaño de los cuadros con los que se mide lo rascado
const GROSOR_CERDA = 5;
const COLORES_PLATA = ['#8f98a8', '#b4bcc8', '#e6eaf0'];
const COLORES_CONFETI = ['#ffc93c', '#ff8fb1', '#7fe3e0', '#ffffff'];
const SIN_ANIMACIONES = matchMedia('(prefers-reduced-motion: reduce)').matches;

const entre = (minimo, maximo) => minimo + Math.random() * (maximo - minimo);
const alAzar = (lista) => lista[Math.floor(Math.random() * lista.length)];

// La tarjeta tiene que estar ya visible, porque la capa se mide con lo que tapa.
export function prepararRevelado({ codigo }) {
  const contenido = document.getElementById('revelado');
  const boton = document.getElementById('descubrir');
  const zona = contenido.querySelector(codigo ? '.codigo' : '.entrega');
  const texto = zona.querySelector('p');

  contenido.classList.add('por-descubrir');
  texto.setAttribute('aria-hidden', 'true');
  boton.hidden = false;

  const capa = crearCapa(zona, texto, Boolean(codigo), () => {
    const cupon = contenido.parentElement;
    const altura = cupon.offsetHeight;

    contenido.classList.replace('por-descubrir', 'descubierto');
    texto.removeAttribute('aria-hidden');
    boton.hidden = true;
    contenido.focus({ preventScroll: true });
    if (SIN_ANIMACIONES) return;

    // Al salir "Canjear" cambia la altura: poco a poco, para que no dé un salto
    cupon.animate({ height: [`${altura}px`, `${cupon.offsetHeight}px`] }, { duration: 400, easing: 'ease-out' });
    lanzarConfeti(zona);
    navigator.vibrate?.(60);
  });

  boton.addEventListener('click', () => {
    boton.disabled = true;
    capa.rascarSola();
  });
}

function crearCapa(zona, texto, conCodigo, alTerminar) {
  const lienzo = document.createElement('canvas');
  const lapiz = lienzo.getContext('2d');
  const moneda = document.createElement('img');
  let ancho;
  let alto;
  let radio; // Del pincel
  let cerdas;
  let columnas;
  let limpias; // Un número por cada cuadro: 1 si ya no tiene plata
  let sitios; // Rectángulos que tienen que quedar limpios para descubrirlo
  let anterior = null;
  let ocupada = false; // Mientras rasca sola y cuando ya ha terminado

  lienzo.className = 'rasca';
  lienzo.setAttribute('aria-hidden', 'true');
  moneda.className = 'moneda';
  moneda.src = 'img/moneda.svg';
  moneda.alt = '';
  zona.append(lienzo, moneda);
  zona.classList.add('sin-empezar');

  // Se pinta al ponerla y, si cambia el tamaño antes de empezar (al girar el móvil),
  // otra vez. Una vez empezada solo se estira, para no perder lo rascado.
  new ResizeObserver(() => {
    if (zona.classList.contains('sin-empezar')) pintar();
  }).observe(zona);

  function pintar() {
    const escala = Math.min(window.devicePixelRatio || 1, 2);
    ancho = zona.clientWidth;
    alto = zona.clientHeight;
    lienzo.width = ancho * escala;
    lienzo.height = alto * escala;
    lapiz.scale(escala, escala);
    pintarPlata(lapiz, ancho, alto);

    // A partir de aquí, el lápiz borra
    lapiz.globalCompositeOperation = 'destination-out';
    lapiz.strokeStyle = '#000';
    lapiz.lineWidth = GROSOR_CERDA;
    lapiz.lineCap = 'round';

    // Crece con la capa, para que un mensaje largo no cueste mucho más que un código
    radio = Math.min(Math.max(Math.sqrt(ancho * alto) / 14, 12), 22);
    columnas = Math.ceil(ancho / CELDA);
    limpias = new Uint8Array(columnas * Math.ceil(alto / CELDA));

    // De un código, solo las letras. De un mensaje, la capa y el párrafo enteros.
    sitios = conCodigo
      ? medirLetras(zona, texto)
      : [[0, 0, ancho, alto], [texto.offsetLeft, texto.offsetTop, texto.offsetWidth, texto.offsetHeight]];
  }

  const cuadro = (x, y) => Math.floor(y / CELDA) * columnas + Math.floor(x / CELDA);

  // Devuelve 1 si había plata y 0 si ya estaba limpio o cae fuera.
  function limpiar(x, y) {
    if (x < 0 || y < 0 || x >= ancho || y >= alto || limpias[cuadro(x, y)]) return 0;
    limpias[cuadro(x, y)] = 1;
    return 1;
  }

  // Parte de un rectángulo de la capa que ya no tiene plata, de 0 a 1.
  function parteLimpia(izquierda, arriba, anchura, altura) {
    let total = 0;
    let limpios = 0;
    for (let y = arriba; y < arriba + altura; y += CELDA) {
      for (let x = izquierda; x < izquierda + anchura; x += CELDA) {
        total++;
        limpios += limpias[cuadro(x, y)];
      }
    }
    return total ? limpios / total : 1;
  }

  // Empieza un trazo. El pincel son varias cerdas sueltas, distintas cada vez, que
  // dejan vetas como el canto de una moneda. Al volver a pasar se limpian.
  function apoyar() {
    zona.classList.remove('sin-empezar');
    anterior = null;
    cerdas = Array.from({ length: Math.round(radio) }, () => {
      const angulo = entre(0, Math.PI * 2);
      const distancia = radio * Math.sqrt(Math.random());
      return { dx: Math.cos(angulo) * distancia, dy: Math.sin(angulo) * distancia };
    });
  }

  function rascar(x, y) {
    const desde = anterior ?? { x, y };
    const pasos = Math.ceil(Math.hypot(x - desde.x, y - desde.y) / CELDA) || 1;
    let quitados = 0;

    lapiz.beginPath();
    for (const { dx, dy } of cerdas) {
      lapiz.moveTo(desde.x + dx, desde.y + dy);
      lapiz.lineTo(x + dx + 0.01, y + dy); // Sin ese pico, un toque sin mover no pintaría
      for (let i = 0; i <= pasos; i++) {
        quitados += limpiar(desde.x + dx + ((x - desde.x) * i) / pasos, desde.y + dy + ((y - desde.y) * i) / pasos);
      }
    }
    lapiz.stroke();
    anterior = { x, y };
    moverMoneda(x, y);

    // Cuanta más plata sale, más virutas. Si ya no quedaba, ninguna.
    soltar(Array.from({ length: Math.floor(quitados / 10 + Math.random()) }, () =>
      viruta(x + entre(-radio, radio), y + entre(-radio, radio), entre(2, 5))));
  }

  function descubierto() {
    const minimo = conCodigo ? CODIGO_LIMPIO : SUFICIENTE;
    return sitios.every((sitio) => parteLimpia(...sitio) >= minimo);
  }

  function levantar() {
    if (!ocupada && descubierto()) terminar();
  }

  function terminar() {
    ocupada = true;

    // La plata que queda se desprende a trocitos
    const restos = [];
    for (let y = 6; y < alto; y += 12) {
      for (let x = 6; x < ancho; x += 12) {
        if (!limpias[cuadro(x, y)]) restos.push(viruta(x, y, entre(8, 14)));
      }
    }
    soltar(restos);

    for (const pieza of [lienzo, moneda]) {
      pieza.classList.add('fuera');
      setTimeout(() => pieza.remove(), 500);
    }
    alTerminar();
  }

  function viruta(x, y, lado) {
    const caja = lienzo.getBoundingClientRect();
    return {
      x: caja.left + (x * caja.width) / ancho,
      y: caja.top + (y * caja.height) / alto,
      vx: entre(-110, 110),
      vy: entre(-170, 30),
      lado,
      color: alAzar(COLORES_PLATA),
      vida: entre(500, 1000),
    };
  }

  // Se inclina según el lado por el que va. A la derecha se queda un poco antes,
  // porque la cortaría el borde de la tarjeta. En porcentajes, por si la capa se estira.
  function moverMoneda(x, y) {
    const izquierda = Math.min(Math.max(x, 0), ancho - 21);
    const arriba = Math.min(Math.max(y, 0), alto);
    moneda.style.left = `${(100 * izquierda) / ancho}%`;
    moneda.style.top = `${(100 * arriba) / alto}%`;
    moneda.style.transform = `rotate(${(izquierda / ancho - 0.5) * 40}deg)`;
  }

  // La moneda va sola a la izquierda y luego, en zigzag, hasta el otro lado. Algo
  // irregular, para que parezca una mano.
  function rascarSola() {
    ocupada = true;
    apoyar();
    if (SIN_ANIMACIONES) {
      terminar();
      return;
    }

    lienzo.style.cursor = 'default';
    moneda.style.transition = `all ${DURACION_VIAJE}ms ease-in-out`;
    moverMoneda(0, alto / 2);

    const inicio = performance.now() + DURACION_VIAJE;
    const trazos = Math.ceil(ancho / (radio * 1.5));
    const avanzar = (ahora) => {
      const parte = Math.min((ahora - inicio) / DURACION_SOLA, 1);
      if (parte >= 0) {
        const vaiven = Math.sin(parte * trazos * Math.PI);
        const amplitud = (alto / 2 - radio / 2) * (0.88 + 0.12 * Math.sin(parte * 40));
        moneda.style.transition = '';
        rascar(ancho * parte - vaiven * radio * 0.7, alto / 2 + vaiven * amplitud);
      }
      if (parte < 1) requestAnimationFrame(avanzar);
      else terminar();
    };
    requestAnimationFrame(avanzar);
  }

  // De la pantalla a la capa.
  function enLaCapa({ clientX, clientY }) {
    const caja = lienzo.getBoundingClientRect();
    return [((clientX - caja.left) * ancho) / caja.width, ((clientY - caja.top) * alto) / caja.height];
  }

  lienzo.addEventListener('pointerdown', (evento) => {
    if (ocupada || !evento.isPrimary || evento.button !== 0) return;
    evento.preventDefault();
    lienzo.setPointerCapture(evento.pointerId);
    apoyar();
    rascar(...enLaCapa(evento));
  });

  lienzo.addEventListener('pointermove', (evento) => {
    if (ocupada || !evento.isPrimary) return;

    // El ratón sin pulsar mueve la moneda, pero no rasca
    if (!lienzo.hasPointerCapture(evento.pointerId)) {
      moverMoneda(...enLaCapa(evento));
      return;
    }
    // Los movimientos rápidos llegan agrupados. Se usan todos, para no comerse las curvas.
    const tramos = evento.getCoalescedEvents?.() ?? [];
    for (const tramo of tramos.length ? tramos : [evento]) rascar(...enLaCapa(tramo));

    // Un código se descubre en cuanto se lee. Un mensaje espera a que se levante el
    // dedo, para no cortar a medio trazo.
    if (conCodigo && descubierto()) terminar();
  });

  lienzo.addEventListener('lostpointercapture', levantar);

  // Si el ratón solo pasaba por encima, la moneda vuelve a su sitio
  lienzo.addEventListener('pointerleave', () => {
    if (zona.classList.contains('sin-empezar')) moneda.removeAttribute('style');
  });

  return { rascarSola };
}

// Sitio de las letras dentro de la zona, línea a línea. El párrafo es más ancho.
function medirLetras(zona, texto) {
  const caja = zona.getBoundingClientRect();
  const escala = caja.width / zona.clientWidth; // La tarjeta puede estar creciendo todavía
  const rango = document.createRange();
  rango.selectNodeContents(texto);
  return Array.from(rango.getClientRects(), ({ left, top, width, height }) =>
    [left - caja.left, top - caja.top, width, height].map((medida) => medida / escala));
}

// Plata con líneas onduladas que se cruzan, como las de un billete.
function pintarPlata(lapiz, ancho, alto) {
  const plata = lapiz.createLinearGradient(0, 0, ancho, alto);
  plata.addColorStop(0, '#aab2bf');
  plata.addColorStop(0.3, '#e6eaf0');
  plata.addColorStop(0.5, '#b4bcc8');
  plata.addColorStop(0.75, '#eef1f5');
  plata.addColorStop(1, '#a3abb9');
  lapiz.fillStyle = plata;
  lapiz.fillRect(0, 0, ancho, alto);

  lapiz.strokeStyle = 'rgb(60 70 90 / 18%)';
  lapiz.lineWidth = 0.75;
  for (const sentido of [1, -1]) {
    for (let y = 0; y < alto + 6; y += 6) {
      lapiz.beginPath();
      for (let x = 0; x <= ancho + 4; x += 4) lapiz.lineTo(x, y + Math.sin(x / 15) * 5 * sentido);
      lapiz.stroke();
    }
  }

  // Grano, para que parezca pintura de rasca y no un botón
  for (let i = 0; i < (ancho * alto) / 40; i++) {
    lapiz.fillStyle = Math.random() < 0.5 ? 'rgb(255 255 255 / 35%)' : 'rgb(60 70 90 / 12%)';
    lapiz.fillRect(Math.random() * ancho, Math.random() * alto, 1.5, 1.5);
  }

  // A la derecha de la moneda, que se coloca en estilos.css. En claro y un píxel
  // más abajo va el relieve de las letras.
  lapiz.font = '800 20px system-ui, sans-serif';
  lapiz.textBaseline = 'middle';
  lapiz.fillStyle = 'rgb(255 255 255 / 85%)';
  lapiz.fillText('Rasca aquí', ancho / 2 - 24, alto / 2 + 1);
  lapiz.fillStyle = '#333c50';
  lapiz.fillText('Rasca aquí', ancho / 2 - 24, alto / 2);
}

// Salta desde la zona rascada.
function lanzarConfeti(zona) {
  const caja = zona.getBoundingClientRect();
  soltar(Array.from({ length: 90 }, () => ({
    x: entre(caja.left, caja.right),
    y: caja.top + caja.height / 2,
    vx: entre(-450, 450),
    vy: entre(-1200, -300),
    lado: 10,
    color: alAzar(COLORES_CONFETI),
    vida: entre(1600, 2600),
  })));
}
