import { IsDateString, IsEmail, IsString, Length, MaxLength, MinLength, Matches } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'Escribe un correo válido.' }) @MaxLength(160)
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
}

export class OlvidoDto {
  @IsEmail({}, { message: 'Escribe un correo válido.' })
  email: string;
}

export class CodigoDto {
  @IsEmail({}, { message: 'Escribe un correo válido.' }) @MaxLength(160)
  email: string;

  @IsString() @Matches(/^\d{6}$/, { message: 'El código tiene 6 dígitos.' })
  codigo: string;
}

export class ResetDto extends CodigoDto {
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

export class PerfilDto {
  @IsString() @MinLength(3, { message: 'Escribe tu nombre completo.' }) @MaxLength(120)
  nombre: string;

  @IsEmail({}, { message: 'Escribe un correo válido.' }) @MaxLength(160)
  email: string;

  @IsString() @MaxLength(20)
  telefono: string;

  @IsString() @MaxLength(10)
  fechaNacimiento: string;

  /** Contraseña actual: obligatoria para cambiar el correo o la contraseña */
  @IsString() @MaxLength(100)
  actual: string;

  @IsString() @MaxLength(100)
  nueva: string;
}
