// Plataformas disponibles y colores de su tarjeta.
// Cada identificador (steam, xbox...) tiene su dibujo en img/fondos y su logo
// en img/logos, y viaja en los enlaces: si se cambia o se borra, los regalos
// ya enviados pasarán al diseño genérico.
//
// claro:  parte alta de la tarjeta y botón del formulario (texto blanco encima)
// color:  parte baja de la tarjeta
// oscuro: fondo de la página

const PLATAFORMAS = {
  steam: { nombre: 'Steam', claro: '#1f6f9f', color: '#1b3a5c', oscuro: '#0e1a2b' },
  xbox: { nombre: 'Xbox', claro: '#107c10', color: '#0b5a0b', oscuro: '#052e05' },
  playstation: { nombre: 'PlayStation', claro: '#0070d1', color: '#0048a8', oscuro: '#001d52' },
  nintendo: { nombre: 'Nintendo', claro: '#e60012', color: '#b0000e', oscuro: '#4a0006' },
};

// Diseño genérico, sin logo. Es el que sale por defecto.
export const OTRA = 'otra';
const GENERICA = { nombre: 'Genérica', claro: '#8b3fd1', color: '#5f2596', oscuro: '#2a0f47' };

export function listarPlataformas() {
  return [OTRA, ...Object.keys(PLATAFORMAS)].map(buscarPlataforma);
}

// Si no está en la lista, por ejemplo porque se escribió a mano, devuelve la genérica.
export function buscarPlataforma(id) {
  if (Object.hasOwn(PLATAFORMAS, id)) {
    return { id, ...PLATAFORMAS[id], fondo: `img/fondos/${id}.svg`, logo: `img/logos/${id}.svg` };
  }
  return { id: OTRA, ...GENERICA, fondo: `img/fondos/${OTRA}.svg`, logo: '' };
}

export function aplicarColores(elemento, { claro, color, oscuro }) {
  elemento.style.setProperty('--claro', claro);
  elemento.style.setProperty('--color', color);
  elemento.style.setProperty('--oscuro', oscuro);
}
