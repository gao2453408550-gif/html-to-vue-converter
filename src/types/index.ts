/**
 * Core type definitions for HTML to Vue converter
 */

export interface ConvertOptions {
  /** Output directory for converted files */
  outputDir?: string;
  /** Whether to use TypeScript */
  typescript?: boolean;
  /** Whether to auto-import Element Plus components */
  elementPlus?: boolean;
  /** Custom Element Plus component mappings */
  componentMappings?: Record<string, string>;
  /** Whether to prettify output */
  prettier?: boolean;
  /** Whether to preserve original file structure */
  preserveStructure?: boolean;
  /** Custom conversion rules */
  customRules?: ConversionRule[];
  /** Verbose logging */
  verbose?: boolean;
  /** Overwrite existing files */
  overwrite?: boolean;
  /** File encoding */
  encoding?: BufferEncoding;
  /** Style processing options */
  styleOptions?: {
    scoped?: boolean;
    cssModules?: boolean;
    preprocessLang?: 'scss' | 'less' | 'stylus';
    /** Convert CSS to SCSS format */
    scss?: boolean;
    /** Extract CSS variables */
    extractVariables?: boolean;
    /** Enable nested rules */
    enableNesting?: boolean;
    /** Extract colors as SCSS variables */
    extractColors?: boolean;
    /** Extract spacing as SCSS variables */
    extractSpacing?: boolean;
  };
}

export interface ConversionRule {
  /** Rule name */
  name: string;
  /** Pattern to match (regex string) */
  pattern: string;
  /** Replacement pattern */
  replacement: string;
  /** Apply to specific sections */
  target?: 'template' | 'script' | 'style' | 'all';
}

export interface ParsedHTML {
  /** Document title */
  title?: string;
  /** Head content */
  head?: string;
  /** Body content */
  body: string;
  /** Extracted styles */
  styles: StyleInfo[];
  /** Extracted scripts */
  scripts: ScriptInfo[];
  /** Meta information */
  meta: MetaInfo[];
  /** Links (stylesheets, etc.) */
  links: LinkInfo[];
}

export interface StyleInfo {
  /** Style content */
  content: string;
  /** Whether it's scoped (for Vue) */
  scoped?: boolean;
  /** Language (css, scss, less) */
  lang?: string;
  /** Source path if external */
  src?: string;
}

export interface ScriptInfo {
  /** Script content */
  content: string;
  /** Script type */
  type?: 'text/javascript' | 'module' | 'application/javascript';
  /** Language (js, ts) */
  lang?: 'js' | 'ts';
  /** Whether it's setup script (for Vue) */
  setup?: boolean;
  /** Source path if external */
  src?: string;
}

export interface MetaInfo {
  name?: string;
  content?: string;
  charset?: string;
  [key: string]: string | undefined;
}

export interface LinkInfo {
  rel?: string;
  href?: string;
  type?: string;
  [key: string]: string | undefined;
}

export interface ParsedVueSFC {
  /** Template section */
  template?: string;
  /** Script section */
  script?: ScriptSection;
  /** Script setup section */
  scriptSetup?: ScriptSection;
  /** Style sections */
  styles: StyleSection[];
  /** Custom blocks */
  customBlocks: CustomBlock[];
  /** Source file path */
  sourcePath?: string;
}

export interface ScriptSection {
  content: string;
  lang?: 'js' | 'ts';
  setup?: boolean;
  src?: string;
}

export interface StyleSection {
  content: string;
  scoped?: boolean;
  lang?: 'css' | 'scss' | 'less' | 'sass' | 'stylus';
  module?: boolean | string;
}

export interface CustomBlock {
  type: string;
  content: string;
  attrs?: Record<string, string>;
}

export interface VueComponentInfo {
  /** Component name */
  name: string;
  /** Props definitions */
  props: PropInfo[];
  /** Emits definitions */
  emits: EmitInfo[];
  /** Reactive data */
  data: DataInfo[];
  /** Computed properties */
  computed: ComputedInfo[];
  /** Methods */
  methods: MethodInfo[];
  /** Lifecycle hooks */
  lifecycleHooks: LifecycleHookInfo[];
  /** Imports */
  imports: ImportInfo[];
  /** Components used */
  components: string[];
  /** Directives used */
  directives: string[];
}

export interface PropInfo {
  name: string;
  type: string;
  required?: boolean;
  default?: string;
  validator?: string;
}

export interface EmitInfo {
  name: string;
  payload?: string;
}

export interface DataInfo {
  name: string;
  type: string;
  initialValue: string;
}

export interface ComputedInfo {
  name: string;
  type: string;
  getter: string;
  setter?: string;
}

export interface MethodInfo {
  name: string;
  params: string[];
  returnType: string;
  body: string;
}

export interface LifecycleHookInfo {
  name: string;
  body: string;
}

export interface ImportInfo {
  source: string;
  specifiers: string[];
  isDefault?: boolean;
  isNamespace?: boolean;
}

export interface ElementPlusComponent {
  /** Component tag name (e.g., 'el-button') */
  tag: string;
  /** Component name for import (e.g., 'ElButton') */
  importName: string;
  /** Original HTML element if mapped */
  originalElement?: string;
  /** Props that need transformation */
  propsTransformation?: Record<string, string>;
}

export interface ConversionResult {
  /** Converted content */
  content: string;
  /** Output file path */
  outputPath: string;
  /** Detected Element Plus components */
  elementPlusComponents: ElementPlusComponent[];
  /** Generated TypeScript interfaces */
  interfaces?: string;
  /** Warnings during conversion */
  warnings: string[];
  /** Errors during conversion */
  errors: string[];
}

export interface BatchConversionResult {
  /** Successful conversions */
  successful: ConversionResult[];
  /** Failed conversions */
  failed: Array<{
    inputPath: string;
    error: string;
  }>;
  /** Total files processed */
  total: number;
  /** Time taken in ms */
  duration: number;
}

export interface HTMLToVueConfig {
  /** Component name generation strategy */
  componentNameStrategy?: 'pascal' | 'kebab' | 'file' | 'custom';
  /** Custom component name function */
  getComponentName?: (fileName: string) => string;
  /** Style processing options */
  styleOptions?: {
    scoped?: boolean;
    cssModules?: boolean;
    preprocessLang?: 'scss' | 'less' | 'stylus';
  };
  /** TypeScript options */
  typescriptOptions?: {
    strict?: boolean;
    generateProps?: boolean;
    generateEmits?: boolean;
  };
  /** Element Plus options */
  elementPlusOptions?: {
    autoImport?: boolean;
    resolveIcons?: boolean;
    globalConfig?: boolean;
  };
}

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export interface Logger {
  debug(message: string, ...args: unknown[]): void;
  info(message: string, ...args: unknown[]): void;
  warn(message: string, ...args: unknown[]): void;
  error(message: string, ...args: unknown[]): void;
}
