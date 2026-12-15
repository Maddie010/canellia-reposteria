import { Type } from 'class-transformer';
import { ArrayMinSize, IsArray, IsBoolean, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';

export class PresentacionDto {
  @IsString({ message: 'Cada presentación necesita un nombre.' }) @MinLength(1) @MaxLength(80)
  n: string;

  @IsNumber({}, { message: 'El precio debe ser un número.' }) @Min(0, { message: 'El precio no puede ser negativo.' }) @Max(1000000)
  p: number;
}

export class ProductoDto {
  @IsString() @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres.' }) @MaxLength(120)
  nombre: string;

  /** id de la categoría */
  @IsString({ message: 'Selecciona una categoría.' }) @MinLength(1) @MaxLength(20)
  categoria: string;

  @IsArray() @ArrayMinSize(1, { message: 'Agrega al menos una presentación con precio.' })
  @ValidateNested({ each: true }) @Type(() => PresentacionDto)
  pres: PresentacionDto[];

  @IsOptional() @IsString() @MaxLength(2000)
  desc?: string;

  @IsOptional() @IsArray() @IsString({ each: true })
  alergenos?: string[];

  @IsOptional() @IsString() @MaxLength(400)
  img?: string;

  @IsInt({ message: 'El stock debe ser un número entero.' }) @Min(0, { message: 'El stock no puede ser negativo.' })
  stock: number;

  @IsOptional() @IsBoolean() destacado?: boolean;
  @IsOptional() @IsBoolean() masVendido?: boolean;
  @IsOptional() @IsBoolean() nuevo?: boolean;
}

export class CategoriaDto {
  @IsString() @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres.' }) @MaxLength(80)
  nombre: string;

  @IsOptional() @IsString() @MaxLength(8)
  icono?: string;
}

export class EstadoDto {
  @IsBoolean({ message: 'activo debe ser verdadero o falso.' })
  activo: boolean;
}
