/* pnpm schema: rigenera il JSON Schema e le tabelle del documento. */
import { readFileSync, writeFileSync } from 'node:fs';
import { DOCUMENT_FILE, SCHEMA_FILE, schemaText, withTables } from './dataSchema.ts';

writeFileSync(SCHEMA_FILE, schemaText());
writeFileSync(DOCUMENT_FILE, withTables(readFileSync(DOCUMENT_FILE, 'utf8')));
