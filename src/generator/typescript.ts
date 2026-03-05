import type {
  ParsedHTML,
  VueComponentInfo,
  PropInfo,
  DataInfo,
} from '../types';
import { toCamelCase } from '../utils';

/**
 * TypeScript Type Generator
 * Generates TypeScript interfaces and type definitions for Vue components
 */
export class TypeScriptGenerator {
  /**
   * Generate interfaces for a component
   */
  generateInterfaces(componentName: string, parsed: ParsedHTML): string {
    const lines: string[] = [];
    
    // Props interface
    const propsInterface = this.generatePropsInterface(componentName, parsed);
    if (propsInterface) {
      lines.push(propsInterface);
    }
    
    // Emits interface
    const emitsInterface = this.generateEmitsInterface(componentName, parsed);
    if (emitsInterface) {
      lines.push(emitsInterface);
    }
    
    return lines.join('\n');
  }

  /**
   * Generate interfaces from component info
   */
  generateInterfacesFromComponent(
    componentName: string,
    componentInfo: VueComponentInfo | null
  ): string {
    if (!componentInfo) return '';
    
    const lines: string[] = [];
    
    // Props interface
    if (componentInfo.props.length > 0) {
      lines.push(this.generatePropsInterfaceFromInfo(componentName, componentInfo.props));
    }
    
    // Emits interface
    if (componentInfo.emits.length > 0) {
      lines.push(this.generateEmitsInterfaceFromInfo(componentName, componentInfo.emits));
    }
    
    return lines.join('\n');
  }

  /**
   * Generate props interface from parsed HTML
   */
  generatePropsInterface(componentName: string, parsed: ParsedHTML): string {
    const props = this.inferPropsFromHTML(parsed);
    
    if (props.length === 0) {
      return '';
    }
    
    const lines: string[] = [];
    lines.push(`export interface ${componentName}Props {`);
    
    props.forEach(prop => {
      const optional = prop.required ? '' : '?';
      lines.push(`  /** ${prop.description || prop.name} */`);
      lines.push(`  ${prop.name}${optional}: ${prop.type};`);
    });
    
    lines.push('}');
    
    return lines.join('\n');
  }

  /**
   * Generate props interface from component info
   */
  private generatePropsInterfaceFromInfo(
    componentName: string,
    props: PropInfo[]
  ): string {
    const lines: string[] = [];
    lines.push(`export interface ${componentName}Props {`);
    
    props.forEach(prop => {
      const optional = prop.required ? '' : '?';
      const type = this.mapToTypeScript(prop.type);
      lines.push(`  ${prop.name}${optional}: ${type};`);
    });
    
    lines.push('}');
    
    return lines.join('\n');
  }

  /**
   * Generate emits interface from parsed HTML
   */
  generateEmitsInterface(componentName: string, parsed: ParsedHTML): string {
    const emits = this.inferEmitsFromHTML(parsed);
    
    if (emits.length === 0) {
      return '';
    }
    
    const lines: string[] = [];
    lines.push(`export interface ${componentName}Emits {`);
    
    emits.forEach(emit => {
      lines.push(`  /** ${emit.description || emit.name} */`);
      lines.push(`  (e: '${emit.name}'${emit.payload ? `, payload: ${emit.payload}` : ''}): void;`);
    });
    
    lines.push('}');
    
    return lines.join('\n');
  }

  /**
   * Generate emits interface from component info
   */
  private generateEmitsInterfaceFromInfo(
    componentName: string,
    emits: VueComponentInfo['emits']
  ): string {
    const lines: string[] = [];
    lines.push(`export interface ${componentName}Emits {`);
    
    emits.forEach(emit => {
      lines.push(`  (e: '${emit.name}'${emit.payload ? `, payload: ${emit.payload}` : ''}): void;`);
    });
    
    lines.push('}');
    
    return lines.join('\n');
  }

  /**
   * Infer props from HTML structure
   */
  private inferPropsFromHTML(parsed: ParsedHTML): Array<{
    name: string;
    type: string;
    required: boolean;
    description?: string;
  }> {
    const props: Array<{
      name: string;
      type: string;
      required: boolean;
      description?: string;
    }> = [];
    
    // Infer from form elements
    const formElements = this.extractFormElements(parsed.body);
    formElements.forEach(element => {
      if (element.name) {
        props.push({
          name: toCamelCase(element.name),
          type: this.inferInputType(element.type || 'text'),
          required: false,
          description: `Form field: ${element.name}`,
        });
      }
    });
    
    // Infer from data attributes
    const dataAttributes = this.extractDataAttributes(parsed.body);
    dataAttributes.forEach(attr => {
      props.push({
        name: toCamelCase(attr.name.replace(/^data-/, '')),
        type: 'string',
        required: false,
        description: `Data attribute: ${attr.name}`,
      });
    });
    
    return this.deduplicateProps(props);
  }

  /**
   * Infer emits from HTML structure
   */
  private inferEmitsFromHTML(parsed: ParsedHTML): Array<{
    name: string;
    payload?: string;
    description?: string;
  }> {
    const emits: Array<{
      name: string;
      payload?: string;
      description?: string;
    }> = [];
    
    // Infer from form submissions
    if (parsed.body.includes('<form') || parsed.body.includes('type="submit"')) {
      emits.push({
        name: 'submit',
        payload: 'FormData',
        description: 'Form submission event',
      });
    }
    
    // Infer from input events
    if (parsed.body.includes('oninput') || parsed.body.includes('@input')) {
      emits.push({
        name: 'input',
        payload: 'string | Event',
        description: 'Input change event',
      });
    }
    
    // Infer from change events
    if (parsed.body.includes('onchange') || parsed.body.includes('@change')) {
      emits.push({
        name: 'change',
        payload: 'Event',
        description: 'Change event',
      });
    }
    
    return emits;
  }

  /**
   * Extract form elements from HTML
   */
  private extractFormElements(html: string): Array<{
    name?: string;
    type?: string;
  }> {
    const elements: Array<{ name?: string; type?: string }> = [];
    const inputRegex = /<input[^>]*>/gi;
    const selectRegex = /<select[^>]*>/gi;
    const textareaRegex = /<textarea[^>]*>/gi;
    
    let match;
    
    // Process inputs
    while ((match = inputRegex.exec(html)) !== null) {
      const nameMatch = match[0].match(/name=["']([^"']+)["']/);
      const typeMatch = match[0].match(/type=["']([^"']+)["']/);
      elements.push({
        name: nameMatch ? nameMatch[1] : undefined,
        type: typeMatch ? typeMatch[1] : 'text',
      });
    }
    
    // Process selects
    while ((match = selectRegex.exec(html)) !== null) {
      const nameMatch = match[0].match(/name=["']([^"']+)["']/);
      elements.push({
        name: nameMatch ? nameMatch[1] : undefined,
        type: 'select',
      });
    }
    
    // Process textareas
    while ((match = textareaRegex.exec(html)) !== null) {
      const nameMatch = match[0].match(/name=["']([^"']+)["']/);
      elements.push({
        name: nameMatch ? nameMatch[1] : undefined,
        type: 'textarea',
      });
    }
    
    return elements;
  }

  /**
   * Extract data attributes from HTML
   */
  private extractDataAttributes(html: string): Array<{ name: string }> {
    const attributes: Array<{ name: string }> = [];
    const dataAttrRegex = /data-[\w-]+/gi;
    const seen = new Set<string>();
    
    let match;
    while ((match = dataAttrRegex.exec(html)) !== null) {
      if (!seen.has(match[0])) {
        seen.add(match[0]);
        attributes.push({ name: match[0] });
      }
    }
    
    return attributes;
  }

  /**
   * Infer TypeScript type from input type
   */
  private inferInputType(inputType: string): string {
    const typeMap: Record<string, string> = {
      text: 'string',
      password: 'string',
      email: 'string',
      number: 'number',
      tel: 'string',
      url: 'string',
      date: 'string',
      datetime: 'string',
      'datetime-local': 'string',
      time: 'string',
      checkbox: 'boolean',
      radio: 'string',
      file: 'File | FileList',
      hidden: 'string',
      search: 'string',
      range: 'number',
      color: 'string',
      month: 'string',
      week: 'string',
      select: 'string | string[]',
      textarea: 'string',
    };
    
    return typeMap[inputType] || 'string';
  }

  /**
   * Map Vue prop type to TypeScript type
   */
  private mapToTypeScript(vueType: string): string {
    const typeMap: Record<string, string> = {
      String: 'string',
      Number: 'number',
      Boolean: 'boolean',
      Array: 'unknown[]',
      Object: 'Record<string, unknown>',
      Function: '(...args: unknown[]) => unknown',
      Date: 'Date',
      RegExp: 'RegExp',
      Symbol: 'symbol',
      BigInt: 'bigint',
      any: 'unknown',
    };
    
    return typeMap[vueType] || vueType;
  }

  /**
   * Deduplicate props
   */
  private deduplicateProps(props: Array<{
    name: string;
    type: string;
    required: boolean;
    description?: string;
  }>): Array<{
    name: string;
    type: string;
    required: boolean;
    description?: string;
  }> {
    const seen = new Map<string, { name: string; type: string; required: boolean; description?: string }>();
    
    props.forEach(prop => {
      const existing = seen.get(prop.name);
      if (!existing) {
        seen.set(prop.name, prop);
      } else {
        // Merge types if different
        if (existing.type !== prop.type) {
          seen.set(prop.name, {
            ...existing,
            type: `${existing.type} | ${prop.type}`,
          });
        }
      }
    });
    
    return Array.from(seen.values());
  }

  /**
   * Generate reactive interface for data
   */
  generateReactiveInterface(componentName: string, data: DataInfo[]): string {
    if (data.length === 0) return '';
    
    const lines: string[] = [];
    lines.push(`export interface ${componentName}Data {`);
    
    data.forEach(item => {
      const type = this.mapToTypeScript(item.type);
      lines.push(`  ${item.name}: ${type};`);
    });
    
    lines.push('}');
    
    return lines.join('\n');
  }

  /**
   * Generate component type with generic props
   */
  generateComponentType(
    componentName: string,
    hasProps: boolean,
    hasEmits: boolean
  ): string {
    let type = `typeof ${componentName}`;
    
    if (hasProps || hasEmits) {
      const generics: string[] = [];
      if (hasProps) generics.push(`${componentName}Props`);
      if (hasEmits) generics.push(`${componentName}Emits`);
      type = `DefineComponent<${generics.join(', ')}>`;
    }
    
    return type;
  }

  /**
   * Generate defineProps with types
   */
  generateDefineProps(_componentName: string, props: PropInfo[]): string {
    if (props.length === 0) {
      return 'const props = defineProps();';
    }
    
    const lines: string[] = [];
    
    // Runtime declaration
    lines.push('const props = defineProps({');
    props.forEach(prop => {
      lines.push(`  ${prop.name}: {`);
      lines.push(`    type: ${prop.type === 'any' ? 'Object' : prop.type} as PropType<${this.mapToTypeScript(prop.type)}>,`);
      if (prop.required) lines.push('    required: true,');
      if (prop.default !== undefined) {
        lines.push(`    default: ${prop.default},`);
      }
      lines.push('  },');
    });
    lines.push('});');
    
    return lines.join('\n');
  }

  /**
   * Generate defineEmits with types
   */
  generateDefineEmits(
    componentName: string,
    emits: VueComponentInfo['emits']
  ): string {
    if (emits.length === 0) {
      return 'const emit = defineEmits();';
    }
    
    const lines: string[] = [];
    
    // Type-based declaration
    lines.push(`interface ${componentName}Emits {`);
    emits.forEach(emit => {
      lines.push(`  (e: '${emit.name}'${emit.payload ? `, payload: ${emit.payload}` : ''}): void;`);
    });
    lines.push('}');
    lines.push('');
    lines.push('const emit = defineEmits<${componentName}Emits>();');
    
    return lines.join('\n');
  }
}

export function createTypeScriptGenerator(): TypeScriptGenerator {
  return new TypeScriptGenerator();
}
