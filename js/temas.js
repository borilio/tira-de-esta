// Temas disponibles. Decoran el borde superior de la tarjeta y el fondo de la
// página, y ponen el título. Los colores los pone la plataforma.
// Cada identificador tiene cuatro dibujos en img/temas (adorno, el mismo adorno
// animado, fondo y la pegatina que sale si el regalo no lleva imagen) y viaja en
// los enlaces: si se cambia o se borra, los regalos ya enviados saldrán con el
// tema "Regalo".

const TEMAS = {
  regalo: { nombre: 'Regalo', titulo: (para) => (para ? `${para}, tienes un regalo` : 'Tienes un regalo') },
  navidad: { nombre: 'Navidad', titulo: (para) => (para ? `Feliz Navidad, ${para}` : 'Feliz Navidad') },
  cumple: { nombre: 'Cumpleaños', titulo: (para) => (para ? `Feliz cumpleaños, ${para}` : 'Feliz cumpleaños') },
  invisible: { nombre: 'Amigo invisible', titulo: (para) => (para ? `${para}, soy tu amigo invisible` : 'Soy tu amigo invisible') },
};

const TEMA_INICIAL = 'regalo';

export function listarTemas() {
  return Object.keys(TEMAS).map(buscarTema);
}

export function buscarTema(texto) {
  const id = Object.hasOwn(TEMAS, texto) ? texto : TEMA_INICIAL;
  return {
    id,
    ...TEMAS[id],
    adorno: `img/temas/${id}-adorno.svg`,
    adornoAnimado: `img/temas/${id}-adorno-animado.svg`,
    fondo: `img/temas/${id}-fondo.svg`,
    pegatina: `img/temas/${id}-pegatina.svg`,
  };
}
