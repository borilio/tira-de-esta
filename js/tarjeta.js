import { ENLACES_CANJE, SALTOS_MENSAJE } from './configuracion.js';
import { aplicarColores, buscarPlataforma, OTRA } from './plataformas.js';
import { buscarTema } from './temas.js';

const DURACION_AVISO = 2500;
const SIN_ANIMACIONES = matchMedia('(prefers-reduced-motion: reduce)').matches;

const elemento = (id) => document.getElementById(id);

// Elemento que hace de fondo y lleva los colores de la plataforma:
// la página entera en el regalo, o el recuadro de la vista previa.
let lienzo;
let urlImagen = '';
let avisoCopiado;

// Se llama una sola vez. Después, pintarTarjeta se puede repetir.
export function iniciarTarjeta(elementoLienzo) {
  lienzo = elementoLienzo;
  elemento('tarjeta-imagen').addEventListener('load', () => mostrarImagen(true));
  elemento('tarjeta-imagen').addEventListener('error', () => mostrarImagen(false));
  elemento('copiar-codigo').addEventListener('click', copiarCodigo);
}

export function pintarTarjeta(regalo) {
  ponerTexto('tarjeta-nombre', regalo.nombre);
  ponerTexto('tarjeta-mensaje', limitarSaltos(regalo.mensaje));
  ponerTexto('tarjeta-de', regalo.de ? `De parte de ${regalo.de}` : '');

  aplicarTema(regalo.tema, regalo.para);
  aplicarPlataforma(regalo.plataforma);
  ponerImagen(regalo.imagen, regalo.nombre);
  ponerContenido(regalo);
}

// Los datos vienen de la URL: se escriben siempre con textContent.
function ponerTexto(id, texto) {
  elemento(id).textContent = texto;
  elemento(id).hidden = !texto;
}

// Con muchos saltos de línea, la tarjeta sería larguísima aunque tuviera pocas letras.
function limitarSaltos(texto) {
  let saltos = 0;
  return texto.replace(/\n/g, () => (++saltos > SALTOS_MENSAJE ? ' ' : '\n'));
}

function aplicarTema(id, para) {
  const tema = buscarTema(id);
  ponerTexto('tarjeta-titulo', tema.titulo(para));

  // Solo se cambia si es otro: volver a ponerlo reiniciaría la animación.
  const adorno = SIN_ANIMACIONES ? tema.adorno : tema.adornoAnimado;
  if (elemento('tarjeta-adorno').getAttribute('src') !== adorno) elemento('tarjeta-adorno').src = adorno;

  elemento('tarjeta-pegatina').src = tema.pegatina;

  lienzo.dataset.tema = tema.id;
  lienzo.style.backgroundImage = `url("${tema.fondo}")`;
}

// Si no está en la lista, se muestra el nombre tal cual con el diseño genérico.
function aplicarPlataforma(texto) {
  const plataforma = buscarPlataforma(texto);
  const esOtra = plataforma.id === OTRA;

  aplicarColores(lienzo, plataforma);
  elemento('tarjeta-plataforma').textContent = esOtra ? texto || 'Tarjeta regalo' : plataforma.nombre;
  elemento('tarjeta-fondo').src = plataforma.fondo;
  elemento('tarjeta-logo').hidden = esOtra;
  if (!esOtra) elemento('tarjeta-logo').src = plataforma.logo;

  // Color de la barra del navegador en el móvil.
  if (lienzo === document.body) {
    document.querySelector('meta[name="theme-color"]').content = plataforma.oscuro;
  }
}

// Sin imagen, o si no carga, sale la pegatina del tema. Mientras carga se deja su
// hueco vacío, para que no salgan las dos seguidas.
function mostrarImagen(visible, cargando = false) {
  elemento('tarjeta-imagen').hidden = !visible;
  elemento('tarjeta-ambiente').hidden = !visible;
  elemento('tarjeta-pegatina').hidden = visible;
  elemento('tarjeta-pegatina').classList.toggle('esperando', cargando);
}

function ponerImagen(url, nombre) {
  const imagen = elemento('tarjeta-imagen');
  imagen.alt = nombre || 'Imagen del regalo';
  if (url === urlImagen) return;

  urlImagen = url;
  mostrarImagen(false, Boolean(url));

  // La misma imagen, desenfocada, tiñe la parte alta de la tarjeta.
  for (const img of [imagen, elemento('tarjeta-ambiente')]) {
    if (url) img.src = url;
    else img.removeAttribute('src');
  }
}

function ponerContenido({ codigo, canje: canjePropio, sinCanje, entrega, plataforma }) {
  const conCodigo = Boolean(codigo);
  // La dirección escrita al crear el regalo manda sobre la de la plataforma.
  const canje = sinCanje ? '' : canjePropio || ENLACES_CANJE[buscarPlataforma(plataforma).id];
  elemento('revelado-codigo').hidden = !conCodigo;
  elemento('revelado-entrega').hidden = conCodigo;
  elemento('tarjeta-codigo').textContent = codigo ?? '';
  elemento('tarjeta-entrega').textContent = entrega ?? '';
  elemento('estado-codigo').textContent = '';

  elemento('canjear').hidden = !canje;
  if (canje) elemento('canjear').href = canje;
  else elemento('canjear').removeAttribute('href');
  ponerTexto('destino-canje', canje ? `Canjear abre ${new URL(canje).hostname}` : '');
}

async function copiarCodigo() {
  const estado = elemento('estado-codigo');
  try {
    await navigator.clipboard.writeText(elemento('tarjeta-codigo').textContent);
    estado.textContent = 'Código copiado.';
    elemento('copiar-codigo').classList.add('copiado');
    clearTimeout(avisoCopiado);
    avisoCopiado = setTimeout(() => {
      estado.textContent = '';
      elemento('copiar-codigo').classList.remove('copiado');
    }, DURACION_AVISO);
  } catch {
    estado.textContent = 'No se ha podido copiar. Mantén pulsado el código para copiarlo a mano.';
  }
}
