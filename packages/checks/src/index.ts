// @webqa/checks: the tests that run on a page, and the advice shown with their results.
// Server-only parts (fetching pages) are in ./preflight; everything else is pure and can run in the browser too.
export { CHECKS, getCheck, isCheckName, type CheckDefinition, type CheckName } from './registry.ts';
export type { Presentation, FixDoc, FixNode, FixVideo, Criterion, Chip, Status, RuleStatus, ExportField, ExportTable, ExportData, RuleRow } from './shared/advice-types.ts';
export type { MetaTitleOutput } from './meta-title/advice.ts';
export type { MetaDescriptionOutput } from './meta-description/advice.ts';
export type { MetaTitleRules } from './meta-title/meta-title.ts';
export type { MetaDescriptionRules } from './meta-description/meta-description.ts';
