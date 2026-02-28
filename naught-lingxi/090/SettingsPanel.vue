<template>
  <div class="enterprise-settings-panel">
    <!-- Header -->
    <header class="panel-header">
      <div class="header-left">
        <h1>Enterprise Settings Panel</h1>
        <p class="subtitle">Manage system configurations with real-time validation and version control</p>
      </div>
      <div class="header-right">
        <div class="status-indicator" :class="{ 'dirty': isDirty, 'saved': !isDirty }">
          <span class="dot"></span>
          <span>{{ isDirty ? 'Unsaved Changes' : 'Saved' }}</span>
        </div>
        <div class="action-buttons">
          <button 
            @click="undo" 
            :disabled="!canUndo"
            class="btn-tertiary"
            title="Undo last change (Ctrl+Z)"
          >
            <i class="icon-undo">↩️</i>
          </button>
          <button 
            @click="redo" 
            :disabled="!canRedo"
            class="btn-tertiary"
            title="Redo last undone change (Ctrl+Y)"
          >
            <i class="icon-redo">↪️</i>
          </button>
          <button @click="exportProfile" class="btn-primary">
            <i class="icon-export">📤</i> Export Profile
          </button>
          <button @click="importProfile" class="btn-secondary">
            <i class="icon-import">📥</i> Import Profile
          </button>
        </div>
      </div>
    </header>

    <!-- Profile Selector -->
    <section class="profile-section">
      <div class="profile-controls">
        <label for="profile-select">User Profile:</label>
        <select id="profile-select" v-model="currentProfile" @change="loadProfile">
          <option v-for="profile in profiles" :key="profile.id" :value="profile.id">
            {{ profile.name }} ({{ profile.type }})
          </option>
        </select>
      </div>
      <div class="profile-actions">
        <button @click="createNewProfile" class="btn-outline">+ New Profile</button>
        <button @click="deleteProfile" :disabled="profiles.length <= 1" class="btn-danger">
          Delete Profile
        </button>
      </div>
    </section>

    <!-- Settings Tabs -->
    <section class="settings-tabs">
      <div class="tab-nav">
        <button
          v-for="(tab, index) in tabs"
          :key="index"
          :class="{ active: activeTab === index }"
          @click="activeTab = index"
          :aria-selected="activeTab === index"
          :aria-controls="`tab-panel-${index}`"
          role="tab"
          tabindex="0"
          @keydown.enter="activeTab = index"
          @keydown.space="activeTab = index"
        >
          {{ tab.label }}
        </button>
      </div>

      <div class="tab-panels">
        <div
          v-for="(tab, index) in tabs"
          :key="index"
          :id="`tab-panel-${index}`"
          :role="activeTab === index ? 'tabpanel' : 'tabpanel'"
          :aria-labelledby="`tab-${index}`"
          :aria-hidden="activeTab !== index"
          class="tab-panel"
          :class="{ 'active': activeTab === index }"
          :style="{ display: activeTab === index ? 'block' : 'none' }"
        >
          <div v-for="(section, secIndex) in tab.sections" :key="secIndex" class="settings-section">
            <div
              class="section-header"
              @click="toggleSection(secIndex)"
              :aria-expanded="expandedSections.includes(secIndex)"
              :aria-controls="`section-content-${secIndex}`"
              role="button"
              tabindex="0"
              :style="{ cursor: 'pointer' }"
            >
              <h3 class="section-title">
                {{ section.title }}
                <span class="section-count">{{ section.fields.length }}</span>
              </h3>
              <span class="toggle-icon" :class="{ 'expanded': expandedSections.includes(secIndex) }">
                {{ expandedSections.includes(secIndex) ? '▼' : '▶' }}
              </span>
            </div>

            <transition name="slide">
              <div
                v-if="expandedSections.includes(secIndex)"
                :id="`section-content-${secIndex}`"
                class="section-content"
              >
                <div
                  v-for="(field, fieldIndex) in section.fields"
                  :key="fieldIndex"
                  class="setting-field"
                  :class="{ 'invalid': field.errors.length > 0, 'warning': field.warnings.length > 0 }"
                >
                  <label :for="field.id" class="field-label">
                    {{ field.label }}
                    <span v-if="field.required" class="required">*</span>
                  </label>

                  <!-- Input Types -->
                  <div class="field-input">
                    <template v-if="field.type === 'text'">
                      <input
                        :id="field.id"
                        v-model="field.value"
                        :type="field.inputType || 'text'"
                        :placeholder="field.placeholder"
                        :disabled="field.disabled"
                        @blur="validateField(field)"
                        @input="onInputChange(field)"
                        :aria-invalid="field.errors.length > 0"
                        :aria-describedby="field.errors.length > 0 ? `${field.id}-error` : null"
                        :aria-required="field.required"
                        class="form-input"
                      />
                    </template>

                    <template v-else-if="field.type === 'number'">
                      <input
                        :id="field.id"
                        v-model.number="field.value"
                        type="number"
                        :min="field.min"
                        :max="field.max"
                        :step="field.step || 1"
                        :placeholder="field.placeholder"
                        :disabled="field.disabled"
                        @blur="validateField(field)"
                        @input="onInputChange(field)"
                        :aria-invalid="field.errors.length > 0"
                        :aria-describedby="field.errors.length > 0 ? `${field.id}-error` : null"
                        :aria-required="field.required"
                        class="form-input"
                      />
                    </template>

                    <template v-else-if="field.type === 'select'">
                      <select
                        :id="field.id"
                        v-model="field.value"
                        :disabled="field.disabled"
                        @blur="validateField(field)"
                        @change="onInputChange(field)"
                        :aria-invalid="field.errors.length > 0"
                        :aria-describedby="field.errors.length > 0 ? `${field.id}-error` : null"
                        :aria-required="field.required"
                        class="form-select"
                      >
                        <option value="" disabled selected>{{ field.placeholder || 'Select an option' }}</option>
                        <option
                          v-for="(option, optIndex) in field.options"
                          :key="optIndex"
                          :value="option.value"
                        >
                          {{ option.label }}
                        </option>
                      </select>
                    </template>

                    <template v-else-if="field.type === 'checkbox'">
                      <label class="checkbox-wrapper">
                        <input
                          :id="field.id"
                          v-model="field.value"
                          type="checkbox"
                          :disabled="field.disabled"
                          @change="onInputChange(field)"
                          :aria-invalid="field.errors.length > 0"
                          :aria-required="field.required"
                        />
                        <span class="checkbox-custom"></span>
                        <span class="checkbox-label">{{ field.label }}</span>
                      </label>
                    </template>

                    <template v-else-if="field.type === 'textarea'">
                      <textarea
                        :id="field.id"
                        v-model="field.value"
                        :rows="field.rows || 3"
                        :placeholder="field.placeholder"
                        :disabled="field.disabled"
                        @blur="validateField(field)"
                        @input="onInputChange(field)"
                        :aria-invalid="field.errors.length > 0"
                        :aria-describedby="field.errors.length > 0 ? `${field.id}-error` : null"
                        :aria-required="field.required"
                        class="form-textarea"
                      ></textarea>
                    </template>

                    <template v-else-if="field.type === 'switch'">
                      <label class="switch-wrapper">
                        <input
                          :id="field.id"
                          v-model="field.value"
                          type="checkbox"
                          :disabled="field.disabled"
                          @change="onInputChange(field)"
                          :aria-invalid="field.errors.length > 0"
                          :aria-required="field.required"
                        />
                        <span class="switch-slider"></span>
                        <span class="switch-label">{{ field.label }}</span>
                      </label>
                    </template>

                    <template v-else>
                      <input
                        :id="field.id"
                        v-model="field.value"
                        type="text"
                        :placeholder="field.placeholder"
                        :disabled="field.disabled"
                        @blur="validateField(field)"
                        @input="onInputChange(field)"
                        :aria-invalid="field.errors.length > 0"
                        :aria-describedby="field.errors.length > 0 ? `${field.id}-error` : null"
                        :aria-required="field.required"
                        class="form-input"
                      />
                    </template>

                    <!-- Validation Feedback -->
                    <div v-if="field.errors.length > 0" class="error-messages">
                      <div
                        v-for="(error, errIndex) in field.errors"
                        :key="errIndex"
                        :id="`${field.id}-error`"
                        class="error-message"
                      >
                        {{ error }}
                      </div>
                    </div>

                    <div v-if="field.warnings.length > 0" class="warning-messages">
                      <div
                        v-for="(warning, warnIndex) in field.warnings"
                        :key="warnIndex"
                        class="warning-message"
                      >
                        ⚠️ {{ warning }}
                      </div>
                    </div>

                    <!-- Help Text -->
                    <div v-if="field.help" class="help-text">
                      {{ field.help }}
                    </div>
                  </div>
                </div>
              </div>
            </transition>
          </div>
        </div>
      </div>
    </section>

    <!-- Bottom Status Bar -->
    <footer class="status-bar">
      <div class="status-left">
        <span>Settings Panel v2.1.0</span>
        <span class="separator">|</span>
        <span>Last saved: {{ lastSaved }}</span>
      </div>
      <div class="status-right">
        <button @click="saveSettings" class="btn-primary" :disabled="!isDirty">
          <i class="icon-save">💾</i> Save Changes
        </button>
      </div>
    </footer>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch, onMounted } from 'vue'
import { useUndoRedo } from '@/composables/useUndoRedo'
import { useIndexedDB } from '@/composables/useIndexedDB'

// State
const activeTab = ref(0)
const expandedSections = ref([])
const currentProfile = ref('default')
const isDirty = ref(false)
const lastSaved = ref('Never')

// Profile management
const profiles = ref([
  { id: 'default', name: 'Default Profile', type: 'system' },
  { id: 'dev', name: 'Development', type: 'user' },
  { id: 'staging', name: 'Staging', type: 'user' },
  { id: 'production', name: 'Production', type: 'user' }
])

// Tabs and sections schema
const tabs = ref([
  {
    label: 'General Settings',
    sections: [
      {
        title: 'System Configuration',
        fields: [
          {
            id: 'system-name',
            label: 'System Name',
            type: 'text',
            value: 'Enterprise Platform',
            required: true,
            placeholder: 'Enter system name',
            validation: {
              minLength: 3,
              maxLength: 50
            },
            errors: [],
            warnings: [],
            help: 'The name displayed in the system header'
          },
          {
            id: 'timezone',
            label: 'Default Timezone',
            type: 'select',
            value: 'UTC',
            options: [
              { value: 'UTC', label: 'UTC' },
              { value: 'America/New_York', label: 'New York' },
              { value: 'Europe/London', label: 'London' },
              { value: 'Asia/Tokyo', label: 'Tokyo' },
              { value: 'Australia/Sydney', label: 'Sydney' }
            ],
            errors: [],
            warnings: [],
            help: 'Set the default timezone for the system'
          },
          {
            id: 'maintenance-mode',
            label: 'Maintenance Mode',
            type: 'switch',
            value: false,
            errors: [],
            warnings: [],
            help: 'Enable maintenance mode to restrict access'
          }
        ]
      },
      {
        title: 'User Management',
        fields: [
          {
            id: 'max-users',
            label: 'Maximum Users',
            type: 'number',
            value: 1000,
            min: 1,
            max: 10000,
            step: 10,
            required: true,
            errors: [],
            warnings: [],
            help: 'Maximum number of users allowed in the system'
          },
          {
            id: 'auto-approve',
            label: 'Auto-Approve New Users',
            type: 'checkbox',
            value: false,
            errors: [],
            warnings: [],
            help: 'Automatically approve all new user registrations'
          }
        ]
      }
    ]
  },
  {
    label: 'Security',
    sections: [
      {
        title: 'Authentication',
        fields: [
          {
            id: 'auth-method',
            label: 'Authentication Method',
            type: 'select',
            value: 'local',
            options: [
              { value: 'local', label: 'Local Database' },
              { value: 'ldap', label: 'LDAP' },
              { value: 'sso', label: 'Single Sign-On' }
            ],
            errors: [],
            warnings: [],
            help: 'Choose the authentication method for user login'
          },
          {
            id: 'password-policy',
            label: 'Password Complexity',
            type: 'select',
            value: 'medium',
            options: [
              { value: 'low', label: 'Low (min 6 chars)' },
              { value: 'medium', label: 'Medium (min 8 chars, 1 digit)' },
              { value: 'high', label: 'High (min 12 chars, 1 digit, 1 special char)' }
            ],
            errors: [],
            warnings: [],
            help: 'Set password complexity requirements'
          }
        ]
      },
      {
        title: 'Encryption',
        fields: [
          {
            id: 'encryption-level',
            label: 'Data Encryption',
            type: 'select',
            value: 'aes-256',
            options: [
              { value: 'none', label: 'None' },
              { value: 'aes-128', label: 'AES-128' },
              { value: 'aes-256', label: 'AES-256' }
            ],
            errors: [],
            warnings: [],
            help: 'Select encryption level for sensitive data'
          },
          {
            id: 'session-timeout',
            label: 'Session Timeout (minutes)',
            type: 'number',
            value: 30,
            min: 5,
            max: 1440,
            step: 5,
            errors: [],
            warnings: [],
            help: 'Time after which user sessions expire'
          }
        ]
      }
    ]
  },
  {
    label: 'Notifications',
    sections: [
      {
        title: 'Email Settings',
        fields: [
          {
            id: 'smtp-host',
            label: 'SMTP Host',
            type: 'text',
            value: 'smtp.example.com',
            required: true,
            placeholder: 'smtp.example.com',
            errors: [],
            warnings: [],
            help: 'SMTP server hostname'
          },
          {
            id: 'smtp-port',
            label: 'SMTP Port',
            type: 'number',
            value: 587,
            min: 1,
            max: 65535,
            step: 1,
            required: true,
            errors: [],
            warnings: [],
            help: 'SMTP server port number'
          },
          {
            id: 'email-templates',
            label: 'Email Templates',
            type: 'textarea',
            value: 'Welcome email template\nPassword reset template',
            rows: 4,
            errors: [],
            warnings: [],
            help: 'Customize email templates for different events'
          }
        ]
      }
    ]
  }
])

// Undo/Redo functionality
const { 
  history, 
  canUndo, 
  canRedo, 
  undo, 
  redo,
  addToHistory 
} = useUndoRedo()

// IndexedDB integration
const { 
  saveToDB, 
  loadFromDB, 
  deleteFromDB 
} = useIndexedDB()

// Computed properties
const settingsData = computed(() => {
  return tabs.value.map(tab => ({
    ...tab,
    sections: tab.sections.map(section => ({
      ...section,
      fields: section.fields.map(field => ({
        ...field,
        value: field.value
      }))
    }))
  }))
})

// Methods
const toggleSection = (index) => {
  if (expandedSections.value.includes(index)) {
    expandedSections.value = expandedSections.value.filter(i => i !== index)
  } else {
    expandedSections.value.push(index)
  }
}

const onInputChange = (field) => {
  // Update history
  addToHistory({
    type: 'field-change',
    fieldId: field.id,
    oldValue: field.value,
    newValue: field.value,
    timestamp: Date.now()
  })
  
  // Mark as dirty
  isDirty.value = true
  
  // Validate after user interaction
  validateField(field)
}

const validateField = (field) => {
  // Clear previous errors/warnings
  field.errors = []
  field.warnings = []

  // Required validation
  if (field.required && (!field.value || field.value.toString().trim() === '')) {
    field.errors.push('This field is required')
  }

  // Type-specific validation
  if (field.type === 'text' && field.validation) {
    const value = field.value?.toString() || ''
    if (field.validation.minLength && value.length < field.validation.minLength) {
      field.errors.push(`Must be at least ${field.validation.minLength} characters`)
    }
    if (field.validation.maxLength && value.length > field.validation.maxLength) {
      field.errors.push(`Cannot exceed ${field.validation.maxLength} characters`)
    }
  }

  if (field.type === 'number' && field.validation) {
    if (field.validation.min !== undefined && field.value < field.validation.min) {
      field.errors.push(`Value must be at least ${field.validation.min}`)
    }
    if (field.validation.max !== undefined && field.value > field.validation.max) {
      field.errors.push(`Value cannot exceed ${field.validation.max}`)
    }
  }

  // Business rule validation
  if (field.id === 'max-users' && field.value > 10000) {
    field.warnings.push('Consider using a more scalable solution for large user bases')
  }

  // Update dirty state
  isDirty.value = true
}

const validateAllFields = () => {
  let isValid = true
  tabs.value.forEach(tab => {
    tab.sections.forEach(section => {
      section.fields.forEach(field => {
        validateField(field)
        if (field.errors.length > 0) {
          isValid = false
        }
      })
    })
  })
  return isValid
}

const saveSettings = async () => {
  if (!validateAllFields()) {
    alert('Please fix validation errors before saving')
    return
  }

  const settings = {
    profileId: currentProfile.value,
    data: settingsData.value,
    timestamp: Date.now(),
    version: '2.1.0'
  }

  try {
    await saveToDB('settings', settings)
    lastSaved.value = new Date().toLocaleString()
    isDirty.value = false
    alert('Settings saved successfully!')
  } catch (error) {
    console.error('Save failed:', error)
    alert('Failed to save settings. Please try again.')
  }
}

const loadProfile = async () => {
  try {
    const settings = await loadFromDB('settings', currentProfile.value)
    if (settings) {
      // Apply settings to form
      tabs.value.forEach(tab => {
        tab.sections.forEach(section => {
          section.fields.forEach(field => {
            const savedField = settings.data.find(t => t.sections.some(s => s.fields.some(f => f.id === field.id)))
            if (savedField) {
              const savedValue = savedField.sections.find(s => s.fields.some(f => f.id === field.id))
              if (savedValue) {
                const fieldValue = savedValue.fields.find(f => f.id === field.id)
                if (fieldValue) {
                  field.value = fieldValue.value
                }
              }
            }
          })
        })
      })
      isDirty.value = false
      lastSaved.value = new Date(settings.timestamp).toLocaleString()
    }
  } catch (error) {
    console.error('Load failed:', error)
    alert('Failed to load profile. Please try again.')
  }
}

const createNewProfile = () => {
  const profileName = prompt('Enter profile name:')
  if (profileName && profileName.trim()) {
    const newProfile = {
      id: `profile-${Date.now()}`,
      name: profileName.trim(),
      type: 'user'
    }
    profiles.value.push(newProfile)
    currentProfile.value = newProfile.id
    alert(`Profile "${profileName}" created successfully!`)
  }
}

const deleteProfile = () => {
  if (profiles.value.length <= 1) {
    alert('Cannot delete the last profile')
    return
  }

  const confirmDelete = confirm('Are you sure you want to delete this profile? This action cannot be undone.')
  if (confirmDelete) {
    const index = profiles.value.findIndex(p => p.id === currentProfile.value)
    if (index > -1) {
      const deletedProfile = profiles.value.splice(index, 1)[0]
      deleteFromDB('settings', deletedProfile.id)
      currentProfile.value = profiles.value[0].id
      alert(`Profile "${deletedProfile.name}" deleted successfully!`)
    }
  }
}

const exportProfile = () => {
  const settings = {
    profileId: currentProfile.value,
    data: settingsData.value,
    timestamp: Date.now(),
    version: '2.1.0'
  }

  const jsonStr = JSON.stringify(settings, null, 2)
  const blob = new Blob([jsonStr], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  
  const link = document.createElement('a')
  link.href = url
  link.download = `settings-${currentProfile.value}-${Date.now()}.json`
  link.click()
  
  URL.revokeObjectURL(url)
}

const importProfile = async () => {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = '.json'
  input.onchange = async (e) => {
    const file = e.target.files[0]
    if (!file) return
    
    try {
      const reader = new FileReader()
      reader.onload = async (event) => {
        const importedSettings = JSON.parse(event.target.result)
        
        // Validate import
        if (!importedSettings.data || !Array.isArray(importedSettings.data)) {
          alert('Invalid settings file format')
          return
        }
        
        // Apply imported settings
        tabs.value.forEach(tab => {
          tab.sections.forEach(section => {
            section.fields.forEach(field => {
              const importedField = importedSettings.data.find(t => t.sections.some(s => s.fields.some(f => f.id === field.id)))
              if (importedField) {
                const fieldValue = importedField.sections.find(s => s.fields.some(f => f.id === field.id))
                if (fieldValue) {
                  const fieldData = fieldValue.fields.find(f => f.id === field.id)
                  if (fieldData) {
                    field.value = fieldData.value
                  }
                }
              }
            })
          })
        })
        
        // Update profile
        const profileName = prompt('Enter profile name for imported settings:', importedSettings.profileId || 'Imported Profile')
        if (profileName && profileName.trim()) {
          const newProfile = {
            id: `profile-${Date.now()}`,
            name: profileName.trim(),
            type: 'user'
          }
          profiles.value.push(newProfile)
          currentProfile.value = newProfile.id
          await saveToDB('settings', importedSettings)
          alert('Settings imported successfully!')
        }
      }
      reader.readAsText(file)
    } catch (error) {
      console.error('Import failed:', error)
      alert('Failed to import settings. Please check the file format.')
    }
  }
  input.click()
}

// Keyboard accessibility
const handleKeyDown = (e) => {
  // Undo/Redo shortcuts
  if (e.ctrlKey || e.metaKey) {
    if (e.key === 'z' && canUndo.value) {
      e.preventDefault()
      undo()
    } else if (e.key === 'y' && canRedo.value) {
      e.preventDefault()
      redo()
    }
  }
  
  // Tab navigation
  if (e.key === 'Tab') {
    // Handle tabbing through form elements
    const focusableElements = document.querySelectorAll('input, select, textarea, button, [tabindex]:not([tabindex="-1"])')
    const focusableArray = Array.from(focusableElements)
    const currentIndex = focusableArray.indexOf(document.activeElement)
    
    if (e.shiftKey) {
      // Shift+Tab
      const prevIndex = currentIndex === 0 ? focusableArray.length - 1 : currentIndex - 1
      focusableArray[prevIndex]?.focus()
    } else {
      // Tab
      const nextIndex = currentIndex === focusableArray.length - 1 ? 0 : currentIndex + 1
      focusableArray[nextIndex]?.focus()
    }
  }
}

// Lifecycle hooks
onMounted(() => {
  // Initialize
  expandedSections.value = [0, 1] // Expand first two sections by default
  
  // Load saved settings
  loadProfile()
  
  // Add keyboard event listener
  document.addEventListener('keydown', handleKeyDown)
  
  // Clean up
  return () => {
    document.removeEventListener('keydown', handleKeyDown)
  }
})

// Watchers
watch(isDirty, (newVal) => {
  // Update document title
  if (newVal) {
    document.title = 'Enterprise Settings Panel *'
  } else {
    document.title = 'Enterprise Settings Panel'
  }
})

watch(currentProfile, (newProfileId) => {
  loadProfile()
})
</script>

<style scoped>
.enterprise-settings-panel {
  max-width: 1400px;
  margin: 0 auto;
  padding: 20px;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  background-color: #f5f7fa;
  min-height: 100vh;
}

.panel-header {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 30px;
  padding-bottom: 20px;
  border-bottom: 1px solid #e0e0e0;
}

.header-left h1 {
  color: #2c3e50;
  margin: 0 0 10px 0;
  font-size: 28px;
}

.subtitle {
  color: #7f8c8d;
  margin: 0;
  font-size: 16px;
}

.header-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 15px;
}

.status-indicator {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  font-weight: 500;
}

.status-indicator.dirty .dot {
  background-color: #e74c3c;
}

.status-indicator.saved .dot {
  background-color: #27ae60;
}

.dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
}

.action-buttons {
  display: flex;
  gap: 10px;
}

.btn-primary, .btn-secondary, .btn-outline, .btn-danger, .btn-tertiary {
  padding: 8px 16px;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-weight: 600;
  transition: all 0.2s ease;
  display: flex;
  align-items: center;
  gap: 6px;
}

.btn-primary {
  background-color: #3498db;
  color: white;
}

.btn-primary:hover {
  background-color: #2980b9;
}

.btn-secondary {
  background-color: #95a5a6;
  color: white;
}

.btn-secondary:hover {
  background-color: #7f8c8d;
}

.btn-outline {
  background-color: transparent;
  border: 1px solid #3498db;
  color: #3498db;
}

.btn-outline:hover {
  background-color: #e3f2fd;
}

.btn-danger {
  background-color: #e74c3c;
  color: white;
}

.btn-danger:hover {
  background-color: #c0392b;
}

.btn-tertiary {
  background-color: transparent;
  border: 1px solid #ddd;
  color: #2c3e50;
}

.btn-tertiary:hover {
  background-color: #f0f0f0;
}

.btn-primary:disabled, .btn-secondary:disabled, .btn-outline:disabled, .btn-danger:disabled, .btn-tertiary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.profile-section {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
  padding: 20px;
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.profile-controls {
  display: flex;
  align-items: center;
  gap: 15px;
}

.profile-controls label {
  font-weight: 600;
  color: #2c3e50;
}

.profile-controls select {
  padding: 8px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
}

.profile-actions {
  display: flex;
  gap: 10px;
}

.settings-tabs {
  background: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
  overflow: hidden;
}

.tab-nav {
  display: flex;
  border-bottom: 1px solid #ddd;
}

.tab-nav button {
  padding: 15px 20px;
  background: #f5f5f5;
  border: none;
  border-bottom: 3px solid transparent;
  cursor: pointer;
  font-weight: 600;
  color: #7f8c8d;
  transition: all 0.2s ease;
}

.tab-nav button.active {
  background: white;
  color: #3498db;
  border-bottom-color: #3498db;
}

.tab-nav button:hover {
  background: #e9e9e9;
  color: #3498db;
}

.tab-panels {
  padding: 20px;
}

.tab-panel {
  display: none;
}

.tab-panel.active {
  display: block;
}

.settings-section {
  margin-bottom: 30px;
  border: 1px solid #eee;
  border-radius: 6px;
  overflow: hidden;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.section-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  background: #f8f9fa;
  border-bottom: 1px solid #eee;
  cursor: pointer;
  transition: background 0.2s ease;
}

.section-header:hover {
  background: #e9ecef;
}

.section-title {
  margin: 0;
  color: #2c3e50;
  font-size: 18px;
  font-weight: 600;
}

.section-count {
  background: #3498db;
  color: white;
  font-size: 12px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 12px;
  margin-left: 10px;
}

.toggle-icon {
  font-size: 14px;
  transition: transform 0.2s ease;
}

.toggle-icon.expanded {
  transform: rotate(180deg);
}

.section-content {
  padding: 20px;
  background: white;
  border-top: 1px solid #eee;
}

.setting-field {
  margin-bottom: 20px;
  padding: 15px;
  border: 1px solid #eee;
  border-radius: 4px;
  transition: all 0.2s ease;
}

.setting-field.invalid {
  border-color: #e74c3c;
  background-color: #fdf2f2;
}

.setting-field.warning {
  border-color: #f39c12;
  background-color: #fdf8e9;
}

.field-label {
  display: block;
  margin-bottom: 8px;
  font-weight: 600;
  color: #2c3e50;
}

.required {
  color: #e74c3c;
}

.field-input {
  position: relative;
}

.form-input, .form-select, .form-textarea {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid #ddd;
  border-radius: 4px;
  font-size: 14px;
  transition: all 0.2s ease;
}

.form-input:focus, .form-select:focus, .form-textarea:focus {
  outline: none;
  border-color: #3498db;
  box-shadow: 0 0 0 2px rgba(52, 152, 219, 0.2);
}

.form-select {
  height: 40px;
}

.form-textarea {
  min-height: 80px;
  resize: vertical;
}

.checkbox-wrapper {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}

.checkbox-custom {
  width: 18px;
  height: 18px;
  border: 2px solid #ddd;
  border-radius: 4px;
  display: inline-block;
  position: relative;
  transition: all 0.2s ease;
}

.checkbox-wrapper input[type="checkbox"]:checked + .checkbox-custom {
  background-color: #3498db;
  border-color: #3498db;
}

.checkbox-wrapper input[type="checkbox"]:checked + .checkbox-custom::after {
  content: '✓';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: white;
  font-size: 12px;
  font-weight: bold;
}

.switch-wrapper {
  display: flex;
  align-items: center;
  gap: 10px;
  cursor: pointer;
}

.switch-slider {
  width: 40px;
  height: 20px;
  background: #ccc;
  border-radius: 10px;
  position: relative;
  transition: all 0.2s ease;
  cursor: pointer;
}

.switch-wrapper input[type="checkbox"]:checked + .switch-slider {
  background: #3498db;
}

.switch-wrapper input[type="checkbox"]:checked + .switch-slider::after {
  content: '';
  position: absolute;
  width: 16px;
  height: 16px;
  background: white;
  border-radius: 50%;
  top: 2px;
  left: 2px;
  transition: all 0.2s ease;
}

.switch-label {
  font-weight: 600;
  color: #2c3e50;
}

.error-messages, .warning-messages {
  margin-top: 8px;
}

.error-message, .warning-message {
  font-size: 12px;
  padding: 6px 10px;
  border-radius: 4px;
  margin-bottom: 4px;
}

.error-message {
  background-color: #fdf2f2;
  color: #e74c3c;
  border: 1px solid #f5c6cb;
}

.warning-message {
  background-color: #fdf8e9;
  color: #f39c12;
  border: 1px solid #f3c655;
}

.help-text {
  font-size: 12px;
  color: #7f8c8d;
  margin-top: 6px;
  font-style: italic;
}

.status-bar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  background: white;
  border-top: 1px solid #ddd;
  position: fixed;
  bottom: 0;
  left: 0;
  right: 0;
  box-shadow: 0 -2px 4px rgba(0,0,0,0.1);
  z-index: 1000;
}

.status-left {
  display: flex;
  align-items: center;
  gap: 15px;
  color: #7f8c8d;
  font-size: 14px;
}

.separator {
  color: #ddd;
}

.status-right {
  display: flex;
  gap: 10px;
}

/* Animations */
.slide-enter-active, .slide-leave-active {
  transition: all 0.3s ease;
}

.slide-enter-from, .slide-leave-to {
  opacity: 0;
  height: 0;
  padding: 0;
  margin: 0;
}

.slide-enter-to, .slide-leave-from {
  opacity: 1;
  height: auto;
  padding: 20px;
  margin: 0;
}

/* Responsive Design */
@media (max-width: 768px) {
  .panel-header {
    flex-direction: column;
    align-items: flex-start;
    gap: 15px;
  }
  
  .header-right {
    align-items: flex-end;
  }
  
  .profile-section {
    flex-direction: column;
    gap: 15px;
  }
  
  .action-buttons {
    flex-wrap: wrap;
  }
  
  .settings-tabs {
    border-radius: 0;
  }
  
  .tab-nav {
    overflow-x: auto;
    white-space: nowrap;
  }
  
  .tab-nav button {
    padding: 12px 16px;
    min-width: 120px;
  }
  
  .tab-panels {
    padding: 15px;
  }
  
  .setting-field {
    padding: 12px;
  }
  
  .status-bar {
    padding: 12px 15px;
    flex-direction: column;
    gap: 10px;
    text-align: center;
  }
  
  .status-left {
    justify-content: center;
  }
  
  .status-right {
    justify-content: center;
  }
}

/* Focus indicators */
[tabindex]:focus {
  outline: 2px solid #3498db;
  outline-offset: 2px;
}

/* Keyboard navigation */
[tabindex="0"]:focus {
  box-shadow: 0 0 0 3px rgba(52, 152, 219, 0.3);
}

/* Accessibility improvements */
[aria-invalid="true"] {
  border-color: #e74c3c !important;
}

[aria-invalid="true"]::after {
  content: "Error";
  position: absolute;
  top: 100%;
  left: 0;
  font-size: 12px;
  color: #e74c3c;
  margin-top: 4px;
}

[aria-required="true"]::after {
  content: "*";
  color: #e74c3c;
  margin-left: 2px;
}
</style>
