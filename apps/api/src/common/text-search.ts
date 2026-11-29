import { ilike, type Column, type SQL } from 'drizzle-orm';

// % y _ son comodines en LIKE: se escapan para buscar el texto tal como lo escribió la persona.
function escapeLikePattern(text: string): string {
  return text.replace(/[\\%_]/g, (character) => `\\${character}`);
}

export function containsText(column: Column | SQL, text: string): SQL {
  return ilike(column, `%${escapeLikePattern(text)}%`);
}
