// Biblioteca de iconos. Cada uno se dibuja aquí una vez y se usa por su nombre:
//   en el HTML:    <span data-icono="copiar"></span>
//   en el código:  crearIcono('copiar')
//
// Miden 24 x 24 y toman el color del texto que los rodea. Las clases del <span> pasan
// al icono: con icono-fino, por ejemplo, la línea es más delgada.
//
// Para añadir uno, basta con su nombre y el atributo "d" de su dibujo. Si tiene varios
// trazos, se ponen seguidos.

const ESPACIO_SVG = 'http://www.w3.org/2000/svg';

// Dibujados con línea.
const ICONOS = {
  siguiente: 'm9 5 7 7-7 7',
  atras: 'm15 5-7 7 7 7',
  abajo: 'M12 4v16M5 13l7 7 7-7',
  hecho: 'm5 13 4 4L19 7',
  buscar: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5',
  borrar: 'M6 6l12 12M18 6 6 18',
  restaurar: 'M4 4v6h6M4.5 10A8.5 8.5 0 1 1 4 14',
  interrogacion: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9 9.5a3 3 0 1 1 4.2 2.75C12.4 12.6 12 13.2 12 14M12 17v.01',
  copiar: 'M9 9h11v11H9zM5 15H4V4h11v1',
  compartir: 'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4',
  ver: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  editar: 'm4 20 1-5L16 4l4 4L9 19zM13 7l4 4',
  imprimir: 'M7 8V3h10v5M7 17H3V8h18v9h-4M7 14h10v7H7z',
  descargar: 'M12 3v12M7 10l5 5 5-5M4 20h16',
  abrir: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6',
  aviso: 'M12 3 2 21h20zM12 10v5M12 18v.01',
  candado: 'M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4M12 15v2',
  tiradeesta: 'M12 7.5C9 2.25 2.25 1.5 2.25 6.75s6.75 4.5 9.75.75zM12 7.5c3-5.25 9.75-6 9.75-.75s-6.75 4.5-9.75.75zM10.5 9l-3.75 6.75M13.5 9l3 9M17 18a2.25 2.25 0 1 0 0 4.5 2.25 2.25 0 0 0 0-4.5zM12 6.8a1.1 1.1 0 1 0 0 2.2 1.1 1.1 0 0 0 0-2.2z',
};

// Siluetas rellenas: los logos de img/logos, en un solo color.
const LOGOS = {
  steam: 'M11.979 0C5.678 0 .511 4.86.022 11.037l6.432 2.658c.545-.371 1.203-.59 1.912-.59.063 0 .125.004.188.006l2.861-4.142V8.91c0-2.495 2.028-4.524 4.524-4.524 2.494 0 4.524 2.031 4.524 4.527s-2.03 4.525-4.524 4.525h-.105l-4.076 2.911c0 .052.004.105.004.159 0 1.875-1.515 3.396-3.39 3.396-1.635 0-3.016-1.173-3.331-2.727L.436 15.27C1.862 20.307 6.486 24 11.979 24c6.627 0 11.999-5.373 11.999-12S18.605 0 11.979 0zM7.54 18.21l-1.473-.61c.262.543.714.999 1.314 1.25 1.297.539 2.793-.076 3.332-1.375.263-.63.264-1.319.005-1.949s-.75-1.121-1.377-1.383c-.624-.26-1.29-.249-1.878-.03l1.523.63c.956.4 1.409 1.5 1.009 2.455-.397.957-1.497 1.41-2.454 1.012H7.54zm11.415-9.303c0-1.662-1.353-3.015-3.015-3.015-1.665 0-3.015 1.353-3.015 3.015 0 1.665 1.35 3.015 3.015 3.015 1.663 0 3.015-1.35 3.015-3.015zm-5.273-.005c0-1.252 1.013-2.266 2.265-2.266 1.249 0 2.266 1.014 2.266 2.266 0 1.251-1.017 2.265-2.266 2.265-1.253 0-2.265-1.014-2.265-2.265z',
  xbox: 'M4.102 21.033C6.211 22.881 8.977 24 12 24c3.026 0 5.789-1.119 7.902-2.967 1.877-1.912-4.316-8.709-7.902-11.417-3.582 2.708-9.779 9.505-7.898 11.417zM15.262 6.627c2.5 2.961 7.484 10.313 6.076 12.912C23.002 17.48 24 14.861 24 12.004c0-3.34-1.365-6.362-3.57-8.536 0 0-.027-.022-.082-.042-.063-.022-.152-.045-.281-.045-.592 0-1.985.434-4.805 3.246zM3.654 3.426c-.057.02-.082.041-.086.042C1.365 5.642 0 8.664 0 12.004c0 2.854.998 5.473 2.661 7.533-1.401-2.605 3.579-9.951 6.08-12.91-2.82-2.813-4.216-3.245-4.806-3.245-.131 0-.223.021-.281.046zM12 3.551S9.055 1.828 6.755 1.746c-.903-.033-1.454.295-1.521.339C7.379.646 9.659 0 11.984 0H12c2.334 0 4.605.646 6.766 2.085-.068-.046-.615-.372-1.52-.339C14.946 1.828 12 3.545 12 3.545z',
  playstation: 'M8.985 2.596v17.548l3.915 1.261V6.688c0-.69.304-1.151.794-.991.636.181.76.814.76 1.505v5.876c2.441 1.193 4.362-.002 4.362-3.153 0-3.237-1.126-4.675-4.438-5.827-1.307-.448-3.728-1.186-5.393-1.502zM13.653 18.772l6.254-2.24c.71-.258.82-.625.246-.818-.586-.192-1.637-.139-2.35.12l-4.15 1.47v-2.325l.24-.085s1.2-.42 2.887-.615c1.687-.18 3.753.03 5.37.66 1.83.57 2.038 1.41 1.575 1.998-.465.585-1.602 1.005-1.602 1.005l-8.47 3.04zM1.807 18.6c-1.9-.545-2.214-1.668-1.352-2.32.801-.586 2.16-1.052 2.16-1.052l5.632-2.013v2.313L4.205 17c-.705.271-.825.632-.239.826.586.195 1.637.15 2.343-.12L8.247 17v2.074c-.12.03-.256.044-.39.073-1.939.331-4.005.195-6.05-.547z',
  nintendo: 'M11 1H7a6 6 0 0 0-6 6v10a6 6 0 0 0 6 6h4zM9 3v18H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zM6.5 6.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6zM13 1h4a6 6 0 0 1 6 6v10a6 6 0 0 1-6 6h-4zM17.5 12.2a2 2 0 1 0 0 4 2 2 0 0 0 0-4z',
};

export function crearIcono(nombre, clases = '') {
  const dibujo = ICONOS[nombre] ?? LOGOS[nombre];
  if (!dibujo) console.warn(`No existe el icono "${nombre}".`);

  const icono = document.createElementNS(ESPACIO_SVG, 'svg');
  icono.setAttribute('class', `icono ${clases}`.trim());
  icono.classList.toggle('icono-relleno', nombre in LOGOS);
  icono.setAttribute('viewBox', '0 0 24 24');
  icono.setAttribute('aria-hidden', 'true');

  const trazo = document.createElementNS(ESPACIO_SVG, 'path');
  trazo.setAttribute('d', dibujo ?? '');
  icono.append(trazo);
  return icono;
}

// Cambia cada <span data-icono="..."> de la página por su icono.
export function ponerIconos() {
  for (const hueco of document.querySelectorAll('[data-icono]')) {
    hueco.replaceWith(crearIcono(hueco.dataset.icono, hueco.className));
  }
}
