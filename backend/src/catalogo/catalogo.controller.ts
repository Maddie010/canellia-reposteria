import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Auth } from '../common/auth.decorator';
import { CatalogoService } from './catalogo.service';
import { CategoriaDto, EstadoDto, ProductoDto } from './catalogo.dto';

@ApiTags('Productos (CRUD con eliminación lógica)')
@Controller('productos')
export class ProductosController {
  constructor(private s: CatalogoService) {}

  @Get() @ApiOperation({ summary: 'Catálogo público: solo productos activos y no eliminados' })
  publicos() { return this.s.productos(false); }

  @Get('admin/todos') @Auth('administrador')
  @ApiOperation({ summary: 'Administrador: todos los productos, incluidos inactivos y la papelera' })
  todos() { return this.s.productos(true); }

  @Get(':id') @ApiOperation({ summary: 'Detalle de un producto' })
  uno(@Param('id') id: string) { return this.s.productoPublico(id); }

  @Post() @Auth('administrador') @ApiOperation({ summary: 'Crear producto' })
  crear(@Body() d: ProductoDto) { return this.s.crearProducto(d); }

  @Put(':id') @Auth('administrador') @ApiOperation({ summary: 'Modificar producto' })
  actualizar(@Param('id') id: string, @Body() d: ProductoDto) { return this.s.actualizarProducto(id, d); }

  @Patch(':id/activo') @Auth('administrador') @ApiOperation({ summary: 'Activar o desactivar producto' })
  estado(@Param('id') id: string, @Body() d: EstadoDto) { return this.s.estadoProducto(id, d.activo); }

  @Delete(':id') @Auth('administrador') @ApiOperation({ summary: 'Eliminar (lógico): envía el producto a la papelera' })
  eliminar(@Param('id') id: string) { return this.s.eliminarProducto(id); }

  @Post(':id/restaurar') @HttpCode(200) @Auth('administrador') @ApiOperation({ summary: 'Restaurar desde la papelera' })
  restaurar(@Param('id') id: string) { return this.s.restaurarProducto(id); }
}

@ApiTags('Categorías (CRUD con eliminación lógica)')
@Controller('categorias')
export class CategoriasController {
  constructor(private s: CatalogoService) {}

  @Get() @ApiOperation({ summary: 'Categorías activas' })
  publicas() { return this.s.categorias(false); }

  @Get('admin/todos') @Auth('administrador') @ApiOperation({ summary: 'Todas las categorías, incluida la papelera' })
  todas() { return this.s.categorias(true); }

  @Post() @Auth('administrador') @ApiOperation({ summary: 'Crear categoría' })
  crear(@Body() d: CategoriaDto) { return this.s.crearCategoria(d); }

  @Put(':id') @Auth('administrador') @ApiOperation({ summary: 'Modificar categoría' })
  actualizar(@Param('id') id: string, @Body() d: CategoriaDto) { return this.s.actualizarCategoria(id, d); }

  @Patch(':id/activo') @Auth('administrador') @ApiOperation({ summary: 'Activar o desactivar categoría' })
  estado(@Param('id') id: string, @Body() d: EstadoDto) { return this.s.estadoCategoria(id, d.activo); }

  @Delete(':id') @Auth('administrador') @ApiOperation({ summary: 'Eliminar (lógico) categoría' })
  eliminar(@Param('id') id: string) { return this.s.eliminarCategoria(id); }

  @Post(':id/restaurar') @HttpCode(200) @Auth('administrador') @ApiOperation({ summary: 'Restaurar categoría' })
  restaurar(@Param('id') id: string) { return this.s.restaurarCategoria(id); }
}
