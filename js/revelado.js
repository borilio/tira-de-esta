// Cómo se descubre el regalo al abrir un enlace. De momento, con un botón.
// Aquí irán la cinta y el rascado de la fase 2. La tarjeta se pinta entera
// en tarjeta.js: este archivo solo la tapa y la destapa.

export function prepararRevelado({ codigo }) {
  const boton = document.getElementById('descubrir');
  const contenido = document.getElementById('revelado');

  boton.textContent = codigo ? 'Descubrir código' : 'Descubrir regalo';
  boton.hidden = false;
  contenido.hidden = true;

  boton.addEventListener('click', () => {
    boton.hidden = true;
    contenido.hidden = false;
    contenido.classList.add('revelado');
    contenido.focus();
  });
}
