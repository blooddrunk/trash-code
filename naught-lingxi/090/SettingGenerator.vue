<template>
  <div class="enterprise-settings-panel">
    <!-- Header -->
    <header class="settings-header">
      <h1>Enterprise Settings</h1>
      <div class="header-actions">
        <button @click="exportSettings" class="btn btn-secondary">Export Profile</button>
        <button @click="importSettings" class="btn btn-secondary">Import Profile</button>
        <button 
          @click="saveSettings" 
          :disabled="!isDirty || isSaving"
          class="btn btn-primary"
        >
          {{ isSaving ? 'Saving...' : 'Save Changes' }}
        </button>
      </div>
    </header>

    <!-- Tabs Navigation -->
    <nav class="tabs-nav" role="tablist">
      <button
        v-for="(tab, index) in schema.tabs"
        :key="tab.id"
        :class="{ active: activeTab === tab.id }"
        @click="setActiveTab(tab.id)"
        @keydown="handleTabKeydown($event, index)"
        class="tab-button"
        role="tab"
        :aria-selected="activeTab === tab.id"
        :tabindex="activeTab === tab.id ? 0 : -1"
      >
        {{ tab.title }}
      </button>
    </nav>

    <!-- Main Content -->
    <main class="settings-content">
      <div class="sidebar">
        <ul role="tablist">
          <li v-for="section in currentTabSections" :key="section.id">
            <button
              @click="setActiveSection(section.id)"
              @keydown="handleSectionKeydown"
              :class="{ active: activeSection === section.id }"
              class="section-link"
              role="tab"
              :aria-selected="activeSection === section.id"
            >
              {{ section.title }}
            </button>
          </li>
        </ul>
        
        <div class="status-indicators">
          <div class="status-item">
            <span class="status-dot" :class="isDirty ? 'dirty' : 'saved'"></span>
            <span>{{ isDirty ? 'Unsaved Changes' : 'All Saved' }}</span>
          </div>
          <div class="undo-redo-controls">
            <button 
              @click="undo" 
              :disabled="!canUndo"
              class="btn-icon"
              aria-label="Undo last change"
            >
              ↶
            </button>
            <button 
              @click="redo" 
              :disabled="!canRedo"
              class="btn-icon"
              aria-label="Redo last change"
            >
              ↷
            </button>
          </div>
        </div>
      </div>

      <div class="main-panel">
        <transition-group name="section" tag="div">
          <section
            v-for="section in currentTabSections"
            v-show="activeSection === section.id"
            :key="section.id"
            :id="section.id"
            class="settings-section"
          >
            <h2 class="section-title">{{ section.title }}</h2>
            <p v-if="section.description" class="section-description">
              {{ section.description }}
            </p>

            <div class="form-grid">
              <div
                v-for="field in section.fields"
                :key="field.key"
                class="form-field"
                :class="getFieldClass(field)"
              >
                <label :for="field.key" class="field-label">
                  {{ field.label }}
                  <span v-if="field.required" class="required">*</span>
                </label>

                <component
                  :is="getComponentForField(field)"
                  :id="field.key"
                  :value="localSettings[field.key]"
                  :options="field.options"
                  :placeholder="field.placeholder"
                  :min="field.min"
                  :max="field.max"
                  :step="field.step"
                  @input="updateSetting(field.key, $event)"
                  @blur="validateField(field.key)"
                  :aria-invalid="!!fieldErrors[field.key]"
                  :aria-describedby="fieldErrors[field.key] ? `${field.key}-error` : null"
                />

                <div
                  v-if="field.description"
                  class="field-description"
                >
                  {{ field.description }}
                </div>

                <transition name="fade">
                  <div
                    v-if="fieldErrors[field.key]"
                    :id="`${field.key}-error`"
                    class="field-error"
                    role="alert"
                  >
                    {{ fieldErrors[field.key] }}
                  </div>
                </transition>
              </div>
            </div>
          </section>
        </transition-group>
      </div>
    </main>

    <!-- Mock User Selector -->
    <footer class="settings-footer">
      <div class="user-selector">
        <label for="mock-user">Mock User Profile:</label>
        <select
          id="mock-user"
          v-model="selectedProfile"
          @change="loadUserProfile"
          class="user-select"
        >
          <option value="">Current Settings</option>
          <option
            v-for="profile in mockProfiles"
            :key="profile.id"
            :value="profile.id"
          >
            {{ profile.name }}
          </option>
        </select>
      </div>
    </footer>
  </div>
</template>

<script>
// Import necessary components
const InputText = {
  props: ['value', 'placeholder'],
  template: `
    <input
      type="text"
      :value="value"
      @input="$emit('input', $event.target.value)"
      @blur="$emit('blur')"
      :placeholder="placeholder"
      class="form-control"
    />
  `
};

const InputNumber = {
  props: ['value', 'min', 'max', 'step'],
  template: `
    <input
      type="number"
      :value="value"
      @input="$emit('input', Number($event.target.value))"
      @blur="$emit('blur')"
      :min="min"
      :max="max"
      :step="step"
      class="form-control"
    />
  `
};

const InputSwitch = {
  props: ['value'],
  template: `
    <label class="switch">
      <input
        type="checkbox"
        :checked="value"
        @change="$emit('input', $event.target.checked)"
        @blur="$emit('blur')"
      />
      <span class="slider"></span>
    </label>
  `
};

const SelectDropdown = {
  props: ['value', 'options'],
  template: `
    <select
      :value="value"
      @change="$emit('input', $event.target.value)"
      @blur="$emit('blur')"
      class="form-control"
    >
      <option
        v-for="option in options"
        :key="option.value"
        :value="option.value"
      >
        {{ option.label }}
      </option>
    </select>
  `
};

const TextareaInput = {
  props: ['value', 'placeholder'],
  template: `
    <textarea
      :value="value"
      @input="$emit('input', $event.target.value)"
      @blur="$emit('blur')"
      :placeholder="placeholder"
      rows="4"
      class="form-control"
    ></textarea>
  `
};

export default {
  name: 'EnterpriseSettingsPanel',
  components: {
    InputText,
    InputNumber,
    InputSwitch,
    SelectDropdown,
    TextareaInput
  },
  props: {
    schema: {
      type: Object,
      required: true
    }
  },
  data() {
    return {
      activeTab: '',
      activeSection: '',
      localSettings: {},
      originalSettings: {},
      fieldErrors: {},
      isDirty: false,
      isSaving: false,
      history: [],
      historyIndex: -1,
      selectedProfile: '',
      mockProfiles: [
        { id: 'admin', name: 'Administrator' },
        { id: 'manager', name: 'Manager' },
        { id: 'employee', name: 'Employee' }
      ]
    };
  },
  computed: {
    currentTabSections() {
      const tab = this.schema.tabs.find(t => t.id === this.activeTab);
      return tab ? tab.sections : [];
    },
    canUndo() {
      return this.historyIndex > 0;
    },
    canRedo() {
      return this.historyIndex < this.history.length - 1;
    }
  },
  watch: {
    localSettings: {
      handler(newVal) {
        this.isDirty = JSON.stringify(newVal) !== JSON.stringify(this.originalSettings);
        this.validateAllFields();
      },
      deep: true
    }
  },
  async mounted() {
    await this.initializeSettings();
    this.setActiveTab(this.schema.tabs[0]?.id || '');
    this.setActiveSection(this.currentTabSections[0]?.id || '');
    window.addEventListener('keydown', this.handleGlobalKeydown);
  },
  beforeUnmount() {
    window.removeEventListener('keydown', this.handleGlobalKeydown);
  },
  methods: {
    async initializeSettings() {
      try {
        // Load settings from IndexedDB
        this.localSettings = await this.loadFromIndexedDB() || this.getDefaultSettings();
        this.originalSettings = JSON.parse(JSON.stringify(this.localSettings));
        this.saveToHistory();
      } catch (error) {
        console.error('Failed to initialize settings:', error);
        // Fallback to default settings
        this.localSettings = this.getDefaultSettings();
        this.originalSettings = JSON.parse(JSON.stringify(this.localSettings));
        this.saveToHistory();
      }
    },

    getDefaultSettings() {
      const defaults = {};
      this.schema.tabs.forEach(tab => {
        tab.sections.forEach(section => {
          section.fields.forEach(field => {
            defaults[field.key] = field.default !== undefined ? field.default : null;
          });
        });
      });
      return defaults;
    },

    async loadFromIndexedDB() {
      return new Promise((resolve) => {
        // Simulated IndexedDB implementation
        const saved = localStorage.getItem('enterprise-settings');
        resolve(saved ? JSON.parse(saved) : null);
      });
    },

    async saveToIndexedDB(settings) {
      return new Promise((resolve) => {
        // Simulated IndexedDB implementation
        localStorage.setItem('enterprise-settings', JSON.stringify(settings));
        resolve();
      });
    },

    setActiveTab(tabId) {
      this.activeTab = tabId;
      const tab = this.schema.tabs.find(t => t.id === tabId);
      if (tab && tab.sections.length > 0) {
        this.setActiveSection(tab.sections[0].id);
      }
    },

    setActiveSection(sectionId) {
      this.activeSection = sectionId;
    },

    getComponentForField(field) {
      const componentMap = {
        text: 'InputText',
        number: 'InputNumber',
        boolean: 'InputSwitch',
        select: 'SelectDropdown',
        textarea: 'TextareaInput'
      };
      return componentMap[field.type] || 'InputText';
    },

    updateSetting(key, value) {
      this.localSettings[key] = value;
    },

    validateField(key) {
      const field = this.getFieldByKey(key);
      if (!field) return;

      let error = null;
      
      if (field.required && (this.localSettings[key] === null || this.localSettings[key] === '')) {
        error = 'This field is required';
      } else if (field.validation) {
        const regex = new RegExp(field.validation.pattern);
        if (!regex.test(String(this.localSettings[key]))) {
          error = field.validation.message || 'Invalid format';
        }
      }

      this.$set(this.fieldErrors, key, error);
    },

    validateAllFields() {
      Object.keys(this.localSettings).forEach(key => {
        this.validateField(key);
      });
    },

    getFieldByKey(key) {
      for (const tab of this.schema.tabs) {
        for (const section of tab.sections) {
          const field = section.fields.find(f => f.key === key);
          if (field) return field;
        }
      }
      return null;
    },

    getFieldClass(field) {
      return {
        'field-has-error': !!this.fieldErrors[field.key],
        [`field-type-${field.type}`]: true
      };
    },

    async saveSettings() {
      this.isSaving = true;
      try {
        await this.saveToIndexedDB(this.localSettings);
        this.originalSettings = JSON.parse(JSON.stringify(this.localSettings));
        this.isDirty = false;
        this.$emit('settings-saved', this.localSettings);
        
        // Show success message
        this.showToast('Settings saved successfully', 'success');
      } catch (error) {
        console.error('Failed to save settings:', error);
        this.showToast('Failed to save settings', 'error');
      } finally {
        this.isSaving = false;
      }
    },

    saveToHistory() {
      // Remove any future states if we're not at the latest point
      if (this.historyIndex < this.history.length - 1) {
        this.history = this.history.slice(0, this.historyIndex + 1);
      }
      
      // Add current state to history
      this.history.push(JSON.parse(JSON.stringify(this.localSettings)));
      this.historyIndex = this.history.length - 1;
    },

    undo() {
      if (!this.canUndo) return;
      this.historyIndex--;
      this.localSettings = JSON.parse(JSON.stringify(this.history[this.historyIndex]));
    },

    redo() {
      if (!this.canRedo) return;
      this.historyIndex++;
      this.localSettings = JSON.parse(JSON.stringify(this.history[this.historyIndex]));
    },

    exportSettings() {
      const dataStr = JSON.stringify(this.localSettings, null, 2);
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
      
      const exportFileDefaultName = 'settings-profile.json';
      
      const linkElement = document.createElement('a');
      linkElement.setAttribute('href', dataUri);
      linkElement.setAttribute('download', exportFileDefaultName);
      linkElement.click();
    },

    importSettings() {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      
      input.onchange = e => {
        const file = e.target.files[0];
        const reader = new FileReader();
        reader.onload = event => {
          try {
            const importedSettings = JSON.parse(event.target.result);
            this.localSettings = { ...this.localSettings, ...importedSettings };
            this.saveToHistory();
            this.showToast('Settings imported successfully', 'success');
          } catch (error) {
            this.showToast('Invalid settings file', 'error');
          }
        };
        reader.readAsText(file);
      };
      
      input.click();
    },

    async loadUserProfile() {
      if (!this.selectedProfile) {
        // Reset to original settings
        this.localSettings = JSON.parse(JSON.stringify(this.originalSettings));
        return;
      }
      
      // In a real app, this would fetch from a service
      // For demo purposes, we'll just use mock transformations
      const mockSettings = this.generateMockSettings(this.selectedProfile);
      this.localSettings = { ...this.localSettings, ...mockSettings };
      this.saveToHistory();
    },

    generateMockSettings(profileId) {
      // Generate mock settings based on profile
      const mockSettings = {};
      Object.keys(this.localSettings).forEach(key => {
        const field = this.getFieldByKey(key);
        if (field) {
          switch (profileId) {
            case 'admin':
              mockSettings[key] = field.adminValue !== undefined ? field.adminValue : field.default;
              break;
            case 'manager':
              mockSettings[key] = field.managerValue !== undefined ? field.managerValue : field.default;
              break;
            case 'employee':
              mockSettings[key] = field.employeeValue !== undefined ? field.employeeValue : field.default;
              break;
            default:
              mockSettings[key] = field.default;
          }
        }
      });
      return mockSettings;
    },

    showToast(message, type) {
      // Simple toast implementation
      const toast = document.createElement('div');
      toast.className = `toast toast-${type}`;
      toast.textContent = message;
      document.body.appendChild(toast);
      
      setTimeout(() => {
        toast.remove();
      }, 3000);
    },

    handleTabKeydown(event, index) {
      switch (event.key) {
        case 'ArrowLeft':
          event.preventDefault();
          const prevIndex = index > 0 ? index - 1 : this.schema.tabs.length - 1;
          this.setActiveTab(this.schema.tabs[prevIndex].id);
          break;
        case 'ArrowRight':
          event.preventDefault();
          const nextIndex = index < this.schema.tabs.length - 1 ? index + 1 : 0;
          this.setActiveTab(this.schema.tabs[nextIndex].id);
          break;
      }
    },

    handleSectionKeydown(event) {
      // Handle section navigation via keyboard
      switch (event.key) {
        case 'ArrowUp':
        case 'ArrowDown':
          event.preventDefault();
          // Implementation would navigate between sections
          break;
      }
    },

    handleGlobalKeydown(event) {
      // Global keyboard shortcuts
      if (event.ctrlKey || event.metaKey) {
        switch (event.key) {
          case 's':
            event.preventDefault();
            if (this.isDirty && !this.isSaving) {
              this.saveSettings();
            }
            break;
          case 'z':
            if (!event.shiftKey) {
              event.preventDefault();
              this.undo();
            }
            break;
          case 'y':
          case 'Z': // Shift + Z
            event.preventDefault();
            this.redo();
            break;
        }
      }
    }
  }
};
</script>

<style scoped>
.enterprise-settings-panel {
  display: flex;
  flex-direction: column;
  height: 100vh;
  background-color: #f5f7fa;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, sans-serif;
}

.settings-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 2rem;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  color: white;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.settings-header h1 {
  margin: 0;
  font-weight: 300;
  font-size: 1.5rem;
}

.header-actions {
  display: flex;
  gap: 0.5rem;
}

.btn {
  padding: 0.5rem 1rem;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.2s ease;
}

.btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-primary {
  background-color: #4f46e5;
  color: white;
}

.btn-primary:hover:not(:disabled) {
  background-color: #4338ca;
}

.btn-secondary {
  background-color: #6b7280;
  color: white;
}

.btn-secondary:hover {
  background-color: #4b5563;
}

.btn-icon {
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: #e5e7eb;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
}

.btn-icon:hover:not(:disabled) {
  background: #d1d5db;
}

.tabs-nav {
  display: flex;
  background: white;
  border-bottom: 1px solid #e5e7eb;
  padding: 0 2rem;
}

.tab-button {
  padding: 1rem 1.5rem;
  background: none;
  border: none;
  cursor: pointer;
  position: relative;
  color: #6b7280;
  font-weight: 500;
}

.tab-button.active {
  color: #4f46e5;
}

.tab-button.active::after {
  content: '';
  position: absolute;
  bottom: -1px;
  left: 0;
  right: 0;
  height: 2px;
  background-color: #4f46e5;
}

.settings-content {
  display: flex;
  flex: 1;
  overflow: hidden;
}

.sidebar {
  width: 250px;
  background: white;
  border-right: 1px solid #e5e7eb;
  display: flex;
  flex-direction: column;
  padding: 1rem 0;
}

.sidebar ul {
  list-style: none;
  padding: 0;
  margin: 0;
  flex: 1;
}

.section-link {
  display: block;
  width: 100%;
  padding: 0.75rem 1.5rem;
  text-align: left;
  background: none;
  border: none;
  cursor: pointer;
  color: #4b5563;
  font-weight: 400;
  transition: all 0.2s ease;
}

.section-link:hover {
  background-color: #f9fafb;
}

.section-link.active {
  background-color: #eef2ff;
  color: #4f46e5;
  font-weight: 500;
}

.status-indicators {
  padding: 1rem;
  border-top: 1px solid #e5e7eb;
}

.status-item {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 1rem;
}

.status-dot {
  width: 10px;
  height: 10px;
  border-radius: 50%;
}

.status-dot.saved {
  background-color: #10b981;
}

.status-dot.dirty {
  background-color: #f59e0b;
}

.main-panel {
  flex: 1;
  overflow-y: auto;
  padding: 2rem;
}

.settings-section {
  background: white;
  border-radius: 8px;
  padding: 1.5rem;
  margin-bottom: 1.5rem;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
  border: 1px solid #e5e7eb;
}

.section-title {
  margin-top: 0;
  margin-bottom: 0.5rem;
  color: #1f2937;
  font-size: 1.25rem;
  font-weight: 600;
}

.section-description {
  color: #6b7280;
  margin-top: 0;
  margin-bottom: 1.5rem;
}

.form-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 1.5rem;
}

.form-field {
  display: flex;
  flex-direction: column;
}

.field-label {
  font-weight: 500;
  margin-bottom: 0.5rem;
  color: #374151;
}

.required {
  color: #ef4444;
}

.form-control {
  padding: 0.75rem;
  border: 1px solid #d1d5db;
  border-radius: 4px;
  font-size: 1rem;
  transition: border-color 0.2s ease;
}

.form-control:focus {
  outline: none;
  border-color: #4f46e5;
  box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.1);
}

.switch {
  position: relative;
  display: inline-block;
  width: 60px;
  height: 34px;
}

.switch input {
  opacity: 0;
  width: 0;
  height: 0;
}

.slider {
  position: absolute;
  cursor: pointer;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: #ccc;
  transition: .4s;
  border-radius: 34px;
}

.slider:before {
  position: absolute;
  content: "";
  height: 26px;
  width: 26px;
  left: 4px;
  bottom: 4px;
  background-color: white;
  transition: .4s;
  border-radius: 50%;
}

input:checked + .slider {
  background-color: #4f46e5;
}

input:checked + .slider:before {
  transform: translateX(26px);
}

.field-description {
  margin-top: 0.5rem;
  font-size: 0.875rem;
  color: #6b7280;
}

.field-error {
  margin-top: 0.5rem;
  font-size: 0.875rem;
  color: #ef4444;
}

.field-has-error .form-control {
  border-color: #ef4444;
}

.settings-footer {
  padding: 1rem 2rem;
  background: white;
  border-top: 1px solid #e5e7eb;
}

.user-selector {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.user-select {
  padding: 0.5rem;
  border: 1px solid #d1d5db;
  border-radius: 4px;
}

.toast {
  position: fixed;
  bottom: 1rem;
  right: 1rem;
  padding: 1rem 2rem;
  border-radius: 4px;
  color: white;
  font-weight: 500;
  z-index: 1000;
  animation: slideIn 0.3s ease;
}

.toast-success {
  background-color: #10b981;
}

.toast-error {
  background-color: #ef4444;
}

@keyframes slideIn {
  from {
    transform: translateX(100%);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
}

/* Transitions */
.section-enter-active, .section-leave-active {
  transition: all 0.3s ease;
}
.section-enter-from, .section-leave-to {
  opacity: 0;
  transform: translateX(20px);
}

.fade-enter-active, .fade-leave-active {
  transition: opacity 0.2s ease;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}

/* Responsive design */
@media (max-width: 768px) {
  .settings-content {
    flex-direction: column;
  }
  
  .sidebar {
    width: 100%;
    border-right: none;
    border-bottom: 1px solid #e5e7eb;
  }
  
  .form-grid {
    grid-template-columns: 1fr;
  }
}
</style>
