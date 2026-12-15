import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DbService } from '../db.service';
import { nuevoId } from '../common/utils';
import { CategoriaDto, ProductoDto } from './catalogo.dto';

const SEL_PROD = 'SELECT p.* FROM productos p';

const aProducto = (r: any) => ({
  id: r.id, nombre: r.nombre, categoria: r.categoria_id, precio: r.precio, pres: r.pres,
  desc: r.descripcion || '', alergenos: r.alergenos ? String(r.alergenos).split(',').map((x: string) => x.trim()).filter(Boolean) : [],
  img: r.imagen || '', galeria: r.imagen ? [r.imagen] : [], stock: r.stock, destacado: r.destacado, masVendido: r.mas_vendido,
  nuevo: r.nuevo, descuento: 0, ventas: r.ventas, activo: r.activo, eliminado: r.eliminado,
});
const aCategoria = (r: any) => ({ id: r.id, nombre: r.nombre, icono: r.icono || '🍰', activo: r.activo, eliminado: r.eliminado });

@Injectable()
export class CatalogoService {
  constructor(private db: DbService) {}

  // ===================== PRODUCTOS =====================
  /** Agrega a cada producto sus presentaciones: [{ n: nombre, p: precio }] en orden de creación. */
  private async conPresentaciones(filas: any[]) {
    if (!filas.length) return [];
    const pres = await this.db.query<any>(
      `SELECT producto_id, nombre, precio FROM producto_presentaciones WHERE producto_id = ANY(?) ORDER BY id`,
      [filas.map(f => f.id)],
    );
    const por = new Map<string, { n: string; p: number }[]>();
    for (const x of pres) {
      if (!por.has(x.producto_id)) por.set(x.producto_id, []);
      por.get(x.producto_id)!.push({ n: x.nombre, p: x.precio });
    }
    return filas.map(f => aProducto({ ...f, pres: por.get(f.id) || [] }));
  }

  async productos(todos: boolean) {
    const filtro = todos ? '' : 'WHERE p.activo = TRUE AND p.eliminado = FALSE';
    return this.conPresentaciones(await this.db.query(`${SEL_PROD} ${filtro} ORDER BY p.id`));
  }

  async producto(id: string) {
    const r = await this.db.one(`${SEL_PROD} WHERE p.id = ?`, [id]);
    if (!r) throw new NotFoundException('El producto no existe.');
    return (await this.conPresentaciones([r]))[0];
  }

  private async validarCategoria(id: string) {
    if (!(await this.db.one('SELECT 1 FROM categorias WHERE id = ? AND eliminado = FALSE', [id])))
      throw new BadRequestException('La categoría seleccionada no existe.');
  }

  private presentaciones(d: ProductoDto) {
    const nombres = d.pres.map(x => x.n.trim().toLowerCase());
    if (new Set(nombres).size !== nombres.length) throw new BadRequestException('Hay presentaciones con el mismo nombre.');
  }

  async crearProducto(d: ProductoDto) {
    await this.validarCategoria(d.categoria);
    this.presentaciones(d);
    const id = nuevoId('p');
    await this.db.tx(async c => {
      await c.query(
        `INSERT INTO productos (id, nombre, categoria_id, precio, descripcion, alergenos, imagen, stock, destacado, mas_vendido, nuevo, ventas, activo, eliminado)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,0,TRUE,FALSE)`,
        [id, d.nombre.trim(), d.categoria, d.pres[0].p, d.desc || '', (d.alergenos || []).join(', '), d.img || '', d.stock, !!d.destacado, !!d.masVendido, d.nuevo ?? true],
      );
      for (const p of d.pres)
        await c.query('INSERT INTO producto_presentaciones (producto_id, nombre, precio) VALUES (?,?,?)', [id, p.n.trim(), p.p]);
    });
    return this.producto(id);
  }

  async actualizarProducto(id: string, d: ProductoDto) {
    await this.producto(id);
    await this.validarCategoria(d.categoria);
    this.presentaciones(d);
    await this.db.tx(async c => {
      await c.query(
        `UPDATE productos SET nombre=?, categoria_id=?, precio=?, descripcion=?, alergenos=?, imagen=?, stock=?,
                destacado=?, mas_vendido=?, nuevo=? WHERE id=?`,
        [d.nombre.trim(), d.categoria, d.pres[0].p, d.desc || '', (d.alergenos || []).join(', '), d.img || '', d.stock, !!d.destacado, !!d.masVendido, !!d.nuevo, id],
      );
      await c.query('DELETE FROM producto_presentaciones WHERE producto_id = ?', [id]);
      for (const p of d.pres)
        await c.query('INSERT INTO producto_presentaciones (producto_id, nombre, precio) VALUES (?,?,?)', [id, p.n.trim(), p.p]);
    });
    return this.producto(id);
  }

  async estadoProducto(id: string, activo: boolean) {
    await this.producto(id);
    await this.db.query('UPDATE productos SET activo = ? WHERE id = ?', [activo, id]);
    return this.producto(id);
  }

  /** Eliminación LÓGICA: el registro pasa a la papelera, no se borra de la base. */
  async eliminarProducto(id: string) {
    await this.producto(id);
    await this.db.query('UPDATE productos SET eliminado = TRUE WHERE id = ?', [id]);
    return { ok: true, id, eliminado: true };
  }

  async restaurarProducto(id: string) {
    await this.producto(id);
    await this.db.query('UPDATE productos SET eliminado = FALSE, activo = TRUE WHERE id = ?', [id]);
    return this.producto(id);
  }

  // ===================== CATEGORÍAS =====================
  async categorias(todos: boolean) {
    const filtro = todos ? '' : 'WHERE activo = TRUE AND eliminado = FALSE';
    return (await this.db.query(`SELECT * FROM categorias ${filtro} ORDER BY nombre`)).map(aCategoria);
  }

  async categoria(id: string) {
    const r = await this.db.one('SELECT * FROM categorias WHERE id = ?', [id]);
    if (!r) throw new NotFoundException('La categoría no existe.');
    return aCategoria(r);
  }

  private async nombreLibre(nombre: string, id?: string) {
    if (await this.db.one('SELECT 1 FROM categorias WHERE LOWER(nombre) = LOWER(?) AND id <> ?', [nombre.trim(), id || '']))
      throw new BadRequestException('Ya existe una categoría con ese nombre.');
  }

  async crearCategoria(d: CategoriaDto) {
    await this.nombreLibre(d.nombre);
    const id = nuevoId('cat');
    await this.db.query('INSERT INTO categorias (id, nombre, icono, activo, eliminado) VALUES (?,?,?,TRUE,FALSE)', [id, d.nombre.trim(), d.icono || '🍰']);
    return this.categoria(id);
  }

  async actualizarCategoria(id: string, d: CategoriaDto) {
    await this.categoria(id);
    await this.nombreLibre(d.nombre, id);
    await this.db.query('UPDATE categorias SET nombre = ?, icono = ? WHERE id = ?', [d.nombre.trim(), d.icono || '🍰', id]);
    return this.categoria(id);
  }

  async estadoCategoria(id: string, activo: boolean) {
    await this.categoria(id);
    await this.db.query('UPDATE categorias SET activo = ? WHERE id = ?', [activo, id]);
    return this.categoria(id);
  }

  async eliminarCategoria(id: string) {
    await this.categoria(id);
    const uso = await this.db.one<{ n: number }>('SELECT COUNT(*) AS n FROM productos WHERE categoria_id = ? AND eliminado = FALSE', [id]);
    if (uso && uso.n > 0) throw new BadRequestException(`No se puede eliminar: tiene ${uso.n} producto(s) activos. Muévelos de categoría primero.`);
    await this.db.query('UPDATE categorias SET eliminado = TRUE WHERE id = ?', [id]);
    return { ok: true, id, eliminado: true };
  }

  async restaurarCategoria(id: string) {
    await this.categoria(id);
    await this.db.query('UPDATE categorias SET eliminado = FALSE, activo = TRUE WHERE id = ?', [id]);
    return this.categoria(id);
  }
}
