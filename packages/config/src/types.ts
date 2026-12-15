// Types for the test settings data (test-settings.json) and the tools catalogue (tools.json).
// The JSON files are the single place to change a test's label, rules or defaults.

/** A number or text box inside a rule's sentence, e.g. "Maximum length should be [65] characters". */
export type SettingInput = { input: string; value: string; type: 'number' | 'text' };
export type SettingPart = string | SettingInput;

export type CheckRow = {
  kind: 'check';
  id: string;
  checked: boolean;
  parts: SettingPart[];
  /** Always checked, cannot be unticked (e.g. "Every page must have a meta title tag"). */
  fixed?: boolean;
  fixedNote?: string;
  /** Switches the radio rows that follow it on and off ("Enable Casing Checks"). */
  togglesCasing?: boolean;
  disabled?: boolean;
  help?: string;
  helpLink?: { href: string; text: string };
  textarea?: { id: string; placeholder: string };
  textInput?: { id: string; placeholder: string };
};

export type RadioRow = {
  kind: 'radio';
  id: string;
  checked: boolean;
  /** Radios with the same name are one choice. */
  name: string;
  parts: SettingPart[];
  disabled?: boolean;
};

export type MetricBand = { label: 'Poor' | 'Average' | 'Good' | string; range: string };

/** A score slider with a number box (performance tests). */
export type MetricRow = {
  kind: 'metric';
  id: string;
  checked: boolean;
  device?: 'desktop' | 'mobile';
  parts: SettingPart[];
  help?: string;
  bands?: MetricBand[];
  min?: string;
  max?: string;
  compare: string;
  value: string;
  valueId: string;
  unit?: string;
};

export type HeadingRow = { kind: 'heading'; text: string };
export type TextRow = { kind: 'text'; text: string };

export type SettingRow = CheckRow | RadioRow | MetricRow | HeadingRow | TextRow;

export type SettingTest = {
  /** Stable id of the test, used everywhere (settings, results, tools.json `setting`). */
  key: string;
  label: string;
  title: string;
  /** Ticked by default in the Test Settings panel. */
  checked: boolean;
  note?: string;
  /** The HTTP status code lists (HTTP Status Code test). */
  http?: boolean;
  /** Has Desktop / Mobile rules. */
  devices?: boolean;
  rows: SettingRow[];
};

export type SettingGroup = { label: string; tests: SettingTest[] };

export type HttpCodes = {
  intro: string;
  allowed: string[];
  groups: { label: string; codes: { code: string; text: string }[] }[];
};

export type TestSettingsData = { groups: SettingGroup[]; http: HttpCodes };

export type Tool = {
  slug: string;
  name: string;
  /** File in the web app's images/tools/ folder. */
  icon: string;
  text: string;
  heading: string;
  lead: string;
  /** The test key in test-settings.json this tool runs. */
  setting?: string;
  /** Short name for the tools menu. */
  menu?: string;
  /** No "Add Test Criteria" box on the tool page. */
  noCriteria?: boolean;
};

export type ToolGroup = { id: string; label: string; intro: string; tools: Tool[] };

/** A setting value as the browser sends it: a tick box, a radio or a text/number box. */
export type SettingValue = boolean | string;
/** The settings of one test, keyed by setting id (row id, input id, textarea id, ...). */
export type TestSettingValues = Record<string, SettingValue>;
