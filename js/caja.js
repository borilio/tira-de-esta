// La caja de regalo que sale al abrir un enlace, antes que la tarjeta. Aquí está lo que
// vale para cualquier forma de abrirla: la tapa, la luz, las sacudidas y la apertura. El
// dibujo está en index.html, y la carpeta caja tiene cómo se abre y qué sale de ella.
import { tirarDeLaAnilla } from './caja/anilla.js';
import { ESPERA, sacarTarjeta } from './caja/tarjeta.js';
import { soltar } from './particulas.js';

// Cada mecanismo es una lista de pasos, que se hacen en orden. Al acabar el último se
// abre la caja. Para añadir otro, se ponen aquí sus pasos.
//
// Un paso es una función que recibe la caja y a quién avisar cuando se complete:
//   paso({ escena, dibujo, enElDibujo, forzar }, alTerminar)
//   forzar(tension, lado) levanta la tapa: la tensión va de 0 a 1 y el lado, de -1 a 1.
//     Con ella van la luz, las sacudidas y la vibración
// Devuelve { hazloSolo }, que lo completa sin ayuda: es "No puedo, hazlo por mí".
const MECANISMOS = {
  anilla: [tirarDeLaAnilla],
};

// En cada sacudida de la caja, el móvil da un golpe seco. La fuerza no se puede
// elegir, pero uno más largo se nota más.
const GOLPE = 40; // Milisegundos del más fuerte
const GOLPE_FINAL = 200; // Al abrirse la caja

const SIN_ANIMACIONES = matchMedia('(prefers-reduced-motion: reduce)').matches;

const elemento = (id) => document.getElementById(id);

// alAbrir tiene que mostrar la tarjeta. Aquí se le da la animación de salida.
export function prepararCaja({ para }, alAbrir) {
  const escena = elemento('vista-caja');
  const dibujo = elemento('caja');
  const boton = elemento('tirar');
  const pasos = MECANISMOS.anilla;
  let turno; // Número del paso que se está haciendo
  let paso;
  let tension = 0;
  let lado = 0;
  let abierta = false;

  elemento('caja-titulo').textContent = para ? `Para ${para}` : 'Tienes un regalo';
  empezar(0);

  function empezar(numero) {
    turno = numero;
    paso = pasos[numero]({
      escena,
      dibujo,
      enElDibujo,
      forzar: (...fuerza) => {
        if (turno === numero) forzar(...fuerza); // Un paso ya hecho no mueve la caja
      },
    }, () => {
      if (numero === pasos.length - 1) {
        abrir();
        return;
      }
      empezar(numero + 1);
      if (boton.disabled) paso.hazloSolo();
    });
  }

  function forzar(nuevaTension, nuevoLado) {
    tension = nuevaTension;
    lado = nuevoLado;
    escena.style.setProperty('--tension', tension.toFixed(3));
    escena.style.setProperty('--lado', lado.toFixed(3));
  }

  function abrir() {
    abierta = true;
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

  // La caja y el móvil se sacuden a la vez y con la misma fuerza. Cada sacudida es
  // distinta: si fueran todas iguales, parecería que están llamando.
  dibujo.querySelector('.temblor').addEventListener('animationiteration', () => {
    const sacudida = tension * Math.random();
    escena.style.setProperty('--sacudida', sacudida.toFixed(3));
    const golpe = Math.round(GOLPE * sacudida);
    // Solo si se está tirando de verdad, no cuando la mano enseña el gesto. Y cada
    // vibración corta la anterior: ya abierta, cortaría el golpe final
    if (golpe && !abierta && escena.matches('.agarrada:not(.ensenando)')) navigator.vibrate?.(golpe);
  });

  boton.addEventListener('click', () => {
    boton.disabled = true;
    paso.hazloSolo();
  });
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
