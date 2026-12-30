import { prepararCaja } from './caja.js';
import { leerRegalo } from './enlace.js';
import { iniciarFormulario } from './formulario.js';
import { ponerIconos } from './iconos.js';
import { prepararRevelado } from './revelado.js';
import { iniciarTarjeta, pintarTarjeta } from './tarjeta.js';

const ERRORES = {
  danado: 'El enlace está incompleto o dañado. Pide a quien te lo envió que lo copie entero y te lo mande otra vez.',
  desconocido: 'Este enlace tiene un formato que no reconocemos. Recarga la página y, si sigue igual, pide que te lo envíen otra vez.',
};

function mostrarVista(nombre) {
  document.body.dataset.vista = nombre;
  document.getElementById(`vista-${nombre}`).hidden = false;
}

ponerIconos();

const { estado, regalo } = leerRegalo(location.hash);

if (estado === 'vacio') {
  document.title = 'TiraDeEsta: Crea un regalo';
  iniciarFormulario();
  mostrarVista('formulario');
} else if (estado === 'correcto') {
  iniciarTarjeta(document.body);
  pintarTarjeta(regalo);
  mostrarVista('caja');
  prepararCaja(regalo, () => {
    mostrarVista('tarjeta');
    prepararRevelado(regalo);
  });
} else {
  document.title = 'TiraDeEsta: No se puede abrir el regalo';
  document.getElementById('mensaje-error').textContent = ERRORES[estado];
  mostrarVista('error');
}

// Si se pega otro enlace en la misma pestaña, solo cambia el fragmento
// y el navegador no recarga por su cuenta.
window.addEventListener('hashchange', () => location.reload());
