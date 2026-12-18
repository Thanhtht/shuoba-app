import { validatePhone, validateUsername } from '../../packages/shared/src/validation.ts';

export interface SeedArgs {
  centerName: string;
  fullName: string;
  username: string;
  phone: string;
}

/** Parses `--center-name`, `--full-name`, `--username` and `--phone`. Throws a plain-English error when something is wrong. */
export function parseSeedArgs(argv: string[]): SeedArgs {
  const values = new Map<string, string>();
  for (let i = 0; i < argv.length; i += 2) {
    const key = argv[i];
    const value = argv[i + 1];
    if (!key?.startsWith('--') || value === undefined) throw new Error(`Unexpected argument: ${key ?? ''}`);
    values.set(key.slice(2), value);
  }
  const need = (name: string): string => {
    const value = values.get(name)?.trim();
    if (!value) throw new Error(`Missing --${name}`);
    return value;
  };
  const username = validateUsername(need('username'));
  if (!username.ok) throw new Error('Invalid --username (3-30 letters, digits, ".", "_" or "-")');
  const phone = validatePhone(need('phone'));
  if (!phone.ok) throw new Error('Invalid --phone');
  return { centerName: need('center-name'), fullName: need('full-name'), username: username.value, phone: phone.value };
}
