import { IsBoolean, IsDateString, IsEmail, IsOptional, IsString, Length, MaxLength, MinLength } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'Escribe un correo válido.' })
  email: string;

  @IsString() @MinLength(1, { message: 'Escribe tu contraseña.' }) @MaxLength(100)
  password: string;

  /** Identificador devuelto por GET /auth/captcha */
  @IsString({ message: 'Falta el CAPTCHA.' })
  captchaId: string;

  /** Texto que el usuario leyó en la imagen */
  @IsString() @Length(1, 10, { message: 'Escribe el código de la imagen.' })
  captchaTexto: string;
}

export class RegistroDto {
  @IsString() @MinLength(3, { message: 'Escribe tu nombre completo.' }) @MaxLength(120)
  nombre: string;

  @IsEmail({}, { message: 'Escribe un correo válido.' }) @MaxLength(160)
  email: string;

  @IsString() @Length(7, 20, { message: 'Escribe un teléfono válido.' })
  telefono: string;

  @IsString() @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres.' }) @MaxLength(100)
  password: string;

  @IsDateString({}, { message: 'Escribe una fecha de nacimiento válida (AAAA-MM-DD).' })
  fechaNacimiento: string;

  @IsOptional() @IsBoolean()
  esMadre?: boolean;
}

export class OlvidoDto {
  @IsEmail({}, { message: 'Escribe un correo válido.' })
  email: string;
}

export class ResetDto {
  @IsString() @Length(20, 200)
  token: string;

  @IsString() @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres.' }) @MaxLength(100)
  password: string;
}

export class CambiarPasswordDto {
  @IsString() @MaxLength(100)
  actual: string;

  @IsString() @MinLength(8, { message: 'La contraseña debe tener al menos 8 caracteres.' }) @MaxLength(100)
  nueva: string;
}

export class FuerzaDto {
  @IsString() @MaxLength(100)
  password: string;
}
