// TEMPORAL: botón "Rellenar" para probar sin escribir. Solo sale en local.
// Para quitarlo, borrar este archivo y las líneas de formulario.js que usan
// ponerBotonRellenar. Usar siempre códigos inventados.
import { ENLACES_CANJE } from './configuracion.js';

// Botones que se marcan
const OPCIONES = {
  tema: 'cumple',
  plataforma: 'steam',
  tipo: 'codigo',
};

// Campos de texto que se escriben
const TEXTOS = {
  nombre: 'Portal 2',
  imagen: 'https://cdn.cloudflare.steamstatic.com/steam/apps/620/library_600x900.jpg',
  codigo: 'ABCD-1234-EFGH',
  canje: ENLACES_CANJE.steam,
  para: 'Ana',
  de: 'Luis',
  mensaje: '¡Feliz cumpleaños! Espero que lo disfrutes tanto como yo. Cuando lo termines, me cuentas.',
};

const EN_LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);

export function ponerBotonRellenar(alTerminar) {
  if (!EN_LOCAL) return;

  const boton = document.createElement('button');
  boton.type = 'button';
  boton.textContent = 'Rellenar';
  boton.style.marginLeft = 'auto';
  boton.addEventListener('click', () => {
    rellenar();
    alTerminar();
  });
  document.querySelector('.banner').append(boton);
}

function rellenar() {
  const avisar = (campo) => campo.dispatchEvent(new Event('input', { bubbles: true }));

  for (const [nombre, valor] of Object.entries(OPCIONES)) {
    const opcion = document.querySelector(`input[name="${nombre}"][value="${valor}"]`);
    opcion.checked = true;
    avisar(opcion);
  }
  for (const [nombre, valor] of Object.entries(TEXTOS)) {
    const campo = document.getElementById(`campo-${nombre}`);
    campo.value = valor;
    avisar(campo);
  }
}
