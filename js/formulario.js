import { abrirBuscador, prepararBuscador } from './buscador.js';
import { AYUDAS, COMPARTIR, ENLACE_LARGO, ENLACES_CANJE, FECHA_ACTUALIZACION, IMAGEN_LARGA, NOMBRE_VERSION, TOPES, VERSION_WEB } from './configuracion.js';
import { codificarRegalo, limpiarUrl } from './enlace.js';
import { crearIcono } from './iconos.js';
import { aplicarColores, buscarPlataforma, listarPlataformas, OTRA } from './plataformas.js';
import { ponerBotonRellenar } from './pruebas.js';
import { descargarQr, dibujarQr, imprimirQr } from './qr.js';
import { iniciarTarjeta, pintarTarjeta } from './tarjeta.js';
import { listarTemas } from './temas.js';

const ESPERA_IMAGEN = 400;
const DURACION_AVISO = 2500;
const CERCA_DEL_TOPE = 0.8; // Parte del tope de un campo a partir de la que se avisa

// Lo que enseña la vista previa mientras falta el campo obligatorio.
const CODIGO_EJEMPLO = 'ABCD-1234-EFGH';
const ENTREGA_EJEMPLO = 'Aquí saldrá cómo le llegará.';

const ERROR_URL = 'El enlace no es válido. Tiene que empezar por https://';

// Campos que se comprueban al salir de cada paso. El último es el enlace.
const COMPROBAR = {
  1: [],
  2: ['imagen'],
  3: ['codigo', 'entrega', 'canje'],
  4: [],
};
const ULTIMO_PASO = 5;
let pasoActual = 1;
let pasoMaximo = 1; // El más avanzado al que se ha llegado
let imagenPrevia = '';
let avisoCopiado;
const propuestas = {}; // Último texto por defecto puesto en cada campo

const elemento = (id) => document.getElementById(id);
const valor = (campo) => elemento(`campo-${campo}`).value.trim();

export function iniciarFormulario() {
  const formulario = elemento('formulario');
  let temporizador;

  crearBotones();
  crearBotonesCampo();
  ponerTopes();
  prepararDialogos();
  prepararBuscador((url) => {
    // Sin llevar el foco al campo, que en el móvil abriría el teclado
    elemento('campo-imagen').value = url;
    elemento('campo-imagen').dispatchEvent(new Event('input', { bubbles: true }));
  });
  prepararPrevia();

  formulario.addEventListener('input', (evento) => {
    if (evento.target.name === 'tipo') actualizarTipo();
    if (evento.target.name === 'plataforma' || evento.target.id === 'campo-otra') actualizarPlataforma();
    if (evento.target.getAttribute('aria-invalid')) ponerError(evento.target, '');
    if (evento.target.id === 'campo-imagen') {
      clearTimeout(temporizador);
      temporizador = setTimeout(actualizarImagen, evento.target.value ? ESPERA_IMAGEN : 0);
    }
    medirImagen();
    medirTopes();
    actualizarBotonesCampo();
    pintarPrevia();
  });

  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    avanzarHasta(pasoActual + 1);
  });

  for (const boton of formulario.querySelectorAll('[data-atras]')) {
    boton.addEventListener('click', () => irAPaso(pasoActual - 1));
  }
  for (const boton of botonesStepper()) {
    boton.addEventListener('click', () => {
      const destino = Number(boton.dataset.paso);
      if (destino < pasoActual) irAPaso(destino);
      if (destino > pasoActual) avanzarHasta(destino);
    });
  }
  elemento('editar').addEventListener('click', () => irAPaso(1));
  elemento('copiar-enlace').addEventListener('click', copiarEnlace);
  elemento('compartir').hidden = !navigator.share;
  elemento('compartir').addEventListener('click', compartirEnlace);
  ponerBotonRellenar(() => {
    pasoMaximo = ULTIMO_PASO;
    if (pasoActual === ULTIMO_PASO) generarEnlace();
    actualizarStepper();
  });
  elemento('imprimir-qr').addEventListener('click', imprimirQr);
  elemento('descargar-qr').addEventListener('click', () => descargarQr(elemento('qr')));

  elemento('version').textContent = `v${VERSION_WEB} · ${NOMBRE_VERSION}`;
  elemento('fecha-version').textContent = FECHA_ACTUALIZACION;

  // Algunos navegadores conservan lo escrito al recargar.
  actualizarStepper();
  actualizarTipo();
  actualizarPlataforma();
  actualizarImagen();
  medirImagen();
  medirTopes();
  actualizarBotonesCampo();
  pintarPrevia();
}

function botonesStepper() {
  return elemento('stepper').querySelectorAll('button');
}

function actualizarStepper() {
  for (const boton of botonesStepper()) {
    const paso = Number(boton.dataset.paso);
    // En el último ya está todo hecho, también él
    const terminado = pasoActual === ULTIMO_PASO || (paso < pasoMaximo && paso !== pasoActual);

    boton.disabled = paso > pasoMaximo;
    boton.classList.toggle('terminado', terminado);
    boton.querySelector('.numero').textContent = terminado ? '✓' : paso;
    if (paso === pasoActual) boton.setAttribute('aria-current', 'step');
    else boton.removeAttribute('aria-current');
  }
}

// Lleva el foco al título para que los lectores de pantalla anuncien el paso.
function irAPaso(paso) {
  elemento(`paso-${pasoActual}`).hidden = true;
  elemento(`paso-${paso}`).hidden = false;
  pasoActual = paso;
  pasoMaximo = Math.max(pasoMaximo, paso);
  actualizarStepper();
  elemento(`titulo-paso-${paso}`).focus();
  window.scrollTo(0, 0);
}

// Comprueba los pasos anteriores al destino y se para en el primero que falle.
function avanzarHasta(destino) {
  for (let paso = 1; paso < destino; paso++) {
    const campoConError = comprobarPaso(paso);
    if (campoConError) {
      if (paso !== pasoActual) irAPaso(paso);
      campoConError.focus();
      return;
    }
  }
  if (destino === ULTIMO_PASO) generarEnlace();
  irAPaso(destino);
}

function esConCodigo() {
  return elemento('formulario').elements.tipo.value === 'codigo';
}

function actualizarTipo() {
  elemento('bloque-codigo').hidden = !esConCodigo();
  elemento('bloque-canje').hidden = !esConCodigo();
  elemento('bloque-entrega').hidden = esConCodigo();
}

function crearBotones() {
  for (const tema of listarTemas()) {
    const boton = crearBoton('tema', tema, tema.adorno);
    boton.style.backgroundImage = `url("${tema.fondo}")`;
  }
  for (const plataforma of listarPlataformas()) {
    aplicarColores(crearBoton('plataforma', plataforma, plataforma.logo), plataforma);
  }
}

// Cada botón es una opción de formulario normal. La primera sale marcada.
function crearBoton(grupo, { id, nombre }, dibujo) {
  const selector = elemento(`selector-${grupo}`);
  const boton = document.createElement('label');
  boton.className = `opcion ${grupo}`;

  const opcion = document.createElement('input');
  opcion.type = 'radio';
  opcion.name = grupo;
  opcion.value = id;
  opcion.checked = !selector.querySelector('input');
  boton.append(opcion);

  if (dibujo) {
    const imagen = document.createElement('img');
    imagen.src = dibujo;
    imagen.alt = '';
    boton.append(imagen);
  }

  const texto = document.createElement('span');
  texto.textContent = nombre;
  boton.append(texto);

  selector.append(boton);
  return boton;
}

// Añade a cada campo de texto una X que lo vacía. El de canje lleva además,
// en el mismo sitio y solo si está vacío, un botón para recuperar su dirección.
// La ayuda va aparte, solo en los campos que tienen texto en AYUDAS.
function crearBotonesCampo() {
  for (const campo of elemento('formulario').querySelectorAll('.campo input, .campo textarea')) {
    const caja = document.createElement('div');
    caja.className = 'con-boton';
    campo.replaceWith(caja);
    caja.append(campo, crearBotonCampo('borrar', `Borrar: ${textoEtiqueta(campo)}`, () => escribir(campo, '')));
  }

  const canje = elemento('campo-canje');
  canje.after(crearBotonCampo('restaurar', 'Restaurar la página de canje', () => {
    escribir(canje, ENLACES_CANJE[plataformaElegida()]);
  }));

  // Siempre a la vista, para poder buscar otra imagen sin borrar la que hay.
  elemento('campo-imagen').parentElement.append(crearBotonCampo('buscar', 'Buscar imagen', () => {
    abrirBuscador(valor('nombre'));
  }));

  for (const [id, ayuda] of Object.entries(AYUDAS)) {
    const titulo = textoEtiqueta(elemento(id));
    const caja = elemento(id).parentElement;
    caja.classList.add('con-ayuda');
    caja.append(crearBotonCampo('interrogacion', `Ayuda: ${titulo}`, () => abrirAyuda(titulo, ayuda)));
  }
}

// Pone a cada campo de texto su tope y, debajo, el hueco para avisar cuando queda poco.
// La imagen ya lleva su propio contador.
function ponerTopes() {
  const topes = { ...TOPES, otra: TOPES.plataforma, imagen: TOPES.direccion, canje: TOPES.direccion };

  for (const campo of elemento('formulario').querySelectorAll('.campo input, .campo textarea')) {
    campo.maxLength = topes[campo.id.replace('campo-', '')];
    if (campo.id === 'campo-imagen') continue;

    const contador = document.createElement('p');
    contador.className = 'ayuda contador tope';
    contador.setAttribute('role', 'status');
    campo.parentElement.after(contador);
  }
}

// La clase del botón es también el nombre de su icono.
function crearBotonCampo(clase, etiqueta, alPulsar) {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.className = `boton-campo ${clase}`;
  boton.title = etiqueta;
  boton.setAttribute('aria-label', etiqueta);
  boton.append(crearIcono(clase));
  boton.addEventListener('click', alPulsar);
  return boton;
}

// Avisa como si se hubiera escrito a mano, para que se actualice todo.
function escribir(campo, texto) {
  campo.value = texto;
  campo.dispatchEvent(new Event('input', { bubbles: true }));
  campo.focus();
}

function abrirAyuda(titulo, { texto, consejos = [] }) {
  elemento('titulo-ayuda').textContent = titulo;
  elemento('texto-ayuda').textContent = texto;
  elemento('consejos-ayuda').hidden = !consejos.length;
  elemento('consejos-ayuda').replaceChildren(...consejos.map((consejo) => {
    const punto = document.createElement('li');
    punto.textContent = consejo;
    return punto;
  }));
  elemento('dialogo-ayuda').showModal();
}

// Se cierran con su botón, con Escape o pulsando fuera, que es pulsar en el propio
// diálogo y no en lo que lleva dentro.
function prepararDialogos() {
  for (const dialogo of document.querySelectorAll('.dialogo')) {
    dialogo.querySelector('[data-cerrar]').addEventListener('click', () => dialogo.close());
    dialogo.addEventListener('click', (evento) => {
      if (evento.target === dialogo) dialogo.close();
    });
  }
}

// Texto de la etiqueta del campo, sin el "(opcional)".
function textoEtiqueta(campo) {
  return document.querySelector(`label[for="${campo.id}"]`).firstChild.textContent.trim();
}

function actualizarBotonesCampo() {
  for (const caja of elemento('formulario').querySelectorAll('.con-boton')) {
    const vacio = !caja.querySelector('input, textarea').value;
    caja.querySelector('.borrar').hidden = vacio;

    const restaurar = caja.querySelector('.restaurar');
    if (restaurar) restaurar.hidden = !vacio || !ENLACES_CANJE[plataformaElegida()];
  }
}

function plataformaElegida() {
  return elemento('formulario').elements.plataforma.value;
}

function actualizarPlataforma() {
  const id = plataformaElegida();
  elemento('bloque-otra').hidden = id !== OTRA;

  const nombre = id === OTRA ? valor('otra') : buscarPlataforma(id).nombre;
  proponer('entrega', nombre ? `Te llegará a tu cuenta de ${nombre} en breve.` : 'Te llegará en breve.');
  proponer('canje', ENLACES_CANJE[id] ?? '');
}

// Rellena un campo con un texto por defecto, sin pisar lo que se haya escrito a mano.
// Si se ha vaciado, solo se vuelve a rellenar cuando es obligatorio.
function proponer(nombreCampo, propuesta) {
  const campo = elemento(`campo-${nombreCampo}`);
  const intacto = campo.value === (propuestas[nombreCampo] ?? '');
  if (intacto || (campo.required && !campo.value)) campo.value = propuesta;
  propuestas[nombreCampo] = propuesta;
}

// La vista previa es la tarjeta real, colocada junto al formulario.
function prepararPrevia() {
  const hueco = elemento('hueco-previa');
  hueco.append(elemento('tarjeta'));
  iniciarTarjeta(hueco);

  elemento('ver-previa').addEventListener('click', () => {
    const sinAnimaciones = matchMedia('(prefers-reduced-motion: reduce)').matches;
    hueco.scrollIntoView({ behavior: sinAnimaciones ? 'auto' : 'smooth' });
  });

  const estado = elemento('estado-imagen');
  elemento('tarjeta-imagen').addEventListener('load', () => {
    estado.textContent = 'La imagen se ve bien.';
  });
  elemento('tarjeta-imagen').addEventListener('error', () => {
    estado.textContent = 'La imagen no carga. Prueba con otra o saldrá el dibujo del estilo.';
  });
}

function pintarPrevia() {
  const regalo = { ...leerFormulario(), imagen: imagenPrevia };
  if (esConCodigo()) regalo.codigo ||= CODIGO_EJEMPLO;
  else regalo.entrega ||= ENTREGA_EJEMPLO;
  pintarTarjeta(regalo);
}

// Avisa ya en este paso de que el enlace final puede salir largo.
function medirImagen() {
  const largo = valor('imagen').length;
  elemento('contador-imagen').textContent = largo ? `${largo} caracteres` : '';
  elemento('aviso-imagen').hidden = largo <= IMAGEN_LARGA;
}

// Al llegar al tope de un campo, el navegador corta lo que sobra sin decir nada.
function medirTopes() {
  for (const contador of elemento('formulario').querySelectorAll('.tope')) {
    const { value, maxLength } = contador.parentElement.querySelector('input, textarea');
    let aviso = '';
    if (value.length >= maxLength * CERCA_DEL_TOPE) aviso = `${value.length} de ${maxLength}`;
    if (value.length >= maxLength) aviso += '. No cabe más.';
    contador.textContent = aviso;
  }
}

function actualizarImagen() {
  const estado = elemento('estado-imagen');
  const texto = valor('imagen');
  const url = limpiarUrl(texto);
  if (url && url === imagenPrevia) return;

  if (url) estado.textContent = 'Cargando imagen...';
  else estado.textContent = texto ? ERROR_URL : 'Si no pones ninguna, sale el dibujo del estilo que has elegido.';

  imagenPrevia = url;
  pintarPrevia();
}

function ponerError(campo, mensaje) {
  elemento(campo.id.replace('campo-', 'error-')).textContent = mensaje;
  if (mensaje) campo.setAttribute('aria-invalid', 'true');
  else campo.removeAttribute('aria-invalid');
}

function buscarError(campo) {
  const texto = valor(campo);
  switch (campo) {
    case 'codigo':
      return esConCodigo() && !texto ? 'Escribe el código.' : '';
    case 'entrega':
      return !esConCodigo() && !texto ? 'Escribe un mensaje sobre la entrega.' : '';
    case 'canje':
      return esConCodigo() && texto && !limpiarUrl(texto) ? ERROR_URL : '';
    default:
      return texto && !limpiarUrl(texto) ? ERROR_URL : '';
  }
}

// Marca los errores del paso y devuelve el primer campo que falla, si lo hay.
function comprobarPaso(paso) {
  let primero;
  for (const campo of COMPROBAR[paso]) {
    const mensaje = buscarError(campo);
    ponerError(elemento(`campo-${campo}`), mensaje);
    if (mensaje) primero ??= elemento(`campo-${campo}`);
  }
  return primero;
}

function leerFormulario() {
  const regalo = {
    tema: elemento('formulario').elements.tema.value,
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
    // La dirección automática no se guarda: la tarjeta la toma de configuracion.js.
    const automatica = valor('canje') === ENLACES_CANJE[plataformaElegida()];
    regalo.canje = automatica ? '' : limpiarUrl(valor('canje'));
    if (!valor('canje')) regalo.sinCanje = '1';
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
  elemento('contador-enlace').textContent = `${enlace.href.length} caracteres`;
  elemento('aviso-largo').hidden = enlace.href.length <= ENLACE_LARGO;
  elemento('riesgo-enlace').textContent = esConCodigo() ? 'ver el código y canjear el regalo' : 'ver el regalo';
  elemento('estado-enlace').textContent = '';
  mostrarQr(enlace.href);
}

async function mostrarQr(enlace) {
  const ayuda = elemento('ayuda-qr');
  elemento('contenido-qr').hidden = true;

  if (enlace.length > ENLACE_LARGO) {
    ayuda.textContent = 'El enlace es demasiado largo para un QR que se lea bien. Acórtalo y aparecerá aquí.';
    return;
  }
  try {
    await dibujarQr(elemento('qr'), enlace);
    ayuda.textContent = 'Imprímelo o descárgalo para regalar en mano. Al escanearlo se abre el regalo.';
    elemento('contenido-qr').hidden = false;
  } catch {
    ayuda.textContent = 'No se ha podido crear el QR. Recarga la página e inténtalo otra vez.';
  }
}

// Abre el menú de compartir del propio dispositivo (WhatsApp, correo...), sin pasar por
// ninguna web. Los navegadores solo lo permiten con https o en localhost.
async function compartirEnlace() {
  try {
    await navigator.share({ ...COMPARTIR, url: elemento('enlace-generado').value });
  } catch (error) {
    // Cerrar el menú sin elegir nada no es un fallo
    if (error.name === 'AbortError') return;
    elemento('estado-enlace').textContent = 'No se ha podido abrir el menú de compartir. Copia el enlace.';
  }
}

async function copiarEnlace() {
  const campo = elemento('enlace-generado');
  const estado = elemento('estado-enlace');
  try {
    await navigator.clipboard.writeText(campo.value);
    estado.textContent = 'Enlace copiado.';
    elemento('copiar-enlace').classList.add('copiado');
    clearTimeout(avisoCopiado);
    avisoCopiado = setTimeout(() => {
      estado.textContent = '';
      elemento('copiar-enlace').classList.remove('copiado');
    }, DURACION_AVISO);
  } catch {
    campo.focus();
    campo.select();
    estado.textContent = 'No se ha podido copiar. El enlace está seleccionado: cópialo a mano.';
  }
}
