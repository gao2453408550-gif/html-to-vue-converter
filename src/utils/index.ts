import { createLogger } from './logger';

export { createLogger };
export * from './logger';

/**
 * Convert string to PascalCase
 */
export function toPascalCase(str: string): string {
  return str
    .replace(/[-_\s]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''))
    .replace(/^(.)/, (c) => c.toUpperCase());
}

/**
 * Convert string to kebab-case
 */
export function toKebabCase(str: string): string {
  return str
    .replace(/([a-z])([A-Z])/g, '$1-$2')
    .replace(/[\s_]+/g, '-')
    .toLowerCase();
}

/**
 * Convert string to camelCase
 */
export function toCamelCase(str: string): string {
  return str
    .replace(/[-_\s]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''))
    .replace(/^(.)/, (c) => c.toLowerCase());
}

/**
 * Generate component name from file name
 */
export function generateComponentName(
  fileName: string,
  strategy: 'pascal' | 'kebab' | 'file' = 'pascal'
): string {
  const baseName = fileName.replace(/\.(html|vue)$/, '');
  
  switch (strategy) {
    case 'pascal':
      return toPascalCase(baseName);
    case 'kebab':
      return toKebabCase(baseName);
    case 'file':
      return baseName;
    default:
      return toPascalCase(baseName);
  }
}

/**
 * Check if a string is a valid HTML tag
 */
export function isHTMLTag(tag: string): boolean {
  const htmlTags = [
    'html', 'head', 'body', 'div', 'span', 'p', 'a', 'img', 'ul', 'ol', 'li',
    'table', 'tr', 'td', 'th', 'thead', 'tbody', 'form', 'input', 'button',
    'select', 'option', 'textarea', 'label', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'header', 'footer', 'nav', 'main', 'section', 'article', 'aside', 'script',
    'style', 'link', 'meta', 'title', 'br', 'hr', 'strong', 'em', 'code', 'pre',
    'blockquote', 'iframe', 'video', 'audio', 'canvas', 'svg', 'path'
  ];
  return htmlTags.includes(tag.toLowerCase());
}

/**
 * Check if a tag is an Element Plus component
 */
export function isElementPlusComponent(tag: string): boolean {
  return tag.startsWith('el-') || tag.startsWith('El');
}

/**
 * Get Element Plus import name from tag
 */
export function getElementPlusImportName(tag: string): string {
  const name = tag.replace(/^el-/, '').replace(/^El/, '');
  return 'El' + name.charAt(0).toUpperCase() + name.slice(1);
}

/**
 * Deduplicate array
 */
export function unique<T>(arr: T[]): T[] {
  return [...new Set(arr)];
}

/**
 * Deep clone object
 */
export function deepClone<T>(obj: T): T {
  return JSON.parse(JSON.stringify(obj));
}

/**
 * Check if file exists
 */
export async function fileExists(filePath: string): Promise<boolean> {
  const fs = await import('fs-extra');
  return fs.pathExists(filePath);
}

/**
 * Ensure directory exists
 */
export async function ensureDir(dirPath: string): Promise<void> {
  const fs = await import('fs-extra');
  await fs.ensureDir(dirPath);
}

/**
 * Read file content
 */
export async function readFile(
  filePath: string,
  encoding: BufferEncoding = 'utf-8'
): Promise<string> {
  const fs = await import('fs-extra');
  return fs.readFile(filePath, encoding);
}

/**
 * Write file content
 */
export async function writeFile(
  filePath: string,
  content: string,
  encoding: BufferEncoding = 'utf-8'
): Promise<void> {
  const fs = await import('fs-extra');
  await fs.writeFile(filePath, content, encoding);
}
