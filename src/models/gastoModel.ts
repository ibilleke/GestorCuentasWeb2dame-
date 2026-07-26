import db from "../db";

export interface Gasto {
  id: number;
  user_id: number;
  descripcion: string;
  monto: number;
  categoria: string;
  fecha: string;
  created_at: string;
}

export function listarPorUsuario(userId: number): Gasto[] {
  return db
    .prepare(
      `SELECT * FROM gastos WHERE user_id = ? ORDER BY fecha DESC, id DESC`
    )
    .all(userId) as unknown as Gasto[];
}

export function buscarPorId(id: number, userId: number): Gasto | undefined {
  return db
    .prepare(`SELECT * FROM gastos WHERE id = ? AND user_id = ?`)
    .get(id, userId) as Gasto | undefined;
}

export function crearGasto(
  userId: number,
  descripcion: string,
  monto: number,
  categoria: string,
  fecha: string
): Gasto {
  const info = db
    .prepare(
      `INSERT INTO gastos (user_id, descripcion, monto, categoria, fecha)
       VALUES (?, ?, ?, ?, ?)`
    )
    .run(userId, descripcion, monto, categoria, fecha);
  return buscarPorId(Number(info.lastInsertRowid), userId)!;
}

export function actualizarGasto(
  id: number,
  userId: number,
  descripcion: string,
  monto: number,
  categoria: string,
  fecha: string
): boolean {
  const info = db
    .prepare(
      `UPDATE gastos
       SET descripcion = ?, monto = ?, categoria = ?, fecha = ?
       WHERE id = ? AND user_id = ?`
    )
    .run(descripcion, monto, categoria, fecha, id, userId);
  return info.changes > 0;
}

export function eliminarGasto(id: number, userId: number): boolean {
  const info = db
    .prepare(`DELETE FROM gastos WHERE id = ? AND user_id = ?`)
    .run(id, userId);
  return info.changes > 0;
}

export function totalGastado(userId: number): number {
  const row = db
    .prepare(`SELECT COALESCE(SUM(monto), 0) AS total FROM gastos WHERE user_id = ?`)
    .get(userId) as { total: number };
  return row.total;
}
