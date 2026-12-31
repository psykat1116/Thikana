// Checks shared by everything people can send us. The message is shown to them.
export class InputError extends Error {}

export const text = (value: unknown, label: string, max: number) => {
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (!trimmed) throw new InputError(`${label} is required`);
  if (trimmed.length > max) {
    throw new InputError(`${label} can have at most ${max} characters`);
  }
  return trimmed;
};

// Looks like a database id. Prisma throws an error for anything else.
export const isId = (value: unknown): value is string =>
  typeof value === "string" && /^[a-f\d]{24}$/i.test(value);

// Optional details: empty means "remove it", missing means "leave it alone"
export const optional = <T>(value: unknown, parse: (value: unknown) => T) => {
  if (value === undefined) return undefined;
  const isEmpty =
    value === null ||
    value === 0 ||
    value === "0" ||
    (typeof value === "string" && !value.trim());
  return isEmpty ? null : parse(value);
};
