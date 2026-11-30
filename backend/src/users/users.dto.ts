import { IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class CheckIdentifierDto {
  @IsString()
  @MaxLength(191)
  identifier: string;
}

export class LoginDto {
  @IsOptional()
  @IsString()
  @MaxLength(191)
  identifier?: string;

  @IsOptional()
  @IsString()
  @MaxLength(191)
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  password?: string;

  @IsOptional()
  @IsString()
  customerId?: string;

  @IsOptional()
  @IsString()
  portal?: 'customer' | 'vendor' | 'admin';
}

export class RegisterDto {
  @IsString()
  @MinLength(2)
  @MaxLength(191)
  name: string;

  @IsString()
  @MaxLength(191)
  email: string;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  password?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  city?: string;

  @IsOptional()
  @IsString()
  role?: string;

  @IsOptional()
  @IsString()
  @MaxLength(191)
  businessName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(128)
  category?: string;
}
