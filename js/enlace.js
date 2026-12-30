// Convierte un regalo en el fragmento de la URL y al revés.
// Formato: #<versión>.<JSON en base64url>
// Si cambia el formato, se sube VERSION y se añade otro lector en LECTORES
// sin quitar los anteriores, para que los enlaces antiguos sigan funcionando.
import { TOPES } from './configuracion.js';

const VERSION = 1;

const LECTORES = {
  1: leerVersion1,
};

// Nombre de cada campo, su clave corta en el JSON y su longitud máxima.
const TEXTOS = {
  tema: { clave: 't', maximo: 20 },
  codigo: { clave: 'c', maximo: TOPES.codigo },
  entrega: { clave: 'e', maximo: TOPES.entrega },
  nombre: { clave: 'n', maximo: TOPES.nombre },
  plataforma: { clave: 'l', maximo: TOPES.plataforma },
  para: { clave: 'p', maximo: TOPES.para },
  de: { clave: 'd', maximo: TOPES.de },
  mensaje: { clave: 'm', maximo: TOPES.mensaje },
  sinCanje: { clave: 's', maximo: 1 }, // "1" si no se quiere el botón Canjear
};

const URLS = {
  imagen: 'i',
  canje: 'u',
};

// Devuelve la URL normalizada, o una cadena vacía si no es https o pasa del tope. Se mide
// ya normalizada, que es como viaja en el enlace: los acentos la alargan.
export function limpiarUrl(texto) {
  try {
    const { protocol, href } = new URL(texto);
    return protocol === 'https:' && href.length <= TOPES.direccion ? href : '';
  } catch {
    return '';
  }
}

export function codificarRegalo(regalo) {
  const datos = {};
  const claves = { ...URLS };
  for (const [campo, { clave }] of Object.entries(TEXTOS)) claves[campo] = clave;

  for (const [campo, clave] of Object.entries(claves)) {
    if (regalo[campo]) datos[clave] = regalo[campo];
  }
  return `${VERSION}.${aBase64Url(JSON.stringify(datos))}`;
}

// Devuelve { estado, regalo }. El estado puede ser:
// "vacio" (sin datos), "correcto", "danado" o "desconocido" (versión no admitida).
export function leerRegalo(fragmento) {
  const texto = fragmento.replace(/^#/, '');
  if (!texto) return { estado: 'vacio' };

  const partes = /^(\d+)\.([A-Za-z0-9_-]+)$/.exec(texto);
  if (!partes) return { estado: 'danado' };

  const lector = LECTORES[partes[1]];
  if (!lector) return { estado: 'desconocido' };

  try {
    return { estado: 'correcto', regalo: lector(partes[2]) };
  } catch {
    return { estado: 'danado' };
  }
}

function leerVersion1(contenido) {
  const datos = JSON.parse(desdeBase64Url(contenido));
  if (datos === null || typeof datos !== 'object') throw new Error('Formato no válido');

  const regalo = {};
  for (const [campo, { clave, maximo }] of Object.entries(TEXTOS)) {
    const valor = datos[clave] ?? '';
    if (typeof valor !== 'string' || valor.length > maximo) throw new Error('Campo no válido');
    regalo[campo] = valor;
  }
  for (const [campo, clave] of Object.entries(URLS)) {
    regalo[campo] = typeof datos[clave] === 'string' ? limpiarUrl(datos[clave]) : '';
  }

  // Un regalo lleva un código o la explicación de cómo se entrega.
  if (!regalo.codigo && !regalo.entrega) throw new Error('Falta el contenido');
  return regalo;
}

function aBase64Url(texto) {
  let binario = '';
  for (const byte of new TextEncoder().encode(texto)) binario += String.fromCharCode(byte);
  return btoa(binario).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function desdeBase64Url(texto) {
  const binario = atob(texto.replaceAll('-', '+').replaceAll('_', '/'));
  const bytes = Uint8Array.from(binario, (caracter) => caracter.charCodeAt(0));
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
}
