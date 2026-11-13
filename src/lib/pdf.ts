import { existsSync } from 'node:fs';
import { join } from 'node:path';

export const MENU_PDF_FILE = 'carta-barracu.pdf';

// TODO: subir carta-barracu.pdf a public/
/** `true` solo si el PDF existe en public/ en el momento del build (si no, el botón se oculta). */
export const hasMenuPdf = existsSync(join(process.cwd(), 'public', MENU_PDF_FILE));
