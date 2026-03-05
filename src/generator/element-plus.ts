import * as cheerio from 'cheerio';
import type { ElementPlusComponent } from '../types';

/**
 * HTML Element to Element Plus Component Mappings
 */
const ELEMENT_MAPPINGS: Record<string, { tag: string; importName: string; propsMap?: Record<string, string> }> = {
  // Form elements
  input: { tag: 'el-input', importName: 'ElInput' },
  textarea: { tag: 'el-input', importName: 'ElInput', propsMap: { type: 'type="textarea"' } },
  select: { tag: 'el-select', importName: 'ElSelect' },
  option: { tag: 'el-option', importName: 'ElOption' },
  checkbox: { tag: 'el-checkbox', importName: 'ElCheckbox' },
  radio: { tag: 'el-radio', importName: 'ElRadio' },
  button: { tag: 'el-button', importName: 'ElButton' },
  'input[type="submit"]': { tag: 'el-button', importName: 'ElButton', propsMap: { type: 'type="primary"' } },
  'input[type="reset"]': { tag: 'el-button', importName: 'ElButton', propsMap: { type: 'type="default"' } },
  
  // Layout elements
  form: { tag: 'el-form', importName: 'ElForm' },
  'form > div': { tag: 'el-form-item', importName: 'ElFormItem' },
  
  // Data display
  table: { tag: 'el-table', importName: 'ElTable' },
  tr: { tag: 'el-table-column', importName: 'ElTableColumn' },
  
  // Navigation
  nav: { tag: 'el-menu', importName: 'ElMenu' },
  'nav > a': { tag: 'el-menu-item', importName: 'ElMenuItem' },
  
  // Feedback
  alert: { tag: 'el-alert', importName: 'ElAlert' },
  dialog: { tag: 'el-dialog', importName: 'ElDialog' },
  
  // Other
  badge: { tag: 'el-badge', importName: 'ElBadge' },
  tag: { tag: 'el-tag', importName: 'ElTag' },
  tooltip: { tag: 'el-tooltip', importName: 'ElTooltip' },
  popover: { tag: 'el-popover', importName: 'ElPopover' },
  switch: { tag: 'el-switch', importName: 'ElSwitch' },
  slider: { tag: 'el-slider', importName: 'ElSlider' },
  progress: { tag: 'el-progress', importName: 'ElProgress' },
  pagination: { tag: 'el-pagination', importName: 'ElPagination' },
  tabs: { tag: 'el-tabs', importName: 'ElTabs' },
  tab: { tag: 'el-tab-pane', importName: 'ElTabPane' },
  card: { tag: 'el-card', importName: 'ElCard' },
  container: { tag: 'el-container', importName: 'ElContainer' },
  header: { tag: 'el-header', importName: 'ElHeader' },
  footer: { tag: 'el-footer', importName: 'ElFooter' },
  aside: { tag: 'el-aside', importName: 'ElAside' },
  main: { tag: 'el-main', importName: 'ElMain' },
  row: { tag: 'el-row', importName: 'ElRow' },
  col: { tag: 'el-col', importName: 'ElCol' },
  divider: { tag: 'el-divider', importName: 'ElDivider' },
  link: { tag: 'el-link', importName: 'ElLink' },
  icon: { tag: 'el-icon', importName: 'ElIcon' },
  avatar: { tag: 'el-avatar', importName: 'ElAvatar' },
  empty: { tag: 'el-empty', importName: 'ElEmpty' },
  skeleton: { tag: 'el-skeleton', importName: 'ElSkeleton' },
  image: { tag: 'el-image', importName: 'ElImage' },
  calendar: { tag: 'el-calendar', importName: 'ElCalendar' },
  timeline: { tag: 'el-timeline', importName: 'ElTimeline' },
  'timeline-item': { tag: 'el-timeline-item', importName: 'ElTimelineItem' },
  collapse: { tag: 'el-collapse', importName: 'ElCollapse' },
  'collapse-item': { tag: 'el-collapse-item', importName: 'ElCollapseItem' },
  carousel: { tag: 'el-carousel', importName: 'ElCarousel' },
  'carousel-item': { tag: 'el-carousel-item', importName: 'ElCarouselItem' },
  steps: { tag: 'el-steps', importName: 'ElSteps' },
  step: { tag: 'el-step', importName: 'ElStep' },
  dropdown: { tag: 'el-dropdown', importName: 'ElDropdown' },
  'dropdown-menu': { tag: 'el-dropdown-menu', importName: 'ElDropdownMenu' },
  'dropdown-item': { tag: 'el-dropdown-item', importName: 'ElDropdownItem' },
  breadcrumb: { tag: 'el-breadcrumb', importName: 'ElBreadcrumb' },
  'breadcrumb-item': { tag: 'el-breadcrumb-item', importName: 'ElBreadcrumbItem' },
  tree: { tag: 'el-tree', importName: 'ElTree' },
  cascader: { tag: 'el-cascader', importName: 'ElCascader' },
  transfer: { tag: 'el-transfer', importName: 'ElTransfer' },
  datepicker: { tag: 'el-date-picker', importName: 'ElDatePicker' },
  timepicker: { tag: 'el-time-picker', importName: 'ElTimePicker' },
  datetimepicker: { tag: 'el-date-picker', importName: 'ElDatePicker', propsMap: { type: 'type="datetime"' } },
  colorpicker: { tag: 'el-color-picker', importName: 'ElColorPicker' },
  rate: { tag: 'el-rate', importName: 'ElRate' },
  inputnumber: { tag: 'el-input-number', importName: 'ElInputNumber' },
  selectv2: { tag: 'el-select-v2', importName: 'ElSelectV2' },
  treev2: { tag: 'el-tree-v2', importName: 'ElTreeV2' },
  autocomplete: { tag: 'el-autocomplete', importName: 'ElAutocomplete' },
  mention: { tag: 'el-mention', importName: 'ElMention' },
};

/**
 * Element Plus Component Generator
 * Handles conversion of HTML elements to Element Plus components
 */
export class ElementPlusGenerator {
  private customMappings: Record<string, { tag: string; importName: string; propsMap?: Record<string, string> }>;
  
  constructor(customMappings?: Record<string, string>) {
    this.customMappings = {};
    
    if (customMappings) {
      Object.entries(customMappings).forEach(([element, component]) => {
        const importName = 'El' + component.replace(/^el-/, '').split('-').map(
          part => part.charAt(0).toUpperCase() + part.slice(1)
        ).join('');
        this.customMappings[element] = { tag: component, importName };
      });
    }
  }

  /**
   * Convert an HTML element to Element Plus component
   */
  convertToElementPlus(
    $el: cheerio.Cheerio<any>,
    tagName: string,
    $: cheerio.CheerioAPI
  ): ElementPlusComponent | null {
    // Check custom mappings first
    const customMapping = this.customMappings[tagName];
    if (customMapping) {
      return this.applyMapping($el, tagName, customMapping, $);
    }
    
    // Check if already an Element Plus component
    if (tagName.startsWith('el-')) {
      return {
        tag: tagName,
        importName: this.getImportName(tagName),
        originalElement: tagName,
      };
    }
    
    // Check built-in mappings
    const mapping = ELEMENT_MAPPINGS[tagName];
    if (mapping) {
      return this.applyMapping($el, tagName, mapping, $);
    }
    
    // Check with type attribute
    const type = $el.attr('type');
    if (type) {
      const typedMapping = ELEMENT_MAPPINGS[`${tagName}[type="${type}"]`];
      if (typedMapping) {
        return this.applyMapping($el, tagName, typedMapping, $);
      }
    }
    
    return null;
  }

  /**
   * Apply element mapping
   */
  private applyMapping(
    $el: cheerio.Cheerio<any>,
    tagName: string,
    mapping: { tag: string; importName: string; propsMap?: Record<string, string> },
    $: cheerio.CheerioAPI
  ): ElementPlusComponent {
    // Transform element
    this.transformElement($el, mapping, $);
    
    return {
      tag: mapping.tag,
      importName: mapping.importName,
      originalElement: tagName,
      propsTransformation: mapping.propsMap,
    };
  }

  /**
   * Transform HTML element to Element Plus component
   */
  private transformElement(
    $el: cheerio.Cheerio<any>,
    mapping: { tag: string; importName: string; propsMap?: Record<string, string> },
    _$: cheerio.CheerioAPI
  ): void {
    // Change tag name
    const element = $el[0];
    if (element && element.tagName) {
      element.tagName = mapping.tag;
    }
    
    // Apply props transformation
    if (mapping.propsMap) {
      Object.entries(mapping.propsMap).forEach(([_key, value]) => {
        if (value.includes('=')) {
          // Add new prop
          const [propName, propValue] = value.split('=');
          $el.attr(propName, propValue.replace(/"/g, ''));
        }
      });
    }
    
    // Transform common attributes
    this.transformCommonAttributes($el);
  }

  /**
   * Transform common HTML attributes to Element Plus attributes
   */
  private transformCommonAttributes($el: cheerio.Cheerio<any>): void {
    // disabled -> :disabled
    const disabled = $el.attr('disabled');
    if (disabled !== undefined) {
      $el.attr(':disabled', disabled === 'disabled' || disabled === '' ? 'true' : disabled);
      $el.removeAttr('disabled');
    }
    
    // readonly -> :readonly
    const readonly = $el.attr('readonly');
    if (readonly !== undefined) {
      $el.attr(':readonly', readonly === 'readonly' || readonly === '' ? 'true' : readonly);
      $el.removeAttr('readonly');
    }
    
    // placeholder remains same
    
    // Transform v-model for form elements
    const name = $el.attr('name');
    if (name && !$el.attr('v-model')) {
      $el.attr('v-model', `formData.${name}`);
    }
    
    // size attribute
    const size = $el.attr('size');
    if (size && !['large', 'default', 'small'].includes(size)) {
      // Map HTML size to Element Plus size
      const sizeMap: Record<string, string> = {
        '1': 'small',
        '2': 'default',
        '3': 'large',
      };
      $el.attr('size', sizeMap[size] || 'default');
    }
  }

  /**
   * Get Element Plus import name from tag
   */
  private getImportName(tag: string): string {
    const name = tag.replace(/^el-/, '');
    return 'El' + name.split('-').map(part => 
      part.charAt(0).toUpperCase() + part.slice(1)
    ).join('');
  }

  /**
   * Get all Element Plus components used in a template
   */
  getUsedComponents(template: string): ElementPlusComponent[] {
    const components: ElementPlusComponent[] = [];
    const seen = new Set<string>();
    
    // Match all Element Plus tags
    const elTagRegex = /<(el-[\w-]+)/g;
    let match;
    
    while ((match = elTagRegex.exec(template)) !== null) {
      const tag = match[1];
      if (!seen.has(tag)) {
        seen.add(tag);
        components.push({
          tag,
          importName: this.getImportName(tag),
        });
      }
    }
    
    return components;
  }

  /**
   * Generate import statement for Element Plus components
   */
  generateImportStatement(components: ElementPlusComponent[]): string {
    const importNames = [...new Set(components.map(c => c.importName))];
    if (importNames.length === 0) {
      return '';
    }
    return `import { ${importNames.join(', ')} } from 'element-plus';`;
  }

  /**
   * Generate global registration code for Element Plus
   */
  generateGlobalRegistration(): string {
    return `import ElementPlus from 'element-plus';
import 'element-plus/dist/index.css';

app.use(ElementPlus);`;
  }

  /**
   * Generate auto-import configuration
   */
  generateAutoImportConfig(): string {
    return `// vite.config.ts
import AutoImport from 'unplugin-auto-import/vite';
import Components from 'unplugin-vue-components/vite';
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers';

export default {
  plugins: [
    AutoImport({
      resolvers: [ElementPlusResolver()],
    }),
    Components({
      resolvers: [ElementPlusResolver()],
    }),
  ],
};`;
  }
}

export function createElementPlusGenerator(
  customMappings?: Record<string, string>
): ElementPlusGenerator {
  return new ElementPlusGenerator(customMappings);
}
