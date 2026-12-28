import { FECHA_ACTUALIZACION, NOMBRE_VERSION, VERSION_WEB } from './configuracion.js';
import { codificarRegalo, limpiarUrl } from './enlace.js';

const ESPERA_IMAGEN = 400;
const ERROR_URL = 'El enlace no es válido. Tiene que empezar por https://';

const elemento = (id) => document.getElementById(id);
const valor = (campo) => elemento(`campo-${campo}`).value.trim();

export function iniciarFormulario() {
  const formulario = elemento('formulario');
  let temporizador;

  formulario.addEventListener('input', (evento) => {
    // El enlace generado deja de corresponder con lo que hay escrito.
    elemento('resultado').hidden = true;

    if (evento.target.name === 'tipo') actualizarTipo();
    if (evento.target.getAttribute('aria-invalid')) ponerError(evento.target, '');
    if (evento.target.id === 'campo-imagen') {
      clearTimeout(temporizador);
      temporizador = setTimeout(actualizarPrevia, ESPERA_IMAGEN);
    }
  });

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    generarEnlace();
  });

  elemento('copiar-enlace').addEventListener('click', copiarEnlace);

  elemento('pie').textContent = `Versión ${VERSION_WEB} (${NOMBRE_VERSION}), actualizada el ${FECHA_ACTUALIZACION}`;

  // Algunos navegadores conservan lo escrito al recargar.
  actualizarTipo();
  actualizarPrevia();
}

function esConCodigo() {
  return elemento('formulario').elements.tipo.value === 'codigo';
}

function actualizarTipo() {
  elemento('bloque-codigo').hidden = !esConCodigo();
  elemento('bloque-entrega').hidden = esConCodigo();
}

function actualizarPrevia() {
  const imagen = elemento('previa-imagen');
  const estado = elemento('estado-imagen');
  const texto = valor('imagen');
  const url = limpiarUrl(texto);

  imagen.hidden = true;
  imagen.onload = null;
  imagen.onerror = null;
  imagen.removeAttribute('src');

  if (!texto) {
    estado.textContent = 'Si no pones ninguna, se mostrará un diseño de regalo.';
    return;
  }
  if (!url) {
    estado.textContent = ERROR_URL;
    return;
  }

  estado.textContent = 'Cargando imagen...';
  imagen.onload = () => {
    imagen.hidden = false;
    estado.textContent = 'La imagen se ve bien.';
  };
  imagen.onerror = () => {
    estado.textContent = 'La imagen no carga. Prueba con otra o se mostrará un diseño de regalo.';
  };
  imagen.src = url;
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

function generarEnlace() {
  const campoConError = validar();
  if (campoConError) {
    campoConError.focus();
    return;
  }

  const regalo = {
    nombre: valor('nombre'),
    plataforma: valor('plataforma'),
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

  const enlace = new URL(location.pathname, location.origin);
  enlace.hash = codificarRegalo(regalo);

  elemento('enlace-generado').value = enlace.href;
  elemento('previsualizar').href = enlace.href;
  elemento('estado-enlace').textContent = '';
  elemento('resultado').hidden = false;
  elemento('resultado').focus();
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
