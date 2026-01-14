<template>
  <div :class="['product-configurator', { dark: isDarkMode }]">
    <div class="header">
      <h1>Customize Your {{ product.name }}</h1>
      <div class="theme-toggle">
        <button @click="toggleTheme">
          {{ isDarkMode ? '☀️ Light' : '🌙 Dark' }}
        </button>
      </div>
    </div>

    <div class="main-content">
      <!-- Product Preview -->
      <div class="preview-section">
        <div class="preview-container">
          <transition name="fade" mode="out-in">
            <img 
              :key="previewImage" 
              :src="previewImage" 
              :alt="product.name"
              class="product-image"
            />
          </transition>
          <div class="price-tag">
            ${{ totalPrice.toFixed(2) }}
          </div>
        </div>
      </div>

      <!-- Configuration Options -->
      <div class="config-section">
        <div class="options-container">
          <div 
            v-for="attribute in product.attributes" 
            :key="attribute.name"
            class="attribute-group"
          >
            <h3>{{ attribute.label }}</h3>
            <div class="options-grid">
              <div
                v-for="option in attribute.options"
                :key="option.value"
                :class="[
                  'option-card',
                  { 
                    selected: selectedOptions[attribute.name] === option.value,
                    disabled: isOptionDisabled(attribute.name, option.value)
                  }
                ]"
                @click="selectOption(attribute.name, option.value)"
              >
                <div class="option-preview">
                  <img 
                    v-if="option.image" 
                    :src="option.image" 
                    :alt="option.label"
                  />
                  <span v-else>{{ option.label.charAt(0) }}</span>
                </div>
                <div class="option-info">
                  <span class="option-label">{{ option.label }}</span>
                  <span class="option-price" v-if="option.price > 0">
                    +${{ option.price }}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Configuration Summary -->
        <div class="summary-section">
          <h3>Your Configuration</h3>
          <ul class="selected-options">
            <li v-for="(value, key) in selectedOptions" :key="key">
              <span class="option-name">{{ getAttributeLabel(key) }}:</span>
              <span class="option-value">{{ getOptionLabel(key, value) }}</span>
            </li>
          </ul>
          
          <div class="total-price">
            Total: <strong>${{ totalPrice.toFixed(2) }}</strong>
          </div>
          
          <div class="actions">
            <button @click="saveConfiguration" class="save-btn">
              Save Configuration
            </button>
            <button @click="exportConfiguration" class="export-btn">
              Export as JSON
            </button>
            <button @click="generateShareLink" class="share-btn">
              Share Configuration
            </button>
          </div>
          
          <div v-if="shareLink" class="share-link">
            <input :value="shareLink" readonly />
            <button @click="copyShareLink">Copy</button>
          </div>
        </div>
      </div>
    </div>

    <!-- Saved Presets -->
    <div class="presets-section" v-if="savedPresets.length > 0">
      <h3>Saved Presets</h3>
      <div class="presets-grid">
        <div
          v-for="(preset, index) in savedPresets"
          :key="index"
          class="preset-card"
          @click="loadPreset(preset)"
        >
          <div class="preset-preview">
            <img :src="getPresetImage(preset)" :alt="preset.name" />
          </div>
          <div class="preset-info">
            <h4>{{ preset.name }}</h4>
            <p>${{ calculatePresetPrice(preset).toFixed(2) }}</p>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
// CSWID-2025-00SAJ1

import { ref, reactive, computed, onMounted, watch } from 'vue'

export default {
  name: 'ProductConfigurator',
  setup() {
    // Theme management
    const isDarkMode = ref(false)
    const toggleTheme = () => {
      isDarkMode.value = !isDarkMode.value
      localStorage.setItem('theme', isDarkMode.value ? 'dark' : 'light')
    }

    // Product data
    const product = reactive({
      name: 'Premium Laptop',
      basePrice: 1299.99,
      attributes: [
        {
          name: 'color',
          label: 'Color',
          options: [
            { value: 'black', label: 'Midnight Black', price: 0, image: '/api/placeholder/50/50' },
            { value: 'silver', label: 'Silver', price: 0, image: '/api/placeholder/50/50' },
            { value: 'gold', label: 'Gold', price: 199.99, image: '/api/placeholder/50/50' }
          ]
        },
        {
          name: 'storage',
          label: 'Storage',
          options: [
            { value: '256gb', label: '256GB SSD', price: 0 },
            { value: '512gb', label: '512GB SSD', price: 99.99 },
            { value: '1tb', label: '1TB SSD', price: 199.99 }
          ]
        },
        {
          name: 'ram',
          label: 'Memory',
          options: [
            { value: '8gb', label: '8GB RAM', price: 0 },
            { value: '16gb', label: '16GB RAM', price: 149.99 },
            { value: '32gb', label: '32GB RAM', price: 299.99 }
          ]
        }
      ]
    })

    // Configuration state
    const selectedOptions = reactive({})
    const shareLink = ref('')

    // Initialize default selections
    const initializeDefaultOptions = () => {
      product.attributes.forEach(attr => {
        selectedOptions[attr.name] = attr.options[0].value
      })
    }

    // Computed properties
    const previewImage = computed(() => {
      // In a real app, this would generate a dynamic image based on selections
      return `/api/placeholder/400/300?text=${selectedOptions.color || 'default'}`
    })

    const totalPrice = computed(() => {
      let total = product.basePrice
      for (const [attrName, value] of Object.entries(selectedOptions)) {
        const attribute = product.attributes.find(a => a.name === attrName)
        const option = attribute.options.find(o => o.value === value)
        if (option) {
          total += option.price
        }
      }
      return total
    })

    // Methods
    const selectOption = (attributeName, value) => {
      if (!isOptionDisabled(attributeName, value)) {
        selectedOptions[attributeName] = value
      }
    }

    const isOptionDisabled = (attributeName, value) => {
      // Example validation: Gold color only available with 16GB or more RAM
      if (attributeName === 'color' && value === 'gold') {
        return selectedOptions.ram === '8gb'
      }
      return false
    }

    const getAttributeLabel = (name) => {
      const attr = product.attributes.find(a => a.name === name)
      return attr ? attr.label : name
    }

    const getOptionLabel = (attrName, value) => {
      const attribute = product.attributes.find(a => a.name === attrName)
      const option = attribute?.options.find(o => o.value === value)
      return option ? option.label : value
    }

    // Configuration management
    const savedPresets = ref([])

    const saveConfiguration = () => {
      const presetName = prompt('Enter a name for this configuration:')
      if (presetName) {
        const newPreset = {
          name: presetName,
          options: { ...selectedOptions },
          timestamp: new Date().toISOString()
        }
        savedPresets.value.push(newPreset)
        savePresetsToStorage()
      }
    }

    const loadPreset = (preset) => {
      Object.assign(selectedOptions, preset.options)
    }

    const exportConfiguration = () => {
      const dataStr = JSON.stringify({
        product: product.name,
        options: selectedOptions,
        price: totalPrice.value
      }, null, 2)
      
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr)
      const exportFileDefaultName = 'configuration.json'
      
      const linkElement = document.createElement('a')
      linkElement.setAttribute('href', dataUri)
      linkElement.setAttribute('download', exportFileDefaultName)
      linkElement.click()
    }

    const generateShareLink = () => {
      // In a real app, this would generate a real shareable link
      shareLink.value = `${window.location.origin}/configurator?config=${encodeURIComponent(JSON.stringify(selectedOptions))}`
    }

    const copyShareLink = () => {
      navigator.clipboard.writeText(shareLink.value)
        .then(() => {
          alert('Link copied to clipboard!')
        })
    }

    const getPresetImage = (preset) => {
      // In a real app, this would generate a preview image for the preset
      return `/api/placeholder/100/100?text=${preset.options.color || 'default'}`
    }

    const calculatePresetPrice = (preset) => {
      let total = product.basePrice
      for (const [attrName, value] of Object.entries(preset.options)) {
        const attribute = product.attributes.find(a => a.name === attrName)
        const option = attribute.options.find(o => o.value === value)
        if (option) {
          total += option.price
        }
      }
      return total
    }

    // Storage management
    const savePresetsToStorage = () => {
      localStorage.setItem('productPresets', JSON.stringify(savedPresets.value))
    }

    const loadPresetsFromStorage = () => {
      const saved = localStorage.getItem('productPresets')
      if (saved) {
        savedPresets.value = JSON.parse(saved)
      }
    }

    // Lifecycle
    onMounted(() => {
      // Load theme preference
      const savedTheme = localStorage.getItem('theme')
      if (savedTheme) {
        isDarkMode.value = savedTheme === 'dark'
      }
      
      // Initialize options
      initializeDefaultOptions()
      
      // Load saved presets
      loadPresetsFromStorage()
      
      // Check for shared configuration in URL
      const urlParams = new URLSearchParams(window.location.search)
      const configParam = urlParams.get('config')
      if (configParam) {
        try {
          const sharedConfig = JSON.parse(decodeURIComponent(configParam))
          Object.assign(selectedOptions, sharedConfig)
        } catch (e) {
          console.error('Invalid shared configuration')
        }
      }
    })

    // Watch for changes to save presets
    watch(savedPresets, savePresetsToStorage, { deep: true })

    return {
      isDarkMode,
      toggleTheme,
      product,
      selectedOptions,
      previewImage,
      totalPrice,
      selectOption,
      isOptionDisabled,
      getAttributeLabel,
      getOptionLabel,
      savedPresets,
      saveConfiguration,
      loadPreset,
      exportConfiguration,
      generateShareLink,
      copyShareLink,
      shareLink,
      getPresetImage,
      calculatePresetPrice
    }
  }
}
</script>

<style scoped>
.product-configurator {
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
  background-color: #f8f9fa;
  min-height: 100vh;
  transition: background-color 0.3s;
}

.product-configurator.dark {
  background-color: #1a1a1a;
  color: #f0f0f0;
}

.header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 30px;
}

.header h1 {
  margin: 0;
  font-size: 2.5rem;
  color: #333;
}

.product-configurator.dark .header h1 {
  color: #f0f0f0;
}

.theme-toggle button {
  padding: 10px 15px;
  border-radius: 20px;
  border: none;
  background-color: #3498db;
  color: white;
  cursor: pointer;
  font-weight: bold;
  transition: background-color 0.3s;
}

.theme-toggle button:hover {
  background-color: #2980b9;
}

.main-content {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 30px;
  margin-bottom: 40px;
}

.preview-section {
  display: flex;
  flex-direction: column;
  align-items: center;
}

.preview-container {
  position: relative;
  width: 100%;
  max-width: 500px;
  height: 400px;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  border-radius: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 10px 30px rgba(0,0,0,0.1);
  overflow: hidden;
}

.product-configurator.dark .preview-container {
  background: linear-gradient(135deg, #2c3e50 0%, #1a1a2e 100%);
}

.product-image {
  max-width: 80%;
  max-height: 80%;
  object-fit: contain;
  border-radius: 10px;
}

.price-tag {
  position: absolute;
  top: 20px;
  right: 20px;
  background-color: #e74c3c;
  color: white;
  padding: 10px 15px;
  border-radius: 30px;
  font-weight: bold;
  font-size: 1.2rem;
  box-shadow: 0 4px 10px rgba(0,0,0,0.2);
}

.config-section {
  display: flex;
  flex-direction: column;
  gap: 30px;
}

.options-container {
  display: flex;
  flex-direction: column;
  gap: 25px;
}

.attribute-group h3 {
  margin-top: 0;
  margin-bottom: 15px;
  font-size: 1.4rem;
  color: #2c3e50;
}

.product-configurator.dark .attribute-group h3 {
  color: #ecf0f1;
}

.options-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 15px;
}

.option-card {
  border: 2px solid #e0e0e0;
  border-radius: 12px;
  padding: 15px;
  cursor: pointer;
  transition: all 0.3s ease;
  background-color: white;
  text-align: center;
}

.product-configurator.dark .option-card {
  background-color: #2c2c2c;
  border-color: #444;
}

.option-card:hover:not(.disabled) {
  transform: translateY(-5px);
  box-shadow: 0 5px 15px rgba(0,0,0,0.1);
  border-color: #3498db;
}

.option-card.selected {
  border-color: #3498db;
  background-color: #e1f0fa;
  box-shadow: 0 0 0 2px #3498db;
}

.product-configurator.dark .option-card.selected {
  background-color: #1e3a5f;
}

.option-card.disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.option-preview {
  width: 60px;
  height: 60px;
  margin: 0 auto 10px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  background-color: #f8f9fa;
  overflow: hidden;
}

.product-configurator.dark .option-preview {
  background-color: #3a3a3a;
}

.option-preview img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.option-preview span {
  font-size: 1.5rem;
  font-weight: bold;
}

.option-info {
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.option-label {
  font-weight: 500;
  font-size: 0.9rem;
}

.option-price {
  font-size: 0.8rem;
  color: #27ae60;
  font-weight: bold;
}

.summary-section {
  background-color: white;
  border-radius: 15px;
  padding: 25px;
  box-shadow: 0 5px 15px rgba(0,0,0,0.05);
}

.product-configurator.dark .summary-section {
  background-color: #2c2c2c;
}

.summary-section h3 {
  margin-top: 0;
  color: #2c3e50;
}

.product-configurator.dark .summary-section h3 {
  color: #ecf0f1;
}

.selected-options {
  list-style: none;
  padding: 0;
  margin: 20px 0;
}

.selected-options li {
  display: flex;
  justify-content: space-between;
  padding: 10px 0;
  border-bottom: 1px solid #eee;
}

.product-configurator.dark .selected-options li {
  border-bottom: 1px solid #444;
}

.option-name {
  font-weight: 500;
}

.option-value {
  color: #3498db;
}

.total-price {
  font-size: 1.4rem;
  text-align: right;
  margin: 20px 0;
  padding-top: 15px;
  border-top: 2px solid #eee;
}

.product-configurator.dark .total-price {
  border-top: 2px solid #444;
}

.actions {
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.actions button {
  flex: 1;
  min-width: 120px;
  padding: 12px 15px;
  border: none;
  border-radius: 8px;
  cursor: pointer;
  font-weight: bold;
  transition: all 0.3s;
}

.save-btn {
  background-color: #27ae60;
  color: white;
}

.save-btn:hover {
  background-color: #219653;
}

.export-btn {
  background-color: #3498db;
  color: white;
}

.export-btn:hover {
  background-color: #2980b9;
}

.share-btn {
  background-color: #9b59b6;
  color: white;
}

.share-btn:hover {
  background-color: #8e44ad;
}

.share-link {
  display: flex;
  gap: 10px;
  margin-top: 15px;
}

.share-link input {
  flex: 1;
  padding: 10px;
  border: 1px solid #ddd;
  border-radius: 5px;
}

.product-configurator.dark .share-link input {
  background-color: #3a3a3a;
  border-color: #555;
  color: white;
}

.presets-section {
  margin-top: 40px;
}

.presets-section h3 {
  margin-bottom: 20px;
  color: #2c3e50;
}

.product-configurator.dark .presets-section h3 {
  color: #ecf0f1;
}

.presets-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 20px;
}

.preset-card {
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 5px 15px rgba(0,0,0,0.1);
  cursor: pointer;
  transition: transform 0.3s;
  background-color: white;
}

.product-configurator.dark .preset-card {
  background-color: #2c2c2c;
}

.preset-card:hover {
  transform: translateY(-5px);
}

.preset-preview {
  height: 150px;
  background: linear-gradient(135deg, #f5f7fa 0%, #c3cfe2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
}

.product-configurator.dark .preset-preview {
  background: linear-gradient(135deg, #2c3e50 0%, #1a1a2e 100%);
}

.preset-preview img {
  max-width: 80%;
  max-height: 80%;
  object-fit: contain;
}

.preset-info {
  padding: 15px;
  text-align: center;
}

.preset-info h4 {
  margin: 0 0 5px 0;
  color: #2c3e50;
}

.product-configurator.dark .preset-info h4 {
  color: #ecf0f1;
}

.preset-info p {
  margin: 0;
  color: #e74c3c;
  font-weight: bold;
}

/* Transitions */
.fade-enter-active, .fade-leave-active {
  transition: opacity 0.3s;
}
.fade-enter-from, .fade-leave-to {
  opacity: 0;
}

/* Responsive design */
@media (max-width: 768px) {
  .main-content {
    grid-template-columns: 1fr;
  }
  
  .header {
    flex-direction: column;
    gap: 15px;
    text-align: center;
  }
  
  .actions {
    flex-direction: column;
  }
  
  .actions button {
    width: 100%;
  }
  
  .share-link {
    flex-direction: column;
  }
}
</style>
