import 'reflect-metadata';
import { readFileSync } from 'node:fs';
import { plainToInstance, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  Min,
  validateSync,
} from 'class-validator';

// Every default of the server lives here, and nowhere else.
export class Environment {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  PORT = 3000;

  @IsString()
  @IsNotEmpty()
  DATABASE_HOST = 'localhost';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  DATABASE_PORT = 5432;

  @IsString()
  @IsNotEmpty()
  DATABASE_NAME = 'inshop';

  @IsString()
  @IsNotEmpty()
  DATABASE_USER = 'inshop';

  @IsOptional()
  @IsString()
  DATABASE_PASSWORD?: string;

  @IsOptional()
  @IsString()
  DATABASE_PASSWORD_FILE?: string;

  @IsIn(['development', 'production', 'test'])
  NODE_ENV = 'production';
}

// Reads and checks the settings. A failure names the setting, never its value.
export function readSettings(source: NodeJS.ProcessEnv): Environment {
  const settings = plainToInstance(Environment, source);
  const failed = validateSync(settings);
  if (failed.length > 0) {
    throw new Error(`Invalid setting: ${failed.map((error) => error.property).join(', ')}`);
  }
  settings.DATABASE_PASSWORD = readPassword(settings);
  return settings;
}

// The password comes from DATABASE_PASSWORD_FILE when it is set, which is the
// form compose uses, and from DATABASE_PASSWORD otherwise.
function readPassword(settings: Environment): string | undefined {
  if (settings.DATABASE_PASSWORD_FILE === undefined) {
    return settings.DATABASE_PASSWORD;
  }
  try {
    return readFileSync(settings.DATABASE_PASSWORD_FILE, 'utf8').trim();
  } catch {
    throw new Error('Invalid setting: DATABASE_PASSWORD_FILE');
  }
}
