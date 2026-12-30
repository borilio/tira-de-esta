// Un guion es una lista de momentos, en milisegundos, con lo que vale cada dato en cada
// uno. Con guiones se mueven "Hazlo por mí" y la mano que enseña el gesto.

// Lo que vale cada dato en un momento cualquiera, con arranques y paradas suaves.
export function leerGuion(guion, tiempo) {
  const siguiente = guion.findIndex(({ momento }) => momento > tiempo);
  if (siguiente === -1) return guion.at(-1);
  const a = guion[siguiente - 1];
  const b = guion[siguiente];
  const parte = (tiempo - a.momento) / (b.momento - a.momento);
  const suave = parte ** 2 * (3 - 2 * parte);
  return Object.fromEntries(Object.keys(a).map((dato) => [dato, a[dato] + (b[dato] - a[dato]) * suave]));
}
