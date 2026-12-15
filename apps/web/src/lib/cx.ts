/** Joins class names, leaving out empty ones: cx('badge', on && 'is-on'). */
export const cx = (...names: (string | false | null | undefined)[]) => names.filter(Boolean).join(' ');
