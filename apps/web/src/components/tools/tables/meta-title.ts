// The results table on /tools/meta-title. Columns follow the prototype's Meta title layout: #, URL, Content and
// Result always show; Length, Title Equal to H1 ? and Casing show when the visitor ticked those rules.
import { contentCell, redirectedFrom, RESULT_LABEL, urlCell, type RuleLine, type TableDefinition } from './types';

const CASING: Record<string, string> = { title: 'Title case', sentence: 'Sentence case', neither: 'Neither', 'not-applicable': 'Not applicable' };
type Rules = { maxLength: { on: boolean }; minLength: { on: boolean }; notEqualH1: boolean; casing: { on: boolean } };
type Output = { status: 'pass' | 'warn' | 'fail'; title: string | null; length: number; casing: string; rules: RuleLine[]; warnings: { message: string }[] };

export const metaTitleTable: TableDefinition<Rules, Output> = {
  columns: (T) => [
    { key: 'index', label: '#', cellClass: 'num', numeric: true, value: (_row, ctx) => ctx.rowNumber },
    { key: 'url', label: 'URL', startShare: 0.22, minStartWidth: 160,
      render: (row) => urlCell(T, row), value: (row) => row.url },
    { key: 'content', label: 'Content', grow: true, render: (row) => contentCell(T, row),
      value: (row) => [row.content || row.contentNote, ...row.problems].join(' | ') },
    { key: 'length', label: 'Length', optional: true, sortable: true, align: 'center', numeric: true, compact: true,
      render: (row) => (row.length === '' ? '–' : T.badge(row.length, row.lengthFailed ? 'bad' : 'good', 'length')) },
    { key: 'titleEqualsH1', label: 'Title Equal to H1 ?', optional: true, sortable: true, align: 'center', compact: true, minStartWidth: 104,
      render: (row) => (row.titleEqualsH1 ? T.badge(row.titleEqualsH1, row.titleEqualsH1 === 'Yes' ? 'bad' : 'good', 'yes-no') : '–') },
    { key: 'casing', label: 'Casing', optional: true, sortable: true, align: 'center',
      render: (row) => (row.casing ? T.badge(row.casing, row.casingFailed ? 'bad' : 'good', 'casing') : '–') },
    { key: 'result', label: 'Result', sortable: true,
      render: (row) => T.badge(row.result, row.result === 'Pass' ? 'good' : row.result === 'Fail' ? 'bad' : '') },
  ],
  visible: (rules) => {
    const v: string[] = [];
    if (rules.maxLength.on || rules.minLength.on) v.push('length');
    if (rules.notEqualH1) v.push('titleEqualsH1');
    if (rules.casing.on) v.push('casing');
    return v;
  },
  rows: (results) => results.map((r) => {
    const t = r.result;
    if (!r.testable || !t) {
      return { url: r.url, content: '', contentNote: 'Not tested', length: '', titleEqualsH1: '', casing: '', result: 'Not tested', problems: [r.message ?? ''], fix: null };
    }
    const failed = (id: string) => t.rules.some((x) => x.id === id && x.status === 'fail');
    const h1Rule = t.rules.find((x) => x.id === 'not-h1');
    return {
      url: r.url,
      redirectedFrom: redirectedFrom(r),
      content: t.title || '',
      contentNote: t.title === null ? 'No meta title tag' : 'Empty meta title',
      length: t.title ? t.length : '',
      lengthFailed: failed('max-length') || failed('min-length'),
      titleEqualsH1: h1Rule && h1Rule.status !== 'not-checked' ? (h1Rule.status === 'fail' ? 'Yes' : 'No') : '',
      casing: t.title ? CASING[t.casing] || '' : '',
      casingFailed: failed('casing'),
      result: RESULT_LABEL[t.status],
      problems: [...t.rules.filter((x) => x.status === 'fail').map((x) => x.text), ...t.warnings.map((w) => w.message)],
      fix: r.fix,
    };
  }),
};
