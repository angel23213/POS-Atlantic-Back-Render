// Categorías de clasificación física del almacén (Insumo.categoria).
// Distintas de Pago.categoria_gasto (que clasifica el GASTO contable, no el
// tipo de producto): un mismo pago de "Materia prima" puede incluir tanto
// Marisco como Verduras, así que necesitan taxonomías independientes.
const CATEGORIAS_INSUMO = [
  'Marisco',
  'Carnes',
  'Verduras y Frutas',
  'Abarrotes',
  'Cerveza',
  'Refrescos',
  'Desechables',
  'Limpieza'
];

module.exports = { CATEGORIAS_INSUMO };