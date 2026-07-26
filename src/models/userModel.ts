import db from "../db";

export interface User {
  id: number;
  nombre: string;
  email: string;
  password_hash: string;
  salario: number;
  created_at: string;
}

export function crearUsuario(
  nombre: string,
  email: string,
  passwordHash: string
): User {
  const stmt = db.prepare(
    `INSERT INTO users (nombre, email, password_hash) VALUES (?, ?, ?)`
  );
  const info = stmt.run(nombre, email, passwordHash);
  return buscarPorId(Number(info.lastInsertRowid))!;
}

export function buscarPorEmail(email: string): User | undefined {
  return db.prepare(`SELECT * FROM users WHERE email = ?`).get(email) as
    | User
    | undefined;
}

export function buscarPorId(id: number): User | undefined {
  return db.prepare(`SELECT * FROM users WHERE id = ?`).get(id) as
    | User
    | undefined;
}

export function actualizarSalario(id: number, salario: number): void {
  db.prepare(`UPDATE users SET salario = ? WHERE id = ?`).run(salario, id);
}
