// Saca todos los textos t("español", "English") del código a un CSV para revisar la traducción.
// Uso: node scripts/idioma/exportar.mjs > textos.csv
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import ts from "typescript";

const archivos = (dir) =>
  readdirSync(dir).flatMap((n) => {
    const ruta = join(dir, n);
    return statSync(ruta).isDirectory() ? archivos(ruta) : /\.tsx?$/.test(n) ? [ruta] : [];
  });

const celda = (v) => `"${v.replace(/"/g, '""')}"`;
const texto = (nodo, fuente) => (ts.isStringLiteralLike(nodo) ? nodo.text : nodo.getText(fuente));

const filas = [];
for (const ruta of ["app", "components", "lib"].flatMap(archivos)) {
  const fuente = ts.createSourceFile(ruta, readFileSync(ruta, "utf8"), ts.ScriptTarget.Latest, true, ruta.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const visitar = (nodo) => {
    // t(es, en), traductor(idioma)(es, en) y meta([titulo es, en], [descripción es, en])
    if (ts.isCallExpression(nodo)) {
      const quien = nodo.expression.getText(fuente);
      const pares = quien === "meta" ? nodo.arguments.filter(ts.isArrayLiteralExpression).map((a) => a.elements) : /^(t|tr)$|^traductor\(/.test(quien) && nodo.arguments.length === 2 ? [nodo.arguments] : [];
      for (const [es, en] of pares) if (es && en) filas.push([ruta, texto(es, fuente), texto(en, fuente)]);
    }
    ts.forEachChild(nodo, visitar);
  };
  visitar(fuente);
}
console.log(["Archivo,Español,English", ...filas.map((f) => f.map(celda).join(","))].join("\n"));
