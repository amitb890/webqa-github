// The results table on /tools/meta-description: #, URL, Content, Length (when a length rule is ticked), Result.
import { contentCell, redirectedFrom, RESULT_LABEL, urlCell, type RuleLine, type TableDefinition } from './types';

type Rules = { maxLength: { on: boolean }; minLength: { on: boolean } };
type Output = { status: 'pass' | 'warn' | 'fail'; description: string | null; length: number; rules: RuleLine[]; warnings: { message: string }[] };

export const metaDescriptionTable: TableDefinition<Rules, Output> = {
  columns: (T) => [
    { key: 'index', label: '#', cellClass: 'num', numeric: true, value: (_row, ctx) => ctx.rowNumber },
    { key: 'url', label: 'URL', startShare: 0.22, minStartWidth: 160,
      render: (row) => urlCell(T, row), value: (row) => row.url },
    { key: 'content', label: 'Content', grow: true, render: (row) => contentCell(T, row),
      value: (row) => [row.content || row.contentNote, ...row.problems].join(' | ') },
    { key: 'length', label: 'Length', optional: true, sortable: true, align: 'center', numeric: true, compact: true,
      render: (row) => (row.length === '' ? '–' : T.badge(row.length, row.lengthFailed ? 'bad' : 'good', 'length')) },
    { key: 'result', label: 'Result', sortable: true,
      render: (row) => T.badge(row.result, row.result === 'Pass' ? 'good' : row.result === 'Fail' ? 'bad' : '') },
  ],
  visible: (rules) => (rules.maxLength.on || rules.minLength.on ? ['length'] : []),
  rows: (results) => results.map((r) => {
    const t = r.result;
    if (!r.testable || !t) return { url: r.url, content: '', contentNote: 'Not tested', length: '', result: 'Not tested', problems: [r.message ?? ''], fix: null };
    const failed = (id: string) => t.rules.some((x) => x.id === id && x.status === 'fail');
    return {
      url: r.url,
      redirectedFrom: redirectedFrom(r),
      content: t.description || '',
      contentNote: t.description === null ? 'No meta description tag' : 'Empty meta description',
      length: t.description ? t.length : '',
      lengthFailed: failed('max-length') || failed('min-length'),
      result: RESULT_LABEL[t.status],
      problems: [...t.rules.filter((x) => x.status === 'fail').map((x) => x.text), ...t.warnings.map((w) => w.message)],
      fix: r.fix,
    };
  }),
};
