// La caja de regalo que sale al abrir un enlace, antes que la tarjeta. Aquí está lo que
// vale para cualquier forma de abrirla: los textos, la mano que enseña el gesto, volver a
// empezar, "Hazlo por mí", la tapa, la luz, las sacudidas y la apertura. Cada
// forma de abrirla está en la carpeta mecanismos, y el dibujo, en index.html.
import { crearMano } from './caja/mano.js';
import { ESPERA, sacarLaTarjeta } from './caja/tarjeta.js';
import { tirarDeLaAnilla } from './mecanismos/anilla.js';
import { soltar } from './particulas.js';

// Cada mecanismo es una lista de pasos, que se hacen en orden. Después se abre la caja y
// sale la tarjeta, que es siempre el último paso. Para añadir otro mecanismo:
//   1. Sus pasos, en un archivo de la carpeta mecanismos.
//   2. Sus piezas, en el dibujo de index.html, con data-mecanismo y su nombre. Solo se ven
//      las del que toque. Lo que se agarra lleva además la clase "asa".
//   3. Su nombre y sus pasos, aquí.
const MECANISMOS = {
  anilla: [tirarDeLaAnilla],
};

// Un paso es una función que recibe lo que puede pedirle a la caja:
//   dibujo                el SVG
//   enElDibujo(evento)    dónde cae en el dibujo un punto de la pantalla: { x, y }
//   enUso(si)             si se está agarrando algo. Esconde los textos y la mano
//   forzar(fuerza, lado)  en cada fotograma, la fuerza que se hace, de 0 a 1, y hacia qué
//                         lado, de -1 a 1. La tapa sube poco a poco, y con ella van la luz,
//                         las sacudidas y la vibración. Devuelve si ya está arriba del todo.
//                         De 0 a -1 es forzar al revés, hasta que se falla: solo vibra
//   fallar()              pone "Vuelve a intentarlo"
//   reiniciar()           vuelve al principio después de fallar
//   completar()           el paso está hecho
// Y devuelve lo que la caja puede pedirle a él. Solo es obligatorio hazloSolo:
//   preparar(guardado)    lo pone como nuevo, al empezar y después de cada fallo. Guardado
//                         quiere decir que falta tocar la caja
//   desplegar()           ya se ha tocado la caja
//   hazloSolo()           lo completa sin ayuda: es "Hazlo por mí". Con las
//                         animaciones desactivadas no se llama: se da por hecho
//   gesto                 lo que enseña la mano. Está explicado en caja/mano.js

// En cada sacudida de la caja, el móvil da un golpe seco. La fuerza no se puede
// elegir, pero uno más largo se nota más.
const GOLPE = 40; // Milisegundos del más fuerte
const GOLPE_FALLO = 80;
const GOLPE_FINAL = 200; // Al abrirse la caja

// La tapa pesa: aunque se tire con todas las fuerzas sube poco a poco, y si se afloja, cae.
const SUBIDA = 2000; // Milisegundos que hay que aguantar para levantarla del todo
const CAIDA = 450; // Lo que tarda en caer
const TIRONES = 2; // Con 0 sube seguida. Desde 1, entre tirón y tirón baja un poco

const ESPERA_MANO = 1000; // Milisegundos desde que se toca la caja hasta que sale la mano

const SIN_ANIMACIONES = matchMedia('(prefers-reduced-motion: reduce)').matches;

const elemento = (id) => document.getElementById(id);

// alAbrir tiene que mostrar la tarjeta. De sacarla de la caja se encarga el último paso.
export function prepararCaja({ para }, alAbrir) {
  const escena = elemento('vista-caja');
  const dibujo = elemento('caja');
  const boton = elemento('tirar');
  const mecanismo = 'anilla';
  const pasos = [...MECANISMOS[mecanismo], sacarLaTarjeta];
  let turno; // Número del paso que se está haciendo
  let paso;
  let mano; // La que enseña el gesto del paso, si lo tiene
  let fuerza = 0; // La que se está haciendo
  let tension = 0; // Lo levantada que está la tapa, que va detrás de la fuerza
  let lado = 0;
  let ultimaVez = 0; // Cuándo se ha movido la tapa

  // Los estados son clases, que también usan los estilos: sin-tocar, en-uso, fallo y abierta
  const esta = (estado) => escena.classList.contains(estado);

  elemento('caja-titulo').textContent = para ? `Para ${para}` : 'Tienes un regalo';
  const ajenas = `[data-mecanismo]:not([data-mecanismo~="${mecanismo}"])`; // Las piezas de los demás
  for (const pieza of dibujo.querySelectorAll(ajenas)) pieza.remove();
  empezar(0);

  function empezar(numero) {
    turno = numero;
    const ultimo = numero === pasos.length - 1;
    if (ultimo) abrir();

    // Lo que pida un paso ya hecho no cuenta
    const enSuTurno = (funcion) => (...datos) => turno === numero && funcion(...datos);
    paso = pasos[numero]({
      dibujo,
      enElDibujo,
      enUso: enSuTurno(enUso),
      forzar: enSuTurno(forzar),
      fallar: enSuTurno(fallar),
      reiniciar: enSuTurno(reiniciar),
      completar: enSuTurno(completar),
    });
    mano = paso.gesto && crearMano(escena, paso.gesto);
    reiniciar();
    if (ultimo || boton.disabled) hazloSolo(); // La tarjeta sale siempre sola
    else if (numero) desplegar(); // La caja solo hay que tocarla al principio
  }

  function completar() {
    mano?.quitar();
    escena.classList.remove('en-uso');
    if (turno === pasos.length - 1) terminar();
    else empezar(turno + 1);
  }

  function reiniciar() {
    escena.classList.remove('fallo');
    escena.classList.toggle('sin-tocar', !SIN_ANIMACIONES);
    paso.preparar?.(!SIN_ANIMACIONES);
  }

  // Ese primer toque, además, hace falta: Chrome no deja vibrar al móvil hasta que se ha
  // levantado el dedo una vez.
  function desplegar() {
    if (!esta('sin-tocar')) return;
    escena.classList.remove('sin-tocar');
    paso.desplegar?.();
    mano?.esperar(ESPERA_MANO);
  }

  function enUso(si) {
    escena.classList.toggle('en-uso', si);
    mano?.quitar();
    if (!si && !esta('fallo') && !boton.disabled) mano?.esperar();
  }

  function fallar() {
    escena.classList.add('fallo');
    enUso(false); // Para que se lea ya el aviso, aunque no se suelte
    navigator.vibrate?.(GOLPE_FALLO);
  }

  function hazloSolo() {
    if (esta('fallo')) reiniciar();
    desplegar();
    enUso(true);
    if (SIN_ANIMACIONES) completar();
    else paso.hazloSolo();
  }

  function forzar(nuevaFuerza, nuevoLado) {
    const ahora = performance.now();
    const pasado = Math.min(ahora - ultimaVez, 50);
    ultimaVez = ahora;
    fuerza = nuevaFuerza;
    if (fuerza > tension) {
      const avance = (pasado / SUBIDA) * (1 + TIRONES * Math.sin(ahora / 120));
      tension = Math.min(Math.max(tension + avance, 0), fuerza);
    } else {
      tension = Math.max(tension - pasado / CAIDA, fuerza, 0);
    }
    // Tampoco se ladea de golpe, y mientras cae se queda como estaba
    lado += (nuevoLado - lado) * Math.min((Math.max(fuerza, 0) * pasado) / 60, 1);
    escena.style.setProperty('--tension', tension.toFixed(3));
    escena.style.setProperty('--lado', lado.toFixed(3));
    return tension >= 1;
  }

  function abrir() {
    boton.disabled = true;
    escena.classList.add('abierta');
    escena.style.setProperty('--sentido', lado < 0 ? -1 : 1); // La tapa vuela hacia donde se tiraba
    escena.style.setProperty('--espera', `${ESPERA}ms`);
    elemento('luz').hidden = false;
    alAbrir();
    if (SIN_ANIMACIONES) return;

    lanzarChispas(elemento('caja-cuerpo').getBoundingClientRect());
    navigator.vibrate?.(GOLPE_FINAL);
    elemento('tarjeta').inert = true; // Hasta que esté en su sitio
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
    if (esta('abierta')) {
      fuerza = 0;
      tension /= 2; // Se va calmando
    }
    const azar = Math.random();
    const sacudida = Math.max(tension, 0.4 * fuerza) * azar; // Se nota desde que se empieza a tirar
    escena.style.setProperty('--sacudida', sacudida.toFixed(3));
    const golpe = Math.round(GOLPE * Math.max(sacudida, -fuerza * (1 + azar) * 0.5));
    // Cada vibración corta la anterior: ya abierta, cortaría el golpe final
    if (golpe && esta('en-uso') && !esta('abierta')) navigator.vibrate?.(golpe);
  });

  escena.addEventListener('pointerup', desplegar);
  elemento('reintentar').addEventListener('click', reiniciar);
  boton.addEventListener('click', () => {
    boton.disabled = true;
    hazloSolo();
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
