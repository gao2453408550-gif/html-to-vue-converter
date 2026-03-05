import * as cheerio from 'cheerio';
import type { ParsedHTML, StyleInfo, ScriptInfo, MetaInfo, LinkInfo } from '../types';

/**
 * HTML Parser - Parses HTML files and extracts structural information
 */
export class HTMLParser {
  /**
   * Parse HTML content and extract all relevant information
   */
  parse(html: string): ParsedHTML {
    const $ = cheerio.load(html);
    
    const result: ParsedHTML = {
      title: this.extractTitle($),
      head: this.extractHead($),
      body: this.extractBody($),
      styles: this.extractStyles($),
      scripts: this.extractScripts($),
      meta: this.extractMeta($),
      links: this.extractLinks($),
    };

    return result;
  }

  /**
   * Extract page title
   */
  private extractTitle($: cheerio.CheerioAPI): string | undefined {
    return $('title').text() || undefined;
  }

  /**
   * Extract head content (excluding styles, scripts, and links)
   */
  private extractHead($: cheerio.CheerioAPI): string {
    const $head = $('head').clone();
    $head.find('style, link[rel="stylesheet"], script').remove();
    return $head.html() || '';
  }

  /**
   * Extract body content
   */
  private extractBody($: cheerio.CheerioAPI): string {
    return $('body').html() || $('body').text() || '';
  }

  /**
   * Extract all style information
   */
  private extractStyles($: cheerio.CheerioAPI): StyleInfo[] {
    const styles: StyleInfo[] = [];

    // Inline styles
    $('style').each((_, element) => {
      const $style = $(element);
      const content = $style.html() || '';
      const type = $style.attr('type') || '';
      
      let lang: StyleInfo['lang'] = 'css';
      if (type.includes('scss') || type.includes('sass')) {
        lang = 'scss';
      } else if (type.includes('less')) {
        lang = 'less';
      }

      styles.push({
        content,
        lang,
      });
    });

    return styles;
  }

  /**
   * Extract all script information
   */
  private extractScripts($: cheerio.CheerioAPI): ScriptInfo[] {
    const scripts: ScriptInfo[] = [];

    $('script').each((_, element) => {
      const $script = $(element);
      const content = $script.html() || '';
      const src = $script.attr('src');
      const type = $script.attr('type') as ScriptInfo['type'];
      
      let lang: ScriptInfo['lang'] = 'js';
      if (type === 'module' || content.includes('import ') || content.includes('export ')) {
        lang = 'js'; // ES modules
      }
      if (content.includes(': ') && (content.includes('interface ') || content.includes(': string') || content.includes(': number'))) {
        lang = 'ts';
      }

      scripts.push({
        content,
        type: type || 'text/javascript',
        lang,
        src,
      });
    });

    return scripts;
  }

  /**
   * Extract meta tags
   */
  private extractMeta($: cheerio.CheerioAPI): MetaInfo[] {
    const meta: MetaInfo[] = [];

    $('meta').each((_, element) => {
      const $meta = $(element);
      const attrs = $meta.attr() || {};
      meta.push({
        name: attrs.name,
        content: attrs.content,
        charset: attrs.charset,
        ...attrs,
      });
    });

    return meta;
  }

  /**
   * Extract link tags
   */
  private extractLinks($: cheerio.CheerioAPI): LinkInfo[] {
    const links: LinkInfo[] = [];

    $('link').each((_, element) => {
      const $link = $(element);
      const attrs = $link.attr() || {};
      links.push({
        rel: attrs.rel,
        href: attrs.href,
        type: attrs.type,
        ...attrs,
      });
    });

    return links;
  }

  /**
   * Extract all element IDs (potential Vue refs)
   */
  extractIds(html: string): string[] {
    const $ = cheerio.load(html);
    const ids: string[] = [];
    
    $('[id]').each((_, element) => {
      const id = $(element).attr('id');
      if (id) {
        ids.push(id);
      }
    });

    return ids;
  }

  /**
   * Extract all class names
   */
  extractClasses(html: string): string[] {
    const $ = cheerio.load(html);
    const classes = new Set<string>();
    
    $('[class]').each((_, element) => {
      const classAttr = $(element).attr('class');
      if (classAttr) {
        classAttr.split(/\s+/).forEach(cls => {
          if (cls) classes.add(cls);
        });
      }
    });

    return Array.from(classes);
  }

  /**
   * Extract inline event handlers (onclick, onchange, etc.)
   */
  extractInlineEventHandlers(html: string): Array<{ element: string; event: string; handler: string }> {
    const $ = cheerio.load(html);
    const handlers: Array<{ element: string; event: string; handler: string }> = [];
    const eventAttributes = [
      'onclick', 'onchange', 'oninput', 'onsubmit', 'onfocus', 'onblur',
      'onkeydown', 'onkeyup', 'onkeypress', 'onload', 'onerror',
      'onmousedown', 'onmouseup', 'onmouseover', 'onmouseout',
    ];

    $('*').each((_, element) => {
      const $el = $(element);
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const tagName = (element as any).tagName?.toLowerCase() || '';
      
      eventAttributes.forEach(attr => {
        const value = $el.attr(attr);
        if (value) {
          handlers.push({
            element: tagName,
            event: attr.replace('on', ''),
            handler: value,
          });
        }
      });
    });

    return handlers;
  }

  /**
   * Extract form elements with their attributes
   */
  extractFormElements(html: string): Array<{
    tagName: string;
    name?: string;
    type?: string;
    id?: string;
    placeholder?: string;
  }> {
    const $ = cheerio.load(html);
    const formElements: Array<{
      tagName: string;
      name?: string;
      type?: string;
      id?: string;
      placeholder?: string;
    }> = [];

    $('input, select, textarea, button, form').each((_, element) => {
      const $el = $(element);
      formElements.push({
        tagName: element.tagName?.toLowerCase() || '',
        name: $el.attr('name'),
        type: $el.attr('type'),
        id: $el.attr('id'),
        placeholder: $el.attr('placeholder'),
      });
    });

    return formElements;
  }
}

export function createHTMLParser(): HTMLParser {
  return new HTMLParser();
}
