import { prepararRevelado } from './revelado.js';

const elemento = (id) => document.getElementById(id);

// Los datos vienen de la URL: se escriben siempre con textContent.
function ponerTexto(id, texto) {
  elemento(id).textContent = texto;
  elemento(id).hidden = !texto;
}

export function mostrarTarjeta(regalo) {
  ponerTexto('tarjeta-titulo', regalo.para ? `${regalo.para}, tienes un regalo` : 'Tienes un regalo');
  ponerTexto('tarjeta-nombre', regalo.nombre);
  ponerTexto('tarjeta-plataforma', regalo.plataforma);
  ponerTexto('tarjeta-mensaje', regalo.mensaje);
  ponerTexto('tarjeta-de', regalo.de ? `De parte de ${regalo.de}` : '');

  if (regalo.imagen) cargarImagen(regalo.imagen, regalo.nombre);

  if (regalo.codigo) prepararCodigo(regalo);
  else prepararEntrega(regalo);

  prepararRevelado(elemento('descubrir'), elemento('revelado'));
}

// El diseño genérico se queda puesto hasta que la imagen carga.
function cargarImagen(url, nombre) {
  const imagen = elemento('tarjeta-imagen');
  imagen.alt = nombre || 'Imagen del regalo';
  imagen.addEventListener('load', () => {
    imagen.hidden = false;
    elemento('portada-generica').hidden = true;
  });
  imagen.src = url;
}

function prepararCodigo({ codigo, canje }) {
  elemento('revelado-codigo').hidden = false;
  elemento('tarjeta-codigo').textContent = codigo;
  elemento('copiar-codigo').addEventListener('click', () => copiarCodigo(codigo));

  if (canje) {
    elemento('canjear').href = canje;
    elemento('canjear').hidden = false;
    ponerTexto('destino-canje', `Canjear abre ${new URL(canje).hostname}`);
  }
}

function prepararEntrega({ entrega }) {
  elemento('descubrir').textContent = 'Descubrir regalo';
  elemento('revelado-entrega').hidden = false;
  elemento('tarjeta-entrega').textContent = entrega;
}

async function copiarCodigo(codigo) {
  const estado = elemento('estado-codigo');
  try {
    await navigator.clipboard.writeText(codigo);
    estado.textContent = 'Código copiado.';
  } catch {
    estado.textContent = 'No se ha podido copiar. Mantén pulsado el código para copiarlo a mano.';
  }
}
