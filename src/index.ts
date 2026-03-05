/**
 * HTML to Vue Converter
 * 
 * A tool to convert HTML/Vue files to Vue3 + TypeScript + Element Plus components
 */

// Types
export type {
  ConvertOptions,
  ConversionRule,
  ParsedHTML,
  StyleInfo,
  ScriptInfo,
  MetaInfo,
  LinkInfo,
  ParsedVueSFC,
  ScriptSection,
  StyleSection,
  CustomBlock,
  VueComponentInfo,
  PropInfo,
  EmitInfo,
  DataInfo,
  ComputedInfo,
  MethodInfo,
  LifecycleHookInfo,
  ImportInfo,
  ElementPlusComponent,
  ConversionResult,
  BatchConversionResult,
  HTMLToVueConfig,
  LogLevel,
  Logger,
} from './types';

// Parsers
export { HTMLParser, createHTMLParser } from './parser';
export { VueParser, createVueParser } from './parser';

// Converters
export { HTMLToVueConverter, createHTMLToVueConverter } from './converter';
export { VueUpgrader, createVueUpgrader } from './converter';
export { CSSToSCSSConverter, createCSSToSCSSConverter, cssToSCSS } from './converter';
export type { CSSToSCSSOptions, SCSSConversionResult, SCSSVariable } from './converter';

// Generators
export { ElementPlusGenerator, createElementPlusGenerator } from './generator';
export { TypeScriptGenerator, createTypeScriptGenerator } from './generator';

// Utils
export {
  createLogger,
  toPascalCase,
  toKebabCase,
  toCamelCase,
  generateComponentName,
  isHTMLTag,
  isElementPlusComponent,
  getElementPlusImportName,
  unique,
  deepClone,
  fileExists,
  ensureDir,
  readFile,
  writeFile,
} from './utils';

// Version
export const VERSION = require('../package.json').version;

/**
 * Quick convert function for HTML to Vue
 */
export async function convertHTML(
  html: string,
  fileName: string,
  options?: import('./types').ConvertOptions
): Promise<import('./types').ConversionResult> {
  const { HTMLToVueConverter: Converter } = await import('./converter');
  const converter = new Converter(options);
  return converter.convert(html, fileName, fileName.replace(/\.(html|htm)$/, '.vue'));
}

/**
 * Quick upgrade function for Vue files
 */
export async function upgradeVue(
  source: string,
  fileName: string,
  options?: import('./types').ConvertOptions
): Promise<import('./types').ConversionResult> {
  const { VueUpgrader: Upgrader } = await import('./converter');
  const upgrader = new Upgrader(options);
  return upgrader.upgrade(source, fileName, fileName);
}

/**
 * Batch convert HTML files
 */
export async function batchConvert(
  files: Array<{ path: string; content: string }>,
  options?: import('./types').ConvertOptions
): Promise<import('./types').BatchConversionResult> {
  const { HTMLToVueConverter: Converter } = await import('./converter');
  const converter = new Converter(options);
  const startTime = Date.now();
  const result: import('./types').BatchConversionResult = {
    successful: [],
    failed: [],
    total: files.length,
    duration: 0,
  };

  for (const file of files) {
    try {
      const conversionResult = converter.convert(
        file.content,
        file.path,
        file.path.replace(/\.(html|htm)$/, '.vue')
      );
      result.successful.push(conversionResult);
    } catch (error) {
      result.failed.push({
        inputPath: file.path,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  result.duration = Date.now() - startTime;
  return result;
}

/**
 * Batch upgrade Vue files
 */
export async function batchUpgrade(
  files: Array<{ path: string; content: string }>,
  options?: import('./types').ConvertOptions
): Promise<import('./types').BatchConversionResult> {
  const { VueUpgrader: Upgrader } = await import('./converter');
  const upgrader = new Upgrader(options);
  const startTime = Date.now();
  const result: import('./types').BatchConversionResult = {
    successful: [],
    failed: [],
    total: files.length,
    duration: 0,
  };

  for (const file of files) {
    try {
      const conversionResult = upgrader.upgrade(
        file.content,
        file.path,
        file.path
      );
      result.successful.push(conversionResult);
    } catch (error) {
      result.failed.push({
        inputPath: file.path,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }

  result.duration = Date.now() - startTime;
  return result;
}
