import type {
  ParsedVueSFC,
  ConvertOptions,
  ConversionResult,
  ElementPlusComponent,
  VueComponentInfo,
} from '../types';
import { VueParser } from '../parser';
import { TypeScriptGenerator } from '../generator';
import { unique, toPascalCase } from '../utils';

/**
 * Vue Upgrader - Upgrades older Vue files to Vue3 + TypeScript + Element Plus
 */
export class VueUpgrader {
  private vueParser: VueParser;
  private tsGenerator: TypeScriptGenerator;
  private options: ConvertOptions;

  constructor(options: ConvertOptions = {}) {
    this.options = {
      typescript: true,
      elementPlus: true,
      prettier: true,
      ...options,
    };
    this.vueParser = new VueParser();
    this.tsGenerator = new TypeScriptGenerator();
  }

  /**
   * Upgrade Vue SFC to Vue3 + TypeScript + Element Plus
   */
  upgrade(
    source: string,
    fileName: string,
    outputPath: string
  ): ConversionResult {
    const warnings: string[] = [];
    const errors: string[] = [];

    // Parse existing Vue file
    const parsed = this.vueParser.parse(source, fileName);
    
    // Detect Vue version
    const vueVersion = this.vueParser.detectVueVersion(parsed);
    if (vueVersion === 2) {
      warnings.push('Detected Vue 2 syntax, upgrading to Vue 3');
    }

    // Check if already using TypeScript
    const isAlreadyTS = this.vueParser.isTypeScript(parsed);
    if (isAlreadyTS && this.options.typescript) {
      warnings.push('Already using TypeScript');
    }

    // Check API style
    const isOptionsAPI = this.vueParser.isOptionsAPI(parsed);
    const isCompositionAPI = this.vueParser.isCompositionAPI(parsed);

    // Extract component info for Options API conversion
    let componentInfo: VueComponentInfo | null = null;
    if (isOptionsAPI && !isCompositionAPI) {
      componentInfo = this.extractComponentInfo(parsed);
      warnings.push('Converting Options API to Composition API with <script setup>');
    }

    // Convert template
    const { template, elementPlusComponents } = this.upgradeTemplate(
      parsed.template || '',
      warnings
    );

    // Generate script setup
    const script = this.generateScriptSetup(
      fileName,
      parsed,
      componentInfo,
      elementPlusComponents,
      warnings
    );

    // Generate styles
    const styles = this.upgradeStyles(parsed.styles);

    // Combine into SFC
    const content = this.combineSFC(template, script, styles);

    return {
      content,
      outputPath,
      elementPlusComponents,
      interfaces: this.tsGenerator.generateInterfacesFromComponent(
        toPascalCase(fileName.replace('.vue', '')),
        componentInfo
      ),
      warnings,
      errors,
    };
  }

  /**
   * Extract component information from Options API
   */
  private extractComponentInfo(parsed: ParsedVueSFC): VueComponentInfo {
    const scriptContent = parsed.script?.content || '';
    const info: VueComponentInfo = {
      name: '',
      props: [],
      emits: [],
      data: [],
      computed: [],
      methods: [],
      lifecycleHooks: [],
      imports: [],
      components: [],
      directives: [],
    };

    // Extract component name
    const nameMatch = scriptContent.match(/name\s*:\s*['"](\w+)['"]/);
    if (nameMatch) {
      info.name = nameMatch[1];
    }

    // Extract props
    info.props = this.extractProps(scriptContent);
    
    // Extract emits
    info.emits = this.extractEmits(scriptContent);
    
    // Extract data
    info.data = this.extractData(scriptContent);
    
    // Extract computed
    info.computed = this.extractComputed(scriptContent);
    
    // Extract methods
    info.methods = this.extractMethods(scriptContent);
    
    // Extract lifecycle hooks
    info.lifecycleHooks = this.extractLifecycleHooks(scriptContent);
    
    // Extract imports
    info.imports = this.extractImports(scriptContent);
    
    // Extract components
    info.components = this.extractComponents(scriptContent);

    return info;
  }

  /**
   * Extract props from Options API
   */
  private extractProps(scriptContent: string): VueComponentInfo['props'] {
    const props: VueComponentInfo['props'] = [];
    
    // Match props object
    const propsMatch = scriptContent.match(/props\s*:\s*\{([^}]+)\}/s);
    if (propsMatch) {
      const propsBlock = propsMatch[1];
      const propRegex = /(\w+)\s*:\s*\{([^}]+)\}/g;
      let match;
      
      while ((match = propRegex.exec(propsBlock)) !== null) {
        const name = match[1];
        const def = match[2];
        
        const typeMatch = def.match(/type\s*:\s*(\w+)/);
        const requiredMatch = def.match(/required\s*:\s*(true|false)/);
        const defaultMatch = def.match(/default\s*:\s*(?:['"]([^'"]+)['"]|(\w+))/);
        
        props.push({
          name,
          type: typeMatch ? typeMatch[1] : 'any',
          required: requiredMatch ? requiredMatch[1] === 'true' : false,
          default: defaultMatch ? (defaultMatch[1] || defaultMatch[2]) : undefined,
        });
      }
    }
    
    // Match props array
    const propsArrayMatch = scriptContent.match(/props\s*:\s*\[([^\]]+)\]/);
    if (propsArrayMatch) {
      const propNames = propsArrayMatch[1].match(/['"](\w+)['"]/g);
      if (propNames) {
        propNames.forEach(name => {
          props.push({
            name: name.replace(/['"]/g, ''),
            type: 'any',
          });
        });
      }
    }
    
    return props;
  }

  /**
   * Extract emits from Options API
   */
  private extractEmits(scriptContent: string): VueComponentInfo['emits'] {
    const emits: VueComponentInfo['emits'] = [];
    
    const emitsMatch = scriptContent.match(/emits\s*:\s*\[([^\]]+)\]/);
    if (emitsMatch) {
      const emitNames = emitsMatch[1].match(/['"](\w+)['"]/g);
      if (emitNames) {
        emitNames.forEach(name => {
          emits.push({
            name: name.replace(/['"]/g, ''),
          });
        });
      }
    }
    
    // Also check for $emit calls
    const emitCallRegex = /\$emit\s*\(\s*['"](\w+)['"]/g;
    let match: RegExpExecArray | null;
    while ((match = emitCallRegex.exec(scriptContent)) !== null) {
      if (!emits.find(e => e.name === match![1])) {
        emits.push({ name: match![1] });
      }
    }
    
    return emits;
  }

  /**
   * Extract data from Options API
   */
  private extractData(scriptContent: string): VueComponentInfo['data'] {
    const dataItems: VueComponentInfo['data'] = [];
    
    const dataMatch = scriptContent.match(/data\s*\(\s*\)\s*\{[^}]*return\s*\{([^}]+)\}/s);
    if (dataMatch) {
      const dataBlock = dataMatch[1];
      const dataRegex = /(\w+)\s*:\s*([^,}\n]+)/g;
      let match;
      
      while ((match = dataRegex.exec(dataBlock)) !== null) {
        dataItems.push({
          name: match[1],
          type: 'any',
          initialValue: match[2].trim(),
        });
      }
    }
    
    return dataItems;
  }

  /**
   * Extract computed properties from Options API
   */
  private extractComputed(scriptContent: string): VueComponentInfo['computed'] {
    const computed: VueComponentInfo['computed'] = [];
    
    const computedMatch = scriptContent.match(/computed\s*:\s*\{([^}]+(?:\{[^}]*\}[^}]*)*)\}/s);
    if (computedMatch) {
      const computedBlock = computedMatch[1];
      const computedRegex = /(\w+)\s*\([^)]*\)\s*\{([^}]+)\}/g;
      let match;
      
      while ((match = computedRegex.exec(computedBlock)) !== null) {
        computed.push({
          name: match[1],
          type: 'any',
          getter: match[2].trim(),
        });
      }
    }
    
    return computed;
  }

  /**
   * Extract methods from Options API
   */
  private extractMethods(scriptContent: string): VueComponentInfo['methods'] {
    const methods: VueComponentInfo['methods'] = [];
    
    const methodsMatch = scriptContent.match(/methods\s*:\s*\{([^}]+(?:\{[^}]*\}[^}]*)*)\}/s);
    if (methodsMatch) {
      const methodsBlock = methodsMatch[1];
      const methodRegex = /(\w+)\s*\(([^)]*)\)\s*\{([^}]+)\}/g;
      let match;
      
      while ((match = methodRegex.exec(methodsBlock)) !== null) {
        methods.push({
          name: match[1],
          params: match[2] ? match[2].split(',').map(p => p.trim()) : [],
          returnType: 'void',
          body: match[3].trim(),
        });
      }
    }
    
    return methods;
  }

  /**
   * Extract lifecycle hooks from Options API
   */
  private extractLifecycleHooks(scriptContent: string): VueComponentInfo['lifecycleHooks'] {
    const hooks: VueComponentInfo['lifecycleHooks'] = [];
    const hookMapping: Record<string, string> = {
      beforeCreate: 'onBeforeCreate',
      created: 'onCreated',
      beforeMount: 'onBeforeMount',
      mounted: 'onMounted',
      beforeUpdate: 'onBeforeUpdate',
      updated: 'onUpdated',
      beforeDestroy: 'onBeforeUnmount',
      destroyed: 'onUnmounted',
      activated: 'onActivated',
      deactivated: 'onDeactivated',
    };
    
    Object.entries(hookMapping).forEach(([oldHook, newHook]) => {
      const hookMatch = scriptContent.match(
        new RegExp(`${oldHook}\\s*\\(\\s*\\)\\s*\\{([^}]+)\\}`, 's')
      );
      if (hookMatch) {
        hooks.push({
          name: newHook,
          body: hookMatch[1].trim(),
        });
      }
    });
    
    return hooks;
  }

  /**
   * Extract imports from script
   */
  private extractImports(scriptContent: string): VueComponentInfo['imports'] {
    const imports: VueComponentInfo['imports'] = [];
    
    const importRegex = /import\s+(?:\{([^}]+)\}|([^\s{]+))\s+from\s+['"]([^'"]+)['"]/g;
    let match;
    
    while ((match = importRegex.exec(scriptContent)) !== null) {
      const specifiers = match[1]
        ? match[1].split(',').map(s => s.trim())
        : [match[2]];
      imports.push({
        source: match[3],
        specifiers: specifiers.filter(Boolean),
        isDefault: !!match[2] && !match[1],
      });
    }
    
    return imports;
  }

  /**
   * Extract component registrations
   */
  private extractComponents(scriptContent: string): string[] {
    const components: string[] = [];
    
    const componentsMatch = scriptContent.match(/components\s*:\s*\{([^}]+)\}/);
    if (componentsMatch) {
      const componentNames = componentsMatch[1].match(/(\w+)/g);
      if (componentNames) {
        components.push(...componentNames);
      }
    }
    
    return components;
  }

  /**
   * Upgrade template to Vue 3 syntax
   */
  private upgradeTemplate(
    template: string,
    warnings: string[]
  ): { template: string; elementPlusComponents: ElementPlusComponent[] } {
    let upgraded = template;
    const elementPlusComponents: ElementPlusComponent[] = [];

    // Convert v-on.native to emits
    if (upgraded.includes('.native')) {
      upgraded = upgraded.replace(/\.native/g, '');
      warnings.push('Removed .native modifier (deprecated in Vue 3)');
    }

    // Convert v-deep, /deep/, >>> to ::v-deep
    if (upgraded.includes('v-deep') || upgraded.includes('/deep/')) {
      upgraded = upgraded
        .replace(/\/deep\//g, '::v-deep')
        .replace(/>>> /g, '::v-deep ');
      warnings.push('Converted deep selectors to Vue 3 syntax');
    }

    // Convert slot-scope to v-slot
    if (upgraded.includes('slot-scope')) {
      upgraded = upgraded.replace(/slot-scope=/g, 'v-slot=');
      warnings.push('Converted slot-scope to v-slot');
    }

    // Convert slot attribute to v-slot
    const slotAttrRegex = /slot="([^"]+)"/g;
    upgraded = upgraded.replace(slotAttrRegex, (_, slotName) => {
      return `#${slotName}`;
    });

    // Identify and convert Element UI to Element Plus
    if (this.options.elementPlus) {
      const conversion = this.convertElementUIToElementPlus(upgraded);
      upgraded = conversion.template;
      elementPlusComponents.push(...conversion.components);
    }

    return { template: upgraded.trim(), elementPlusComponents };
  }

  /**
   * Convert Element UI components to Element Plus
   */
  private convertElementUIToElementPlus(
    template: string
  ): { template: string; components: ElementPlusComponent[] } {
    const components: ElementPlusComponent[] = [];
    let converted = template;

    // Element UI to Element Plus component mappings
    const componentMappings: Record<string, string> = {
      'el-upload': 'el-upload',
      'el-dialog': 'el-dialog',
      'el-form': 'el-form',
      'el-form-item': 'el-form-item',
      'el-input': 'el-input',
      'el-button': 'el-button',
      'el-select': 'el-select',
      'el-option': 'el-option',
      'el-checkbox': 'el-checkbox',
      'el-radio': 'el-radio',
      'el-switch': 'el-switch',
      'el-date-picker': 'el-date-picker',
      'el-table': 'el-table',
      'el-table-column': 'el-table-column',
      'el-pagination': 'el-pagination',
      'el-menu': 'el-menu',
      'el-menu-item': 'el-menu-item',
      'el-submenu': 'el-submenu',
      'el-tabs': 'el-tabs',
      'el-tab-pane': 'el-tab-pane',
      'el-tooltip': 'el-tooltip',
      'el-popover': 'el-popover',
      'el-badge': 'el-badge',
      'el-tag': 'el-tag',
      'el-alert': 'el-alert',
      'el-message': 'el-message',
      'el-notification': 'el-notification',
      'el-loading': 'el-loading',
      'el-icon': 'el-icon',
    };

    // Icon changes in Element Plus
    // Element Plus uses @element-plus/icons-vue
    const iconConversions: Record<string, string> = {
      'el-icon-edit': 'Edit',
      'el-icon-delete': 'Delete',
      'el-icon-search': 'Search',
      'el-icon-setting': 'Setting',
      'el-icon-user': 'User',
      'el-icon-phone': 'Phone',
      'el-icon-star-off': 'StarFilled',
      'el-icon-star-on': 'Star',
      'el-icon-close': 'Close',
      'el-icon-check': 'Check',
      'el-icon-plus': 'Plus',
      'el-icon-minus': 'Minus',
      'el-icon-arrow-up': 'ArrowUp',
      'el-icon-arrow-down': 'ArrowDown',
      'el-icon-arrow-left': 'ArrowLeft',
      'el-icon-arrow-right': 'ArrowRight',
    };

    // Track components used
    Object.keys(componentMappings).forEach(tag => {
      if (converted.includes(`<${tag}`) || converted.includes(`<${tag}>`)) {
        components.push({
          tag,
          importName: tag.split('-').map(part => 
            part.charAt(0).toUpperCase() + part.slice(1)
          ).join('').replace(/^El/, 'El'),
        });
      }
    });

    // Convert icon classes to icon components
    Object.entries(iconConversions).forEach(([oldIcon, newIcon]) => {
      if (converted.includes(oldIcon)) {
        converted = converted.replace(
          new RegExp(`<i class="${oldIcon}"></i>`, 'g'),
          `<el-icon><${newIcon} /></el-icon>`
        );
        converted = converted.replace(
          new RegExp(`class="${oldIcon}"`, 'g'),
          `<el-icon><${newIcon} /></el-icon>`
        );
        components.push({
          tag: 'el-icon',
          importName: 'ElIcon',
        });
        components.push({
          tag: newIcon.toLowerCase(),
          importName: newIcon,
        });
      }
    });

    // Property changes
    // value -> model-value
    converted = converted.replace(/\svalue=/g, ' model-value=');
    // v-model on custom components
    converted = converted.replace(/v-model:value=/g, 'v-model=');

    return { template: converted, components };
  }

  /**
   * Generate script setup section
   */
  private generateScriptSetup(
    fileName: string,
    _parsed: ParsedVueSFC,
    componentInfo: VueComponentInfo | null,
    elementPlusComponents: ElementPlusComponent[],
    _warnings: string[]
  ): string {
    const isTypeScript = this.options.typescript;
    const lines: string[] = [];
    const componentName = toPascalCase(fileName.replace('.vue', ''));

    // Vue imports
    const vueImports = ['defineComponent'];
    if (componentInfo) {
      if (componentInfo.data.length > 0) vueImports.push('ref', 'reactive');
      if (componentInfo.computed.length > 0) vueImports.push('computed');
      if (componentInfo.lifecycleHooks.length > 0) {
        componentInfo.lifecycleHooks.forEach(hook => {
          if (!vueImports.includes(hook.name)) {
            vueImports.push(hook.name);
          }
        });
      }
    }
    
    lines.push(`import { ${unique(vueImports).join(', ')} } from 'vue';`);

    // Element Plus imports
    if (this.options.elementPlus && elementPlusComponents.length > 0) {
      const uniqueComponents = unique(elementPlusComponents.map(c => c.importName));
      lines.push(`import { ${uniqueComponents.join(', ')} } from 'element-plus';`);
      
      // Icon imports
      const iconComponents = elementPlusComponents.filter(c => 
        !c.tag.startsWith('el-') && c.importName !== 'ElIcon'
      );
      if (iconComponents.length > 0) {
        lines.push(
          `import { ${iconComponents.map(c => c.importName).join(', ')} } from '@element-plus/icons-vue';`
        );
      }
    }

    lines.push('');

    // Props
    if (componentInfo && componentInfo.props.length > 0) {
      lines.push('// Props');
      if (isTypeScript) {
        lines.push(`interface ${componentName}Props {`);
        componentInfo.props.forEach(prop => {
          const optional = prop.required ? '' : '?';
          const type = prop.type === 'any' ? 'unknown' : prop.type;
          lines.push(`  ${prop.name}${optional}: ${type};`);
        });
        lines.push('}');
        lines.push('');
      }
      
      lines.push('const props = defineProps({');
      componentInfo.props.forEach(prop => {
        lines.push(`  ${prop.name}: {`);
        lines.push(`    type: ${prop.type === 'any' ? 'Object' : prop.type},`);
        if (prop.required) lines.push('    required: true,');
        if (prop.default) lines.push(`    default: ${prop.default},`);
        lines.push('  },');
      });
      lines.push('});');
      lines.push('');
    }

    // Emits
    if (componentInfo && componentInfo.emits.length > 0) {
      lines.push('// Emits');
      lines.push('const emit = defineEmits([');
      componentInfo.emits.forEach(e => {
        lines.push(`  '${e.name}',`);
      });
      lines.push(']);');
      lines.push('');
    }

    // Reactive data
    if (componentInfo && componentInfo.data.length > 0) {
      lines.push('// Reactive data');
      componentInfo.data.forEach(data => {
        if (isTypeScript) {
          lines.push(`const ${data.name} = ref${data.type !== 'any' ? `<${data.type}>` : ''}(${data.initialValue});`);
        } else {
          lines.push(`const ${data.name} = ref(${data.initialValue});`);
        }
      });
      lines.push('');
    }

    // Computed properties
    if (componentInfo && componentInfo.computed.length > 0) {
      lines.push('// Computed');
      componentInfo.computed.forEach(comp => {
        lines.push(`const ${comp.name} = computed(() => {`);
        lines.push(`  ${comp.getter}`);
        lines.push('});');
      });
      lines.push('');
    }

    // Methods
    if (componentInfo && componentInfo.methods.length > 0) {
      lines.push('// Methods');
      componentInfo.methods.forEach(method => {
        const params = method.params.join(', ');
        if (isTypeScript) {
          lines.push(`const ${method.name} = (${params}) => {`);
        } else {
          lines.push(`const ${method.name} = (${params}) => {`);
        }
        lines.push(`  ${method.body}`);
        lines.push('};');
      });
      lines.push('');
    }

    // Lifecycle hooks
    if (componentInfo && componentInfo.lifecycleHooks.length > 0) {
      lines.push('// Lifecycle hooks');
      componentInfo.lifecycleHooks.forEach(hook => {
        lines.push(`${hook.name}(() => {`);
        lines.push(`  ${hook.body}`);
        lines.push('});');
      });
      lines.push('');
    }

    return lines.join('\n');
  }

  /**
   * Upgrade styles
   */
  private upgradeStyles(styles: ParsedVueSFC['styles']): string {
    return styles
      .map(style => {
        let content = style.content;
        
        // Convert deep selectors
        content = content
          .replace(/\/deep\//g, '::v-deep')
          .replace(/>>>/g, '::v-deep')
          .replace(/::v-deep\s+([^{]+)/g, '::v-deep $1');
        
        const lang = style.lang !== 'css' ? ` lang="${style.lang}"` : '';
        const scoped = style.scoped ? ' scoped' : '';
        
        return `<style${lang}${scoped}>\n${content}\n</style>`;
      })
      .join('\n\n');
  }

  /**
   * Combine all sections into SFC
   */
  private combineSFC(template: string, script: string, styles: string): string {
    let sfc = `<template>\n${this.indent(template, 2)}\n</template>\n\n`;
    const lang = this.options.typescript ? ' lang="ts"' : '';
    sfc += `<script setup${lang}>\n${script}\n</script>`;
    
    if (styles) {
      sfc += `\n\n${styles}`;
    }

    return sfc;
  }

  /**
   * Indent text
   */
  private indent(text: string, spaces: number): string {
    const prefix = ' '.repeat(spaces);
    return text.split('\n').map(line => prefix + line).join('\n');
  }
}

export function createVueUpgrader(options?: ConvertOptions): VueUpgrader {
  return new VueUpgrader(options);
}
