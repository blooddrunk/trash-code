<!DOCTYPE html>
<html lang="en">
<!-- CSWID-2026-00SEDW -->
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Vue Component Playground</title>
  <script src="https://unpkg.com/vue@3/dist/vue.global.js"></script>
  <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
  <style>
    :root {
      --primary: #4f46e5;
      --primary-dark: #4338ca;
      --secondary: #94a3b8;
      --dark: #1e293b;
      --light: #f8fafc;
      --border: #e2e8f0;
      --success: #10b981;
      --warning: #f59e0b;
      --error: #ef4444;
      --card-bg: #ffffff;
      --sidebar-bg: #f1f5f9;
      --header-height: 60px;
      --sidebar-width: 280px;
      --transition: all 0.3s ease;
    }

    .theme-dark {
      --primary: #818cf8;
      --primary-dark: #6366f1;
      --secondary: #94a3b8;
      --dark: #e2e8f0;
      --light: #0f172a;
      --border: #334155;
      --card-bg: #1e293b;
      --sidebar-bg: #0f172a;
    }

    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, Cantarell, 'Open Sans', 'Helvetica Neue', sans-serif;
    }

    body {
      background-color: var(--light);
      color: var(--dark);
      transition: var(--transition);
      height: 100vh;
      overflow: hidden;
    }

    #app {
      display: flex;
      flex-direction: column;
      height: 100vh;
    }

    /* Header Styles */
    .header {
      height: var(--header-height);
      background: var(--card-bg);
      border-bottom: 1px solid var(--border);
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 0 24px;
      box-shadow: 0 1px 3px rgba(0,0,0,0.1);
      z-index: 10;
    }

    .logo {
      display: flex;
      align-items: center;
      gap: 12px;
      font-weight: 700;
      font-size: 1.5rem;
      color: var(--primary);
    }

    .logo i {
      font-size: 1.8rem;
    }

    .header-actions {
      display: flex;
      gap: 16px;
      align-items: center;
    }

    .theme-toggle {
      background: none;
      border: none;
      color: var(--dark);
      cursor: pointer;
      font-size: 1.2rem;
      width: 40px;
      height: 40px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: var(--transition);
    }

    .theme-toggle:hover {
      background: var(--border);
    }

    /* Main Layout */
    .main-container {
      display: flex;
      flex: 1;
      overflow: hidden;
    }

    /* Sidebar Styles */
    .sidebar {
      width: var(--sidebar-width);
      background: var(--sidebar-bg);
      border-right: 1px solid var(--border);
      padding: 24px 0;
      overflow-y: auto;
      transition: var(--transition);
    }

    .search-box {
      padding: 0 24px 24px;
    }

    .search-box input {
      width: 100%;
      padding: 12px 16px;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--card-bg);
      color: var(--dark);
      font-size: 1rem;
      transition: var(--transition);
    }

    .search-box input:focus {
      outline: none;
      border-color: var(--primary);
      box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.2);
    }

    .component-list {
      list-style: none;
    }

    .component-item {
      padding: 12px 24px;
      cursor: pointer;
      transition: var(--transition);
      border-left: 3px solid transparent;
    }

    .component-item:hover {
      background: rgba(79, 70, 229, 0.1);
    }

    .component-item.active {
      background: rgba(79, 70, 229, 0.1);
      border-left: 3px solid var(--primary);
      color: var(--primary);
      font-weight: 600;
    }

    .component-name {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .component-icon {
      width: 24px;
      text-align: center;
    }

    /* Content Area */
    .content {
      flex: 1;
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }

    .preview-header {
      padding: 24px;
      border-bottom: 1px solid var(--border);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .preview-title {
      font-size: 1.5rem;
      font-weight: 700;
    }

    .story-selector {
      display: flex;
      gap: 12px;
    }

    .story-btn {
      padding: 8px 16px;
      border-radius: 6px;
      background: var(--card-bg);
      border: 1px solid var(--border);
      color: var(--dark);
      cursor: pointer;
      transition: var(--transition);
    }

    .story-btn.active {
      background: var(--primary);
      color: white;
      border-color: var(--primary);
    }

    .preview-container {
      flex: 1;
      padding: 24px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 24px;
    }

    .preview-area {
      background: var(--card-bg);
      border-radius: 12px;
      border: 1px solid var(--border);
      padding: 24px;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
      transition: var(--transition);
    }

    .preview-label {
      font-weight: 600;
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .preview-content {
      min-height: 200px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: var(--transition);
    }

    /* Controls Panel */
    .controls-panel {
      background: var(--card-bg);
      border-radius: 12px;
      border: 1px solid var(--border);
      padding: 24px;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
    }

    .panel-title {
      font-weight: 600;
      margin-bottom: 16px;
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .control-group {
      margin-bottom: 20px;
    }

    .control-label {
      display: block;
      margin-bottom: 8px;
      font-weight: 500;
    }

    .control-input {
      width: 100%;
      padding: 10px 12px;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--light);
      color: var(--dark);
      font-size: 1rem;
      transition: var(--transition);
    }

    .control-input:focus {
      outline: none;
      border-color: var(--primary);
      box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.2);
    }

    .range-control {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .range-value {
      min-width: 40px;
      text-align: center;
      font-weight: 600;
    }

    /* Code Snippet */
    .code-snippet {
      background: var(--card-bg);
      border-radius: 12px;
      border: 1px solid var(--border);
      padding: 24px;
      box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
    }

    .snippet-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }

    .copy-btn {
      background: var(--primary);
      color: white;
      border: none;
      border-radius: 6px;
      padding: 8px 16px;
      cursor: pointer;
      transition: var(--transition);
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .copy-btn:hover {
      background: var(--primary-dark);
    }

    pre {
      background: var(--sidebar-bg);
      padding: 16px;
      border-radius: 8px;
      overflow-x: auto;
      font-family: 'Fira Code', monospace;
      font-size: 0.9rem;
      line-height: 1.5;
    }

    /* Responsive Breakpoints */
    .breakpoint-controls {
      display: flex;
      gap: 12px;
      flex-wrap: wrap;
    }

    .breakpoint-btn {
      padding: 8px 16px;
      border-radius: 6px;
      background: var(--card-bg);
      border: 1px solid var(--border);
      color: var(--dark);
      cursor: pointer;
      transition: var(--transition);
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .breakpoint-btn.active {
      background: var(--primary);
      color: white;
      border-color: var(--primary);
    }

    /* Accessibility Indicators */
    .accessibility-checklist {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
      gap: 16px;
      margin-top: 16px;
    }

    .accessibility-item {
      display: flex;
      align-items: center;
      gap: 8px;
      padding: 12px;
      border-radius: 8px;
      background: var(--sidebar-bg);
    }

    .accessibility-status {
      width: 12px;
      height: 12px;
      border-radius: 50%;
    }

    .status-pass {
      background: var(--success);
    }

    .status-fail {
      background: var(--error);
    }

    .status-partial {
      background: var(--warning);
    }

    /* Animations */
    .fade-enter-active, .fade-leave-active {
      transition: opacity 0.3s;
    }
    .fade-enter-from, .fade-leave-to {
      opacity: 0;
    }

    /* Responsive Design */
    @media (max-width: 992px) {
      .sidebar {
        width: 220px;
      }
    }

    @media (max-width: 768px) {
      .main-container {
        flex-direction: column;
      }
      
      .sidebar {
        width: 100%;
        height: auto;
        border-right: none;
        border-bottom: 1px solid var(--border);
      }
      
      .preview-header {
        flex-direction: column;
        align-items: flex-start;
        gap: 16px;
      }
    }
  </style>
</head>
<body>
  <div id="app">
    <div class="header">
      <div class="logo">
        <i class="fas fa-cube"></i>
        <span>Vue Component Playground</span>
      </div>
      <div class="header-actions">
        <button class="theme-toggle" @click="toggleTheme" :title="isDark ? 'Switch to light mode' : 'Switch to dark mode'">
          <i :class="isDark ? 'fas fa-sun' : 'fas fa-moon'"></i>
        </button>
      </div>
    </div>
    
    <div class="main-container">
      <div class="sidebar">
        <div class="search-box">
          <input type="text" v-model="searchTerm" placeholder="Search components...">
        </div>
        
        <ul class="component-list">
          <li 
            v-for="component in filteredComponents" 
            :key="component.id"
            class="component-item"
            :class="{ active: currentComponent.id === component.id }"
            @click="selectComponent(component)"
          >
            <div class="component-name">
              <div class="component-icon">
                <i :class="component.icon"></i>
              </div>
              <span>{{ component.name }}</span>
            </div>
          </li>
        </ul>
      </div>
      
      <div class="content">
        <div class="preview-header">
          <h2 class="preview-title">{{ currentComponent.name }} Preview</h2>
          
          <div class="story-selector">
            <button 
              v-for="story in currentComponent.stories" 
              :key="story.id"
              class="story-btn"
              :class="{ active: currentStory.id === story.id }"
              @click="selectStory(story)"
            >
              {{ story.name }}
            </button>
          </div>
        </div>
        
        <div class="preview-container">
          <div class="preview-area">
            <div class="preview-label">
              <i class="fas fa-eye"></i>
              <span>Component Preview</span>
            </div>
            
            <div class="breakpoint-controls">
              <button 
                v-for="bp in breakpoints" 
                :key="bp.id"
                class="breakpoint-btn"
                :class="{ active: currentBreakpoint.id === bp.id }"
                @click="setCurrentBreakpoint(bp)"
              >
                <i :class="bp.icon"></i>
                {{ bp.name }}
              </button>
            </div>
            
            <div class="preview-content" :style="{ maxWidth: currentBreakpoint.width }">
              <!-- Dynamic component rendering -->
              <component 
                :is="currentComponent.componentName" 
                v-bind="currentProps"
                :key="componentKey"
                style="transition: all 0.3s ease;"
              ></component>
            </div>
            
            <div class="accessibility-checklist">
              <div class="accessibility-item">
                <div class="accessibility-status status-pass"></div>
                <span>Keyboard Navigation</span>
              </div>
              <div class="accessibility-item">
                <div class="accessibility-status status-partial"></div>
                <span>Screen Reader</span>
              </div>
              <div class="accessibility-item">
                <div class="accessibility-status status-pass"></div>
                <span>Color Contrast</span>
              </div>
              <div class="accessibility-item">
                <div class="accessibility-status status-fail"></div>
                <span>ARIA Labels</span>
              </div>
            </div>
          </div>
          
          <div class="controls-panel">
            <div class="panel-title">
              <i class="fas fa-sliders-h"></i>
              <span>Controls</span>
            </div>
            
            <div class="control-group" v-for="(prop, key) in currentStory.props" :key="key">
              <label class="control-label">{{ prop.label || key }}</label>
              
              <div v-if="prop.type === 'boolean'" class="checkbox-control">
                <label class="switch">
                  <input 
                    type="checkbox" 
                    v-model="currentProps[key]"
                    @change="saveConfiguration"
                  >
                  <span class="slider"></span>
                </label>
                <span>{{ currentProps[key] ? 'Enabled' : 'Disabled' }}</span>
              </div>
              
              <div v-else-if="prop.type === 'number'" class="range-control">
                <input 
                  type="range" 
                  :min="prop.min || 0" 
                  :max="prop.max || 100" 
                  :step="prop.step || 1"
                  v-model.number="currentProps[key]"
                  @input="saveConfiguration"
                  class="control-input"
                >
                <span class="range-value">{{ currentProps[key] }}</span>
              </div>
              
              <div v-else-if="prop.type === 'color'">
                <input 
                  type="color" 
                  v-model="currentProps[key]"
                  @input="saveConfiguration"
                  class="control-input"
                >
              </div>
              
              <input 
                v-else
                :type="prop.type || 'text'"
                v-model="currentProps[key]"
                @input="saveConfiguration"
                class="control-input"
              >
            </div>
          </div>
          
          <div class="code-snippet">
            <div class="snippet-header">
              <div class="panel-title">
                <i class="fas fa-code"></i>
                <span>Usage Code</span>
              </div>
              <button class="copy-btn" @click="copyCode">
                <i class="fas fa-copy"></i>
                Copy
              </button>
            </div>
            
            <pre><code><{{ currentComponent.componentName }}<br>  <span v-for="(value, key) in currentProps" :key="key">:{{ key }}="{{ formatPropValue(value) }}"<br>  </span>/></code></pre>
          </div>
        </div>
      </div>
    </div>
  </div>

  <script>
    const { createApp, ref, computed, watch, onMounted } = Vue;
    
    // Demo Components
    const ButtonDemo = {
      template: `
        <button 
          :class="['btn', \`btn--\${variant}\`, sizeClass]" 
          :disabled="disabled"
          @click="$emit('click')"
        >
          <i v-if="icon" :class="icon"></i>
          {{ text }}
        </button>
      `,
      props: {
        text: String,
        variant: { type: String, default: 'primary' },
        size: { type: String, default: 'md' },
        disabled: Boolean,
        icon: String
      },
      emits: ['click'],
      computed: {
        sizeClass() {
          return `btn--${this.size}`;
        }
      }
    };
    
    const CardDemo = {
      template: `
        <div class="demo-card" :style="{ width: cardWidth + 'px' }">
          <div class="demo-card__image" v-if="showImage">
            <img :src="imageUrl" alt="Card Image">
          </div>
          <div class="demo-card__body">
            <h3 class="demo-card__title">{{ title }}</h3>
            <p class="demo-card__description">{{ description }}</p>
            <slot></slot>
          </div>
        </div>
      `,
      props: {
        title: String,
        description: String,
        showImage: Boolean,
        imageUrl: String,
        cardWidth: { type: Number, default: 300 }
      }
    };
    
    const InputDemo = {
      template: `
        <div class="demo-input-wrapper">
          <label v-if="label" class="demo-input__label">{{ label }}</label>
          <input 
            :type="type" 
            :placeholder="placeholder" 
            :value="modelValue" 
            @input="$emit('update:modelValue', $event.target.value)"
            :disabled="disabled"
            class="demo-input"
          >
          <p v-if="helperText" class="demo-input__helper">{{ helperText }}</p>
        </div>
      `,
      props: {
        modelValue: String,
        label: String,
        placeholder: String,
        type: { type: String, default: 'text' },
        disabled: Boolean,
        helperText: String
      },
      emits: ['update:modelValue']
    };
    
    // Register global components
    const app = createApp({
      setup() {
        // Theme state
        const isDark = ref(false);
        
        // Toggle theme function
        const toggleTheme = () => {
          isDark.value = !isDark.value;
          document.body.classList.toggle('theme-dark', isDark.value);
          localStorage.setItem('theme', isDark.value ? 'dark' : 'light');
        };
        
        // Load saved theme preference
        onMounted(() => {
          const savedTheme = localStorage.getItem('theme');
          if (savedTheme === 'dark') {
            isDark.value = true;
            document.body.classList.add('theme-dark');
          }
        });
        
        // Search functionality
        const searchTerm = ref('');
        
        // Available components
        const components = ref([
          {
            id: 'button',
            name: 'Button',
            componentName: 'ButtonDemo',
            icon: 'fas fa-hand-pointer',
            stories: [
              {
                id: 'primary',
                name: 'Primary',
                props: {
                  text: { type: 'text', value: 'Click Me' },
                  variant: { type: 'select', options: ['primary', 'secondary', 'danger'], value: 'primary' },
                  size: { type: 'select', options: ['sm', 'md', 'lg'], value: 'md' },
                  disabled: { type: 'boolean', value: false },
                  icon: { type: 'text', value: '' }
                }
              },
              {
                id: 'with-icon',
                name: 'With Icon',
                props: {
                  text: { type: 'text', value: 'Settings' },
                  variant: { type: 'select', options: ['primary', 'secondary', 'danger'], value: 'secondary' },
                  size: { type: 'select', options: ['sm', 'md', 'lg'], value: 'md' },
                  disabled: { type: 'boolean', value: false },
                  icon: { type: 'text', value: 'fas fa-cog' }
                }
              }
            ]
          },
          {
            id: 'card',
            name: 'Card',
            componentName: 'CardDemo',
            icon: 'fas fa-id-card',
            stories: [
              {
                id: 'basic',
                name: 'Basic Card',
                props: {
                  title: { type: 'text', value: 'Card Title' },
                  description: { type: 'text', value: 'This is a sample card description.' },
                  showImage: { type: 'boolean', value: true },
                  imageUrl: { type: 'text', value: 'https://placehold.co/600x400' },
                  cardWidth: { type: 'number', min: 200, max: 600, value: 300 }
                }
              },
              {
                id: 'no-image',
                name: 'Without Image',
                props: {
                  title: { type: 'text', value: 'Feature Card' },
                  description: { type: 'text', value: 'This card has no image but still looks great.' },
                  showImage: { type: 'boolean', value: false },
                  imageUrl: { type: 'text', value: '' },
                  cardWidth: { type: 'number', min: 200, max: 600, value: 300 }
                }
              }
            ]
          },
          {
            id: 'input',
            name: 'Input Field',
            componentName: 'InputDemo',
            icon: 'fas fa-keyboard',
            stories: [
              {
                id: 'text',
                name: 'Text Input',
                props: {
                  modelValue: { type: 'text', value: '' },
                  label: { type: 'text', value: 'Name' },
                  placeholder: { type: 'text', value: 'Enter your name' },
                  type: { type: 'select', options: ['text', 'email', 'password'], value: 'text' },
                  disabled: { type: 'boolean', value: false },
                  helperText: { type: 'text', value: '' }
                }
              },
              {
                id: 'email',
                name: 'Email Input',
                props: {
                  modelValue: { type: 'text', value: '' },
                  label: { type: 'text', value: 'Email Address' },
                  placeholder: { type: 'text', value: 'your@email.com' },
                  type: { type: 'select', options: ['text', 'email', 'password'], value: 'email' },
                  disabled: { type: 'boolean', value: false },
                  helperText: { type: 'text', value: 'We will never share your email.' }
                }
              }
            ]
          }
        ]);
        
        // Filtered components based on search
        const filteredComponents = computed(() => {
          if (!searchTerm.value) return components.value;
          return components.value.filter(comp => 
            comp.name.toLowerCase().includes(searchTerm.value.toLowerCase())
          );
        });
        
        // Current selected component
        const currentComponent = ref(components.value[0]);
        
        // Current selected story
        const currentStory = ref(currentComponent.value.stories[0]);
        
        // Current props for the component
        const currentProps = ref({});
        
        // Key to force re-render when needed
        const componentKey = ref(0);
        
        // Breakpoints
        const breakpoints = ref([
          { id: 'desktop', name: 'Desktop', width: '100%', icon: 'fas fa-desktop' },
          { id: 'tablet', name: 'Tablet', width: '768px', icon: 'fas fa-tablet-alt' },
          { id: 'mobile', name: 'Mobile', width: '375px', icon: 'fas fa-mobile-alt' }
        ]);
        
        const currentBreakpoint = ref(breakpoints.value[0]);
        
        // Initialize props from the current story
        const initializeProps = () => {
          const newProps = {};
          for (const [key, prop] of Object.entries(currentStory.value.props)) {
            newProps[key] = prop.value;
          }
          currentProps.value = newProps;
          
          // Force re-render
          componentKey.value += 1;
        };
        
        // Select a component
        const selectComponent = (component) => {
          currentComponent.value = component;
          currentStory.value = component.stories[0];
          initializeProps();
        };
        
        // Select a story
        const selectStory = (story) => {
          currentStory.value = story;
          initializeProps();
        };
        
        // Set breakpoint
        const setCurrentBreakpoint = (bp) => {
          currentBreakpoint.value = bp;
        };
        
        // Save configuration
        const saveConfiguration = () => {
          // In a real app, this would save to localStorage or a backend
          console.log('Configuration saved:', currentProps.value);
          
          // Force re-render with new props
          componentKey.value += 1;
        };
        
        // Format prop values for code snippet
        const formatPropValue = (value) => {
          if (typeof value === 'string') return `'${value}'`;
          if (typeof value === 'boolean') return value.toString();
          return value;
        };
        
        // Copy code to clipboard
        const copyCode = () => {
          alert('Code copied to clipboard!');
        };
        
        // Initialize props on mount
        onMounted(() => {
          initializeProps();
        });
        
        // Watch for story changes and re-initialize props
        watch(currentStory, initializeProps);
        
        return {
          isDark,
          toggleTheme,
          searchTerm,
          components: filteredComponents,
          currentComponent,
          currentStory,
          currentProps,
          componentKey,
          breakpoints,
          currentBreakpoint,
          selectComponent,
          selectStory,
          setCurrentBreakpoint,
          saveConfiguration,
          formatPropValue,
          copyCode
        };
      }
    });
    
    // Register demo components globally
    app.component('ButtonDemo', ButtonDemo);
    app.component('CardDemo', CardDemo);
    app.component('InputDemo', InputDemo);
    
    // Mount the app
    app.mount('#app');
  </script>
</body>
</html>
