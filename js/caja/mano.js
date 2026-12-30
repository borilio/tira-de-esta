// Una mano que enseña cómo se abre la caja, si nadie toca nada. Vale para cualquier paso:
// aquí está cómo llega, cómo se va y cada cuánto se repite, y cada paso dice qué hace con
// ella. El dibujo es img/mano.png.

const PAUSA = 5000; // Milisegundos sin tocar nada hasta que lo repite

// Cómo se mueve: en milisegundos, unidades del dibujo y grados
const LLEGADA = { dura: 700, x: -45, y: -80, gira: -18 }; // Desde dónde viene
const APRIETE = { dura: 250, encoge: 0.07 }; // Al cerrar los dedos
const MARCHA = { dura: 400, sube: 35 }; // Lo que tarda en desvanecerse está en estilos.css
const PINZA = -11; // Altura de las yemas de los dedos, desde el centro de lo que coge. Es su eje

const SIN_ANIMACIONES = matchMedia('(prefers-reduced-motion: reduce)').matches;

// El gesto de un paso son cuatro funciones:
//   sitio()        dónde tiene que estar la mano, que puede ir cambiando: { x, y }
//   coger()        cuando ha llegado
//   mover(tiempo)  hace el gesto, y devuelve los grados que se inclina, o null al acabar
//   soltar()       al acabar, o si se toca algo antes
export function crearMano(escena, { sitio, coger, mover, soltar }) {
  const mano = document.getElementById('mano');
  let aviso; // Temporizador de la próxima vez
  let inicio = 0; // Cuándo ha salido, o 0 si no está
  let cogido = false;
  let postura = { x: 0, y: 0, gira: 0 }; // La última, para irse desde ella

  function esperar(espera = PAUSA) {
    clearTimeout(aviso);
    if (!SIN_ANIMACIONES) aviso = setTimeout(salir, espera);
  }

  function salir() {
    inicio = performance.now();
    escena.classList.add('ensenando');
    requestAnimationFrame(seguir);
  }

  function seguir(ahora) {
    if (!inicio) return;
    const tiempo = Math.max(ahora - inicio, 0);
    const falta = Math.max(1 - tiempo / LLEGADA.dura, 0);
    let gira = LLEGADA.gira * falta ** 2;
    let encoge = 0;
    if (!falta) {
      if (!cogido) coger();
      cogido = true;
      const agarrada = tiempo - LLEGADA.dura;
      gira = mover(agarrada);
      encoge = APRIETE.encoge * Math.sin(Math.PI * Math.min(agarrada / APRIETE.dura, 1));
    }
    if (gira === null) {
      quitar();
      esperar();
      return;
    }

    // Viene en curva: primero de lado y al final casi recta hacia abajo
    const { x, y } = sitio();
    postura = { x: x + LLEGADA.x * falta ** 3, y: y + LLEGADA.y * falta ** 2, gira };
    colocar(postura, 1 - encoge);
    requestAnimationFrame(seguir);
  }

  function colocar({ x, y, gira }, tamano = 1) {
    mano.setAttribute('transform', `translate(${x} ${y + PINZA}) rotate(${gira}) scale(${tamano}) translate(0 ${-PINZA})`);
  }

  // Se va hacia arriba mientras se desvanece.
  function marcharse() {
    const salida = performance.now();
    const { x, y, gira } = postura;
    const subir = (ahora) => {
      if (inicio) return;
      const parte = Math.min(Math.max(ahora - salida, 0) / MARCHA.dura, 1);
      colocar({ x, y: y - MARCHA.sube * parte ** 2, gira });
      if (parte < 1) requestAnimationFrame(subir);
    };
    requestAnimationFrame(subir);
  }

  // Suelta lo que tenga y se va, haya acabado o no.
  function quitar() {
    clearTimeout(aviso);
    if (!inicio) return;
    inicio = 0;
    escena.classList.remove('ensenando');
    if (cogido) soltar();
    cogido = false;
    marcharse();
  }

  escena.addEventListener('pointerdown', () => {
    if (!inicio) return;
    quitar();
    esperar();
  });

  return { esperar, quitar };
}
