import { parse as parseVue, SFCDescriptor, SFCScriptBlock, SFCStyleBlock } from '@vue/compiler-sfc';
import type { ParsedVueSFC, ScriptSection, StyleSection, CustomBlock } from '../types';

/**
 * Vue SFC Parser - Parses Vue single file components
 */
export class VueParser {
  /**
   * Parse Vue SFC content
   */
  parse(source: string, sourcePath?: string): ParsedVueSFC {
    const { descriptor } = parseVue(source, {
      filename: sourcePath || 'anonymous.vue',
    });

    return this.extractFromDescriptor(descriptor, sourcePath);
  }

  /**
   * Extract parsed information from SFC descriptor
   */
  private extractFromDescriptor(
    descriptor: SFCDescriptor,
    sourcePath?: string
  ): ParsedVueSFC {
    const result: ParsedVueSFC = {
      template: descriptor.template?.content,
      script: this.extractScriptSection(descriptor.script),
      scriptSetup: this.extractScriptSection(descriptor.scriptSetup),
      styles: this.extractStyles(descriptor.styles),
      customBlocks: this.extractCustomBlocks(descriptor.customBlocks),
      sourcePath,
    };

    return result;
  }

  /**
   * Extract script section information
   */
  private extractScriptSection(block: SFCScriptBlock | null): ScriptSection | undefined {
    if (!block) return undefined;

    return {
      content: block.content,
      lang: (block.lang as ScriptSection['lang']) || 'js',
      setup: !!block.setup,
      src: block.src,
    };
  }

  /**
   * Extract style sections
   */
  private extractStyles(styles: SFCStyleBlock[]): StyleSection[] {
    return styles.map((style) => ({
      content: style.content,
      scoped: style.scoped,
      lang: (style.lang as StyleSection['lang']) || 'css',
      module: typeof style.module === 'string' ? style.module : !!style.module,
    }));
  }

  /**
   * Extract custom blocks
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  private extractCustomBlocks(blocks: any[]): CustomBlock[] {
    return blocks.map((block) => ({
      type: block.type,
      content: block.content,
      attrs: block.attrs as Record<string, string>,
    }));
  }

  /**
   * Check if Vue file uses Options API
   */
  isOptionsAPI(parsed: ParsedVueSFC): boolean {
    if (!parsed.script) return false;
    const content = parsed.script.content;
    
    return (
      content.includes('export default {') ||
      content.includes('export default Vue.extend') ||
      content.includes('Vue.component') ||
      content.includes('new Vue(')
    );
  }

  /**
   * Check if Vue file uses Composition API
   */
  isCompositionAPI(parsed: ParsedVueSFC): boolean {
    if (parsed.scriptSetup) return true;
    if (!parsed.script) return false;
    
    const content = parsed.script.content;
    return (
      content.includes('setup(') ||
      content.includes('setup (') ||
      content.includes('import { ref') ||
      content.includes('import {reactive') ||
      content.includes('import { computed') ||
      content.includes('import {use')
    );
  }

  /**
   * Check if Vue file uses TypeScript
   */
  isTypeScript(parsed: ParsedVueSFC): boolean {
    return (
      parsed.script?.lang === 'ts' ||
      parsed.scriptSetup?.lang === 'ts' ||
      false
    );
  }

  /**
   * Detect Vue version (2 or 3)
   */
  detectVueVersion(parsed: ParsedVueSFC): 2 | 3 {
    const scriptContent = parsed.script?.content || parsed.scriptSetup?.content || '';
    
    // Vue 3 specific patterns
    if (
      scriptContent.includes('defineComponent') ||
      scriptContent.includes('<script setup') ||
      scriptContent.includes('import { ref') ||
      scriptContent.includes('import { reactive') ||
      scriptContent.includes('useRouter') ||
      scriptContent.includes('useStore')
    ) {
      return 3;
    }
    
    // Vue 2 specific patterns
    if (
      scriptContent.includes('Vue.extend') ||
      scriptContent.includes('new Vue(') ||
      scriptContent.includes('this.$') ||
      scriptContent.includes('beforeDestroy') ||
      scriptContent.includes('destroyed')
    ) {
      return 2;
    }
    
    // Default to Vue 3 for modern syntax
    return 3;
  }

  /**
   * Extract component imports
   */
  extractImports(parsed: ParsedVueSFC): Array<{ source: string; specifiers: string[] }> {
    const imports: Array<{ source: string; specifiers: string[] }> = [];
    const scriptContent = [parsed.script?.content, parsed.scriptSetup?.content]
      .filter(Boolean)
      .join('\n');
    
    const importRegex = /import\s+(?:\{([^}]+)\}|([^\s{]+))\s+from\s+['"]([^'"]+)['"]/g;
    let match;
    
    while ((match = importRegex.exec(scriptContent)) !== null) {
      const specifiers = match[1] 
        ? match[1].split(',').map(s => s.trim())
        : [match[2]];
      imports.push({
        source: match[3],
        specifiers: specifiers.filter(Boolean),
      });
    }
    
    return imports;
  }

  /**
   * Extract component registrations
   */
  extractComponentRegistrations(parsed: ParsedVueSFC): string[] {
    const components: string[] = [];
    const scriptContent = parsed.script?.content || '';
    
    // Components option
    const componentsMatch = scriptContent.match(/components\s*:\s*\{([^}]+)\}/);
    if (componentsMatch) {
      const componentNames = componentsMatch[1].match(/(\w+)/g);
      if (componentNames) {
        components.push(...componentNames);
      }
    }
    
    // Vue.component registrations
    const vueComponentRegex = /Vue\.component\s*\(\s*['"](\w+)['"]/g;
    let match;
    while ((match = vueComponentRegex.exec(scriptContent)) !== null) {
      components.push(match[1]);
    }
    
    return components;
  }
}

export function createVueParser(): VueParser {
  return new VueParser();
}
