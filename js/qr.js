// Dibuja un texto como código QR en un canvas.
// La librería solo se carga al necesitarla, para que quien abre un regalo no la descargue.

const PIXELES_MODULO = 8;
const MARGEN = 4; // Módulos en blanco alrededor: sin ellos, muchos lectores fallan

export async function dibujarQr(canvas, texto) {
  const { qrcode } = await import('./externo/qrcode.js');

  // Tamaño automático y corrección "L", la que da los cuadros más grandes.
  const qr = qrcode(0, 'L');
  qr.addData(texto);
  qr.make();

  const modulos = qr.getModuleCount();
  const lado = (modulos + MARGEN * 2) * PIXELES_MODULO;
  canvas.width = lado;
  canvas.height = lado;

  const lapiz = canvas.getContext('2d');
  lapiz.fillStyle = '#fff';
  lapiz.fillRect(0, 0, lado, lado);
  lapiz.fillStyle = '#000';
  for (let fila = 0; fila < modulos; fila++) {
    for (let columna = 0; columna < modulos; columna++) {
      if (!qr.isDark(fila, columna)) continue;
      lapiz.fillRect((columna + MARGEN) * PIXELES_MODULO, (fila + MARGEN) * PIXELES_MODULO, PIXELES_MODULO, PIXELES_MODULO);
    }
  }
}

export function descargarQr(canvas) {
  canvas.toBlob((imagen) => {
    const enlace = document.createElement('a');
    enlace.href = URL.createObjectURL(imagen);
    enlace.download = 'regalo-qr.png';
    enlace.click();
    setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
  });
}

// La clase hace que en el papel salga solo el QR (ver @media print en estilos.css).
export function imprimirQr() {
  document.body.classList.add('imprimiendo-qr');
  window.addEventListener('afterprint', () => document.body.classList.remove('imprimiendo-qr'), { once: true });
  window.print();
}
