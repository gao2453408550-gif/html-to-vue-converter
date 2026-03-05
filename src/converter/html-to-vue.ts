import * as cheerio from 'cheerio';
import type {
  ParsedHTML,
  ConvertOptions,
  ConversionResult,
  ElementPlusComponent,
} from '../types';
import { HTMLParser } from '../parser';
import { TypeScriptGenerator } from '../generator';
import { ElementPlusGenerator } from '../generator';
import { CSSToSCSSConverter } from './css-to-scss';
import {
  generateComponentName,
  unique,
  toCamelCase,
} from '../utils';

/**
 * HTML to Vue3 Converter
 */
export class HTMLToVueConverter {
  private htmlParser: HTMLParser;
  private tsGenerator: TypeScriptGenerator;
  private epGenerator: ElementPlusGenerator;
  private cssConverter: CSSToSCSSConverter;
  private options: ConvertOptions;

  constructor(options: ConvertOptions = {}) {
    this.options = {
      typescript: true,
      elementPlus: true,
      prettier: true,
      ...options,
    };
    this.htmlParser = new HTMLParser();
    this.tsGenerator = new TypeScriptGenerator();
    this.epGenerator = new ElementPlusGenerator();
    this.cssConverter = new CSSToSCSSConverter({
      extractVariables: true,
      enableNesting: true,
      extractColors: true,
      extractSpacing: true,
    });
  }

  /**
   * Convert HTML content to Vue SFC
   */
  convert(
    html: string,
    fileName: string,
    outputPath: string
  ): ConversionResult {
    const warnings: string[] = [];
    const errors: string[] = [];

    // Parse HTML
    const parsed = this.htmlParser.parse(html);
    
    // Generate component name
    const componentName = generateComponentName(
      fileName,
      'pascal'
    );

    // Convert template
    const { template, elementPlusComponents } = this.convertTemplate(
      parsed.body,
      warnings
    );

    // Generate script
    const script = this.generateScript(
      componentName,
      parsed,
      elementPlusComponents,
      warnings
    );

    // Generate styles
    const styles = this.generateStyles(parsed.styles);

    // Combine into SFC
    const content = this.combineSFC(template, script, styles);

    return {
      content,
      outputPath,
      elementPlusComponents,
      interfaces: this.tsGenerator.generateInterfaces(componentName, parsed),
      warnings,
      errors,
    };
  }

  /**
   * Convert HTML template to Vue template
   */
  private convertTemplate(
    html: string,
    _warnings: string[]
  ): { template: string; elementPlusComponents: ElementPlusComponent[] } {
    const $ = cheerio.load(html);
    const elementPlusComponents: ElementPlusComponent[] = [];
    const refs = new Set<string>();

    // Process elements
    $('*').each((_, element) => {
      const $el = $(element);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const tagName = (element as any).tagName?.toLowerCase() || '';

      // Convert IDs to refs
      const id = $el.attr('id');
      if (id) {
        $el.attr('ref', toCamelCase(id));
        $el.removeAttr('id');
        refs.add(toCamelCase(id));
      }

      // Convert inline event handlers
      this.convertInlineEventHandlers($el, $);

      // Convert to Element Plus components if enabled
      if (this.options.elementPlus) {
        const conversion = this.epGenerator.convertToElementPlus($el, tagName, $);
        if (conversion) {
          elementPlusComponents.push(conversion);
        }
      }

      // Convert class bindings
      this.convertClassBindings($el, $);

      // Convert style bindings
      this.convertStyleBindings($el, $);
    });

    // Get processed template
    let template = $('body').html() || $('root').html() || $.html();
    
    // Clean up template
    template = this.cleanTemplate(template);

    return { template, elementPlusComponents };
  }

  /**
   * Convert inline event handlers to Vue event bindings
   */
  private convertInlineEventHandlers(
    $el: cheerio.Cheerio<any>,
    _$: cheerio.CheerioAPI
  ): void {
    const eventMap: Record<string, string> = {
      onclick: '@click',
      onchange: '@change',
      oninput: '@input',
      onsubmit: '@submit',
      onfocus: '@focus',
      onblur: '@blur',
      onkeydown: '@keydown',
      onkeyup: '@keyup',
      onkeypress: '@keypress',
      onload: '@load',
      onerror: '@error',
      onmousedown: '@mousedown',
      onmouseup: '@mouseup',
      onmouseover: '@mouseover',
      onmouseout: '@mouseout',
    };

    Object.entries(eventMap).forEach(([attr, vueAttr]) => {
      const value = $el.attr(attr);
      if (value) {
        // Convert handler to Vue method
        const handler = this.convertEventHandler(value);
        $el.attr(vueAttr, handler);
        $el.removeAttr(attr);
      }
    });
  }

  /**
   * Convert inline event handler code to Vue method call
   */
  private convertEventHandler(handler: string): string {
    // Remove 'javascript:' prefix if present
    let result = handler.replace(/^javascript:/, '').trim();

    // Simple function calls - convert to method reference
    if (/^\w+\(\)$/.test(result)) {
      return result.replace('()', '');
    }

    // Function calls with arguments
    if (/^\w+\([^)]*\)$/.test(result)) {
      return result;
    }

    // Complex expressions - wrap in arrow function
    return `() => { ${result} }`;
  }

  /**
   * Convert class attribute to Vue class binding
   */
  private convertClassBindings(
    $el: cheerio.Cheerio<any>,
    _$: cheerio.CheerioAPI
  ): void {
    const classAttr = $el.attr('class');
    if (!classAttr) return;

    // Check for dynamic class patterns (template literals, expressions)
    if (classAttr.includes('${') || classAttr.includes('{{')) {
      // Already dynamic, convert to :class
      $el.attr(':class', classAttr);
      $el.removeAttr('class');
    }
  }

  /**
   * Convert style attribute to Vue style binding
   */
  private convertStyleBindings(
    $el: cheerio.Cheerio<any>,
    _$: cheerio.CheerioAPI
  ): void {
    const styleAttr = $el.attr('style');
    if (!styleAttr) return;

    // Check for dynamic style patterns
    if (styleAttr.includes('${') || styleAttr.includes('{{')) {
      $el.attr(':style', styleAttr);
      $el.removeAttr('style');
    }
  }

  /**
   * Clean up template content
   */
  private cleanTemplate(template: string): string {
    return template
      .replace(/\s+/g, ' ')
      .replace(/>\s+</g, '><')
      .replace(/\s+>/g, '>')
      .replace(/<\s+/g, '<')
      .trim();
  }

  /**
   * Generate Vue script section
   */
  private generateScript(
    componentName: string,
    parsed: ParsedHTML,
    elementPlusComponents: ElementPlusComponent[],
    _warnings: string[]
  ): string {
    const imports: string[] = [];
    const setupContent: string[] = [];
    const isTypeScript = this.options.typescript;

    // Import Vue
    imports.push(
      isTypeScript
        ? "import { defineComponent, ref, reactive, computed } from 'vue';"
        : "import { defineComponent, ref, reactive, computed } from 'vue';"
    );

    // Import Element Plus components
    if (this.options.elementPlus && elementPlusComponents.length > 0) {
      const uniqueComponents = unique(elementPlusComponents.map(c => c.importName));
      imports.push(
        `import { ${uniqueComponents.join(', ')} } from 'element-plus';`
      );
    }

    // Generate props interface
    const propsInterface = isTypeScript
      ? this.tsGenerator.generatePropsInterface(componentName, parsed)
      : '';

    // Generate reactive data
    const refs = this.htmlParser.extractIds(parsed.body);
    refs.forEach(refName => {
      setupContent.push(
        isTypeScript
          ? `const ${toCamelCase(refName)} = ref<HTMLElement | null>(null);`
          : `const ${toCamelCase(refName)} = ref(null);`
      );
    });

    // Generate return statement
    const returnContent = refs.length > 0
      ? `return {\n      ${refs.map(r => toCamelCase(r)).join(',\n      ')}\n    };`
      : 'return {};';

    if (isTypeScript) {
      return `${imports.join('\n')}\n\n${propsInterface}\n\nexport default defineComponent${propsInterface ? `<${componentName}Props>` : ''}({\n  name: '${componentName}',\n  setup() {\n    ${setupContent.join('\n    ')}\n    \n    ${returnContent}\n  }\n});`;
    } else {
      return `${imports.join('\n')}\n\nexport default defineComponent({\n  name: '${componentName}',\n  setup() {\n    ${setupContent.join('\n    ')}\n    \n    ${returnContent}\n  }\n});`;
    }
  }

  /**
   * Generate Vue style section with optional SCSS conversion
   */
  private generateStyles(styles: ParsedHTML['styles']): string {
    if (styles.length === 0) return '';

    return styles
      .map(style => {
        let content = style.content;
        let lang = style.lang;

        // Convert CSS to SCSS if enabled
        if (this.options.styleOptions?.scss && lang === 'css') {
          const scssResult = this.cssConverter.convert(content);
          content = scssResult.scss;
          lang = 'scss';
        } else if (style.lang !== 'css') {
          lang = style.lang;
        } else {
          lang = 'css';
        }

        const langAttr = lang !== 'css' ? ` lang="${lang}"` : '';
        const scoped = this.options.styleOptions?.scoped !== false ? ' scoped' : '';
        return `<style${langAttr}${scoped}>\n${content}\n</style>`;
      })
      .join('\n\n');
  }

  /**
   * Combine all sections into SFC
   */
  private combineSFC(template: string, script: string, styles: string): string {
    let sfc = `<template>\n  ${template}\n</template>\n\n`;
    const lang = this.options.typescript ? ' lang="ts"' : '';
    sfc += `<script${lang}>\n${script}\n</script>`;
    
    if (styles) {
      sfc += `\n\n${styles}`;
    }

    return sfc;
  }
}

export function createHTMLToVueConverter(options?: ConvertOptions): HTMLToVueConverter {
  return new HTMLToVueConverter(options);
}
