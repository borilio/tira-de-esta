import { FECHA_ACTUALIZACION, NOMBRE_VERSION, VERSION_WEB } from './configuracion.js';
import { codificarRegalo, limpiarUrl } from './enlace.js';
import { aplicarColores, listarPlataformas, OTRA } from './plataformas.js';
import { iniciarTarjeta, pintarTarjeta } from './tarjeta.js';

const ESPERA_IMAGEN = 400;

// Lo que enseña la vista previa mientras falta el campo obligatorio.
const CODIGO_EJEMPLO = 'ABCD-1234-EFGH';
const ENTREGA_EJEMPLO = 'Aquí saldrá cómo le llegará.';

const ERROR_URL = 'El enlace no es válido. Tiene que empezar por https://';

// El paso 3 es el enlace ya generado.
const PASOS = [1, 2, 3];
let pasoActual = 1;
let imagenPrevia = '';

const elemento = (id) => document.getElementById(id);
const valor = (campo) => elemento(`campo-${campo}`).value.trim();

export function iniciarFormulario() {
  const formulario = elemento('formulario');
  let temporizador;

  crearBotonesPlataforma();
  prepararPrevia();

  formulario.addEventListener('input', (evento) => {
    if (evento.target.name === 'tipo') actualizarTipo();
    if (evento.target.name === 'plataforma') actualizarPlataforma();
    if (evento.target.getAttribute('aria-invalid')) ponerError(evento.target, '');
    if (evento.target.id === 'campo-imagen') {
      clearTimeout(temporizador);
      temporizador = setTimeout(actualizarImagen, ESPERA_IMAGEN);
    }
    pintarPrevia();
  });

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    if (pasoActual === 1) terminarPaso1();
    else generarEnlace();
  });

  elemento('atras').addEventListener('click', () => irAPaso(1));
  elemento('editar').addEventListener('click', () => irAPaso(1));
  elemento('copiar-enlace').addEventListener('click', copiarEnlace);

  elemento('pie').textContent = `Versión ${VERSION_WEB} (${NOMBRE_VERSION}), actualizada el ${FECHA_ACTUALIZACION}`;

  // Algunos navegadores conservan lo escrito al recargar.
  actualizarTipo();
  actualizarPlataforma();
  actualizarImagen();
  pintarPrevia();
}

// Lleva el foco al título para que los lectores de pantalla anuncien el paso.
function irAPaso(paso) {
  pasoActual = paso;
  for (const numero of PASOS) elemento(`paso-${numero}`).hidden = numero !== paso;
  elemento(`titulo-paso-${paso}`).focus();
  window.scrollTo(0, 0);
}

function esConCodigo() {
  return elemento('formulario').elements.tipo.value === 'codigo';
}

function actualizarTipo() {
  elemento('bloque-codigo').hidden = !esConCodigo();
  elemento('bloque-canje').hidden = !esConCodigo();
  elemento('bloque-entrega').hidden = esConCodigo();
}

function crearBotonesPlataforma() {
  for (const plataforma of listarPlataformas()) {
    const boton = document.createElement('label');
    boton.className = 'plataforma';
    aplicarColores(boton, plataforma);

    const opcion = document.createElement('input');
    opcion.type = 'radio';
    opcion.name = 'plataforma';
    opcion.value = plataforma.id;
    boton.append(opcion);

    if (plataforma.logo) {
      const logo = document.createElement('img');
      logo.src = plataforma.logo;
      logo.alt = '';
      boton.append(logo);
    }

    const nombre = document.createElement('span');
    nombre.textContent = plataforma.nombre;
    boton.append(nombre);

    elemento('selector-plataforma').append(boton);
  }
  elemento('selector-plataforma').querySelector('input').checked = true;
}

function plataformaElegida() {
  return elemento('formulario').elements.plataforma.value;
}

function actualizarPlataforma() {
  elemento('bloque-otra').hidden = plataformaElegida() !== OTRA;
}

// La vista previa es la tarjeta real, colocada junto al formulario.
function prepararPrevia() {
  const hueco = elemento('hueco-previa');
  hueco.append(elemento('tarjeta'));
  iniciarTarjeta(hueco);

  const estado = elemento('estado-imagen');
  elemento('tarjeta-imagen').addEventListener('load', () => {
    estado.textContent = 'La imagen se ve bien.';
  });
  elemento('tarjeta-imagen').addEventListener('error', () => {
    estado.textContent = 'La imagen no carga. Prueba con otra o se mostrará un diseño de regalo.';
  });
}

function pintarPrevia() {
  const regalo = { ...leerFormulario(), imagen: imagenPrevia };
  if (esConCodigo()) regalo.codigo ||= CODIGO_EJEMPLO;
  else regalo.entrega ||= ENTREGA_EJEMPLO;
  pintarTarjeta(regalo);
}

function actualizarImagen() {
  const estado = elemento('estado-imagen');
  const texto = valor('imagen');
  const url = limpiarUrl(texto);
  if (url && url === imagenPrevia) return;

  if (url) estado.textContent = 'Cargando imagen...';
  else estado.textContent = texto ? ERROR_URL : 'Si no pones ninguna, se mostrará un diseño de regalo.';

  imagenPrevia = url;
  pintarPrevia();
}

function ponerError(campo, mensaje) {
  elemento(campo.id.replace('campo-', 'error-')).textContent = mensaje;
  if (mensaje) campo.setAttribute('aria-invalid', 'true');
  else campo.removeAttribute('aria-invalid');
}

// Marca los errores y devuelve el primer campo que falla, si lo hay.
function validar() {
  const obligatorio = esConCodigo() ? 'codigo' : 'entrega';
  const mensajes = { codigo: '', entrega: '', canje: '', imagen: '' };

  if (!valor(obligatorio)) {
    mensajes[obligatorio] = esConCodigo() ? 'Escribe el código.' : 'Explica cómo le llegará el regalo.';
  }
  if (esConCodigo() && valor('canje') && !limpiarUrl(valor('canje'))) mensajes.canje = ERROR_URL;
  if (valor('imagen') && !limpiarUrl(valor('imagen'))) mensajes.imagen = ERROR_URL;

  for (const [campo, mensaje] of Object.entries(mensajes)) ponerError(elemento(`campo-${campo}`), mensaje);
  return elemento('formulario').querySelector('[aria-invalid]');
}

function terminarPaso1() {
  const campoConError = validar();
  if (!campoConError) {
    irAPaso(2);
    return;
  }

  // Si el error está en "Más opciones", hay que abrirlo para que se vea.
  const desplegable = campoConError.closest('details');
  if (desplegable) desplegable.open = true;
  campoConError.focus();
}

function leerFormulario() {
  const regalo = {
    nombre: valor('nombre'),
    // Identificador de la lista, o el nombre escrito a mano.
    plataforma: plataformaElegida() === OTRA ? valor('otra') : plataformaElegida(),
    imagen: limpiarUrl(valor('imagen')),
    para: valor('para'),
    de: valor('de'),
    mensaje: valor('mensaje'),
  };
  if (esConCodigo()) {
    regalo.codigo = valor('codigo');
    regalo.canje = limpiarUrl(valor('canje'));
  } else {
    regalo.entrega = valor('entrega');
  }
  return regalo;
}

function generarEnlace() {
  const enlace = new URL(location.pathname, location.origin);
  enlace.hash = codificarRegalo(leerFormulario());

  elemento('enlace-generado').value = enlace.href;
  elemento('previsualizar').href = enlace.href;
  elemento('estado-enlace').textContent = '';
  irAPaso(3);
}

async function copiarEnlace() {
  const campo = elemento('enlace-generado');
  const estado = elemento('estado-enlace');
  try {
    await navigator.clipboard.writeText(campo.value);
    estado.textContent = 'Enlace copiado.';
  } catch {
    campo.focus();
    campo.select();
    estado.textContent = 'No se ha podido copiar. El enlace está seleccionado: cópialo a mano.';
  }
}
