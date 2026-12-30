// Buscador de imágenes. Pregunta a Wikipedia en inglés, que es gratis y no pide registro.
// Se conecta al abrirlo, si el regalo ya tiene nombre, o al pulsar su lupa.
// Su dirección tiene que estar permitida en _headers (connect-src).

const WIKIPEDIA = 'https://en.wikipedia.org/w/api.php';
const RESULTADOS = 24; // Páginas que se piden. Las que no tienen imagen no salen
const ANCHO = 600;
const ESPERA_MAXIMA = 10000;
const BUSCANDO = 'Buscando...'; // Con este mensaje sale también la barra de carga

const elemento = (id) => document.getElementById(id);

let nombreAnterior;
let ultimaBusqueda = 0;
let ponerImagen;

// alElegir recibe la dirección de la imagen.
export function prepararBuscador(alElegir) {
  ponerImagen = alElegir;

  elemento('formulario-buscador').addEventListener('submit', (evento) => {
    evento.preventDefault();
    buscar();
  });

  elemento('vaciar-buscador').addEventListener('click', () => {
    elemento('texto-buscador').value = '';
    elemento('texto-buscador').focus();
  });
}

// Busca el nombre del regalo sin tener que pulsar nada. Al volver a abrirlo sigue como
// estaba, salvo que el nombre haya cambiado.
export function abrirBuscador(nombre) {
  elemento('dialogo-buscador').showModal();
  if (nombre !== nombreAnterior) {
    nombreAnterior = nombre;
    elemento('texto-buscador').value = nombre;
    buscar();
  } else if (elemento('resultados-buscador').hasChildNodes()) {
    elemento('hallazgos').focus();
  }
}

async function buscar() {
  const texto = elemento('texto-buscador').value.trim();
  ultimaBusqueda += 1;
  const esta = ultimaBusqueda;

  // Al buscar, el foco pasa a los resultados, y así el teclado del móvil no los tapa
  elemento(texto ? 'hallazgos' : 'texto-buscador').focus();
  if (!texto) {
    mostrar('Escribe el nombre y pulsa la lupa.');
    return;
  }
  mostrar(BUSCANDO);

  let imagenes;
  try {
    imagenes = await pedirImagenes(texto);
  } catch {
    if (esta !== ultimaBusqueda) return;
    nombreAnterior = undefined; // Al volver a abrirlo lo intenta otra vez
    mostrar('Wikipedia no responde ahora mismo. Vuelve a intentarlo en breve.');
    return;
  }
  // Mientras llegaba la respuesta se ha buscado otra cosa
  if (esta !== ultimaBusqueda) return;

  if (imagenes.length) mostrar('Toca una para ponerla. Si no está, revisa cómo está escrito o prueba en inglés.', imagenes.map(crearMiniatura));
  else mostrar('No ha salido ninguna. Asegúrate de que el nombre está bien escrito y prueba de nuevo. Si sigue sin salir, búscalo en inglés.');
}

async function pedirImagenes(texto) {
  const datos = new URLSearchParams({
    action: 'query',
    generator: 'search',
    gsrsearch: texto,
    gsrlimit: RESULTADOS,
    gsrenablerewrites: 1, // Corrige algunas erratas
    prop: 'pageimages',
    piprop: 'thumbnail',
    pithumbsize: ANCHO,
    pilimit: RESULTADOS,
    pilicense: 'any',
    format: 'json',
    formatversion: 2,
    origin: '*',
  });
  const respuesta = await fetch(`${WIKIPEDIA}?${datos}`, { signal: AbortSignal.timeout(ESPERA_MAXIMA) });
  if (!respuesta.ok) throw new Error('Wikipedia no responde');

  const { error, query } = await respuesta.json();
  if (error) throw new Error(error.info);
  return (query?.pages ?? [])
    .filter((pagina) => pagina.thumbnail)
    .sort((a, b) => a.index - b.index)
    .map((pagina) => ({ titulo: pagina.title, url: acortar(pagina.thumbnail.source) }));
}

// Quita lo que va detrás del "?", que solo alarga el enlace del regalo.
function acortar(direccion) {
  const url = new URL(direccion);
  url.search = '';
  return url.href;
}

function crearMiniatura({ titulo, url }) {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = 'miniatura';
  boton.title = titulo; // Debajo puede salir cortado

  const imagen = document.createElement('img');
  imagen.alt = '';
  imagen.loading = 'lazy';
  imagen.referrerPolicy = 'no-referrer';
  imagen.addEventListener('error', () => boton.remove());
  imagen.src = url;

  const pie = document.createElement('span');
  pie.textContent = titulo;

  boton.append(imagen, pie);
  boton.addEventListener('click', () => {
    elemento('dialogo-buscador').close();
    ponerImagen(url);
  });
  return boton;
}

function mostrar(mensaje, miniaturas = []) {
  elemento('estado-buscador').textContent = mensaje;
  elemento('hallazgos').classList.toggle('buscando', mensaje === BUSCANDO);
  elemento('resultados-buscador').replaceChildren(...miniaturas);
}
