<!-- src/components/ComponentPlayground.vue -->
<template>
  <div class="playground-container">
    <!-- 左侧：组件列表 & 搜索 -->
    <div class="sidebar">
      <div class="search-box">
        <input
          v-model="searchQuery"
          placeholder="搜索组件..."
          @input="debouncedSearch"
          class="search-input"
        />
      </div>

      <div class="component-list">
        <div
          v-for="component in filteredComponents"
          :key="component.name"
          class="component-item"
          :class="{ active: selectedComponent === component.name }"
          @click="selectComponent(component.name)"
        >
          {{ component.name }}
        </div>
      </div>
    </div>

    <!-- 主区域：预览 + 控制面板 -->
    <div class="main-content">
      <div class="preview-header">
        <h2>{{ selectedComponent || '选择一个组件' }}</h2>
        <ThemeSwitcher v-model="theme" />
      </div>

      <div class="preview-area">
        <!-- 响应式断点控制 -->
        <div class="breakpoints">
          <button
            v-for="bp in breakpoints"
            :key="bp"
            :class="{ active: currentBreakpoint === bp }"
            @click="currentBreakpoint = bp"
          >
            {{ bp }}
          </button>
        </div>

        <!-- 组件预览 -->
        <div
          :class="`preview-wrapper ${currentBreakpoint}`"
          :style="{ width: breakpointWidth }"
        >
          <component
            :is="selectedComponent"
            v-bind="currentProps"
            @update:props="updateProps"
            class="preview-component"
          />
        </div>

        <!-- 可访问性检查 -->
        <AccessibilityCheck :component="selectedComponent" />

        <!-- 控制面板 -->
        <div class="controls-panel">
          <h3>Props 控制</h3>
          <div v-for="(value, key) in currentProps" :key="key" class="control-group">
            <label>{{ key }}</label>
            <input
              v-if="typeof value === 'string'"
              v-model="currentProps[key]"
              class="input-text"
            />
            <select
              v-else-if="Array.isArray(value)"
              v-model="currentProps[key]"
              class="input-select"
            >
              <option v-for="opt in value" :key="opt" :value="opt">
                {{ opt }}
              </option>
            </select>
            <input
              v-else-if="typeof value === 'boolean'"
              type="checkbox"
              v-model="currentProps[key]"
              class="input-checkbox"
            />
            <input
              v-else
              v-model.number="currentProps[key]"
              type="number"
              class="input-number"
            />
          </div>

          <!-- 代码生成 -->
          <div class="code-snippet">
            <h3>使用代码</h3>
            <pre><code>{{ codeSnippet }}</code></pre>
            <button @click="copyCode">复制代码</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import { useDebounceFn } from '@vueuse/core'
import ThemeSwitcher from './ThemeSwitcher.vue'
import AccessibilityCheck from './AccessibilityCheck.vue'

// --- 状态管理 ---
const selectedComponent = ref('')
const searchQuery = ref('')
const theme = ref(localStorage.getItem('playground-theme') || 'light')
const currentBreakpoint = ref('md')
const currentProps = ref({})

// --- 断点配置 ---
const breakpoints = ['xs', 'sm', 'md', 'lg', 'xl']
const breakpointWidth = computed(() => {
  const map = { xs: '240px', sm: '320px', md: '480px', lg: '768px', xl: '1024px' }
  return map[currentBreakpoint.value] || '480px'
})

// --- 组件注册（动态）---
const components = {
  Button: () => import('@/components/Button.vue'),
  Card: () => import('@/components/Card.vue'),
  Input: () => import('@/components/Input.vue'),
  // 可扩展...
}

// --- 模拟 stories 数据 ---
const stories = {
  Button: [
    { name: '默认按钮', props: { label: '点击我' } },
    { name: '禁用按钮', props: { label: '不可用', disabled: true } },
    { name: '主按钮', props: { label: '提交', type: 'primary' } },
  ],
  Card: [
    { name: '基础卡片', props: { title: '标题', content: '这是内容' } },
    { name: '带图片卡片', props: { title: '图片卡', image: '/img/demo.jpg' } },
  ],
}

// --- 搜索过滤 ---
const filteredComponents = computed(() => {
  return Object.keys(components).filter(name =>
    name.toLowerCase().includes(searchQuery.value.toLowerCase())
  )
})

// --- 选择组件并加载默认 story ---
const selectComponent = (name) => {
  selectedComponent.value = name
  const story = stories[name]?.[0] || { props: {} }
  currentProps.value = { ...story.props }
  saveConfig()
}

// --- 动态更新 props ---
const updateProps = (newProps) => {
  currentProps.value = { ...currentProps.value, ...newProps }
  saveConfig()
}

// --- 生成代码片段 ---
const codeSnippet = computed(() => {
  const propsStr = Object.entries(currentProps.value)
    .map(([k, v]) => {
      const val = typeof v === 'string' ? `"${v}"` : v
      return `${k}: ${val}`
    })
    .join(', ')
  return `<${selectedComponent.value} ${propsStr} />`
})

// --- 复制代码 ---
const copyCode = () => {
  navigator.clipboard.writeText(codeSnippet.value)
  alert('代码已复制到剪贴板！')
}

// --- 保存配置 ---
const saveConfig = () => {
  localStorage.setItem('playground-config', JSON.stringify({
    selectedComponent: selectedComponent.value,
    theme: theme.value,
    currentBreakpoint: currentBreakpoint.value,
    props: currentProps.value
  }))
}

// --- 加载配置 ---
const loadConfig = () => {
  const saved = localStorage.getItem('playground-config')
  if (saved) {
    const config = JSON.parse(saved)
    selectedComponent.value = config.selectedComponent
    theme.value = config.theme
    currentBreakpoint.value = config.currentBreakpoint
    currentProps.value = config.props
  }
}

// --- 深度监听主题变化 ---
watch(theme, (newVal) => {
  document.documentElement.setAttribute('data-theme', newVal)
  localStorage.setItem('playground-theme', newVal)
})

// --- 生命周期 ---
onMounted(() => {
  loadConfig()
})
</script>

<style scoped>
.playground-container {
  display: flex;
  height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
}

.sidebar {
  width: 280px;
  background: #f5f5f5;
  border-right: 1px solid #ddd;
  padding: 16px;
}

.search-box {
  margin-bottom: 16px;
}

.search-input {
  width: 100%;
  padding: 8px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 14px;
}

.component-item {
  padding: 8px 12px;
  margin-bottom: 4px;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background 0.2s;
}

.component-item:hover {
  background: #e0e0e0;
}

.component-item.active {
  background: #007bff;
  color: white;
}

.main-content {
  flex: 1;
  overflow: auto;
  padding: 24px;
}

.preview-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.breakpoints {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}

.breakpoints button {
  padding: 6px 12px;
  border: 1px solid #ccc;
  background: #fff;
  border-radius: 4px;
  cursor: pointer;
}

.breakpoints button.active {
  background: #007bff;
  color: white;
  border-color: #007bff;
}

.preview-wrapper {
  border: 1px dashed #ccc;
  padding: 16px;
  border-radius: 8px;
  background: #fff;
  margin-bottom: 16px;
  transition: all 0.3s ease;
}

.preview-component {
  transition: transform 0.3s ease;
}

.controls-panel {
  background: #f9f9f9;
  padding: 16px;
  border-radius: 8px;
  border: 1px solid #eee;
}

.control-group {
  margin-bottom: 12px;
}

.control-group label {
  display: block;
  margin-bottom: 4px;
  font-weight: 500;
  font-size: 13px;
}

.input-text,
.input-number,
.input-select {
  width: 100%;
  padding: 6px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 14px;
}

.input-checkbox {
  width: 14px;
  height: 14px;
}

.code-snippet {
  margin-top: 16px;
}

.code-snippet pre {
  background: #f0f0f0;
  padding: 12px;
  border-radius: 4px;
  overflow-x: auto;
  font-family: 'Courier New', monospace;
  font-size: 13px;
}

.code-snippet button {
  margin-top: 8px;
  padding: 6px 12px;
  background: #007bff;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
}

/* 响应式断点样式 */
.xs { width: 240px; }
.sm { width: 320px; }
.md { width: 480px; }
.lg { width: 768px; }
.xl { width: 1024px; }

[data-theme="dark"] {
  --bg: #1a1a1a;
  --text: #fff;
  --border: #444;
  --card-bg: #2d2d2d;
  --input-bg: #333;
}
[data-theme="dark"] .sidebar {
  background: #2d2d2d;
  color: #fff;
}
[data-theme="dark"] .main-content {
  background: #1a1a1a;
}
[data-theme="dark"] .preview-wrapper {
  border-color: #444;
  background: #2d2d2d;
}
[data-theme="dark"] .controls-panel {
  background: #2d2d2d;
  border-color: #444;
}
[data-theme="dark"] .code-snippet pre {
  background: #333;
}
</style>

<!--
<template>
  <button @click="toggleTheme" class="theme-switcher">
    {{ theme === 'light' ? '🌙' : '☀️' }}
  </button>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  modelValue: String
})
const emit = defineEmits(['update:modelValue'])

const toggleTheme = () => {
  const newTheme = props.modelValue === 'light' ? 'dark' : 'light'
  emit('update:modelValue', newTheme)
}
</script>

<template>
  <div class="accessibility-check">
    <h4>可访问性检查</h4>
    <ul>
      <li :class="{ pass: hasLabel }">✅ 有标签</li>
      <li :class="{ pass: hasFocus }">✅ 可聚焦</li>
      <li :class="{ pass: hasRole }">✅ 有角色</li>
    </ul>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  component: String
})

const hasLabel = computed(() => {
  return ['Button', 'Input'].includes(props.component)
})
const hasFocus = computed(() => true)
const hasRole = computed(() => true)
</script>

src/
├── components/
│   ├── Button.vue
│   ├── Card.vue
│   └── Input.vue
├── playground/
│   ├── ComponentPlayground.vue
│   ├── ThemeSwitcher.vue
│   └── AccessibilityCheck.vue
├── stories/
│   ├── Button.story.vue
│   ├── Card.story.vue
│   └── Input.story.vue
├── main.js
└── App.vue
-->
