import { Type } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsIn, IsOptional, IsString, MaxLength, MinLength, ValidateNested } from 'class-validator';

export class TurnoDto {
  @IsIn(['user', 'assistant']) rol: 'user' | 'assistant';
  @IsString() @MaxLength(1500) texto: string;
}

export class ChatDto {
  @IsString() @MinLength(1, { message: 'Escribe tu pregunta.' }) @MaxLength(500, { message: 'Tu pregunta es muy larga (máximo 500 caracteres).' })
  mensaje: string;

  @IsOptional() @IsArray() @ArrayMaxSize(10) @ValidateNested({ each: true }) @Type(() => TurnoDto)
  historial?: TurnoDto[];
}
