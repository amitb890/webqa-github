// Results table per check (its name in packages/checks). Add one when a check is shipped on a tool page.
import { metaDescriptionTable } from './meta-description';
import { metaTitleTable } from './meta-title';
import type { TableDefinition } from './types';

export const TABLES: Record<string, TableDefinition> = {
  'meta-title': metaTitleTable,
  'meta-description': metaDescriptionTable,
};
