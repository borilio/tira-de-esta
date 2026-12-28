// Cómo se descubre el regalo. De momento, con un botón.
// Aquí irán el lazo y el rascado de la fase 2: la tarjeta solo necesita
// que, al terminar, "contenido" quede visible.

export function prepararRevelado(boton, contenido) {
  boton.addEventListener('click', () => {
    boton.hidden = true;
    contenido.hidden = false;
    contenido.focus();
  });
}
