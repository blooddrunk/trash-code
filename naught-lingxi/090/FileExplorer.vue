<!-- FileExplorer.vue -->
<template>
  <div class="file-explorer">
    <!-- 侧边栏：目录树 -->
    <div class="sidebar">
      <div class="breadcrumb">
        <span v-for="(crumb, i) in breadcrumbs" :key="i" class="crumb">
          <span @click="navigateTo(crumb.path)" class="link">{{ crumb.name }}</span>
          <span v-if="i < breadcrumbs.length - 1" class="separator">/</span>
        </span>
      </div>
      <div class="tree">
        <TreeNode
          v-for="node in root"
          :key="node.id"
          :node="node"
          :current-path="currentPath"
          @select="handleSelect"
          @rename="handleRename"
          @delete="handleDelete"
          @create="handleCreate"
        />
      </div>
    </div>

    <!-- 主区域：文件列表 -->
    <div class="main">
      <div class="toolbar">
        <div class="actions">
          <button @click="createFile">新建文件</button>
          <button @click="createFolder">新建文件夹</button>
          <button @click="deleteSelected" :disabled="!selectedItems.length">删除</button>
          <button @click="renameSelected" :disabled="selectedItems.length !== 1">重命名</button>
        </div>
        <div class="search">
          <input
            v-model="searchQuery"
            placeholder="搜索文件名..."
            @input="debounceSearch"
          />
        </div>
      </div>

      <!-- 文件列表 -->
      <div class="file-list">
        <div
          v-for="item in filteredItems"
          :key="item.id"
          class="file-item"
          :class="{ selected: isSelected(item), dragging: isDragging(item) }"
          @click="handleClick(item, $event)"
          @dblclick="previewFile(item)"
          @dragstart="handleDragStart(item)"
          @dragover.prevent
          @drop="handleDrop(item)"
          draggable="true"
        >
          <div class="icon">
            <template v-if="item.type === 'folder'">
              <svg width="20" height="20" viewBox="0 0 24 24">
                <path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-2v2h4v12H4V6h6V4z" fill="#2196F3"/>
              </svg>
            </template>
            <template v-else-if="isImage(item)">
              <img :src="previewUrl(item)" alt="preview" class="thumbnail" />
            </template>
            <template v-else>
              <svg width="20" height="20" viewBox="0 0 24 24">
                <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z" fill="#9E9E9E"/>
              </svg>
            </template>
          </div>
          <div class="info">
            <div class="name">{{ item.name }}</div>
            <div class="meta">
              <span>{{ item.type }}</span>
              <span>{{ formatTime(item.mtime) }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 预览模态框 -->
    <div v-if="previewItem" class="modal">
      <div class="modal-content">
        <div class="modal-header">
          <h3>{{ previewItem.name }}</h3>
          <button @click="closePreview">×</button>
        </div>
        <div class="modal-body">
          <template v-if="isImage(previewItem)">
            <img :src="previewUrl(previewItem)" alt="preview" class="preview-img" />
          </template>
          <template v-else-if="isText(previewItem)">
            <pre class="preview-text">{{ previewContent }}</pre>
          </template>
          <template v-else>
            <p>不支持预览此类型文件。</p>
          </template>
        </div>
      </div>
    </div>

    <!-- 重命名输入框 -->
    <div v-if="editingItem" class="rename-input">
      <input
        ref="renameInput"
        v-model="renameValue"
        @blur="saveRename"
        @keydown.enter="saveRename"
        @keydown.esc="cancelRename"
        autofocus
      />
    </div>
  </div>
</template>

<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import TreeNode from './TreeNode.vue'

// 本地存储 key
const STORAGE_KEY = 'file-explorer-state'

// 文件系统结构
const root = ref([
  {
    id: '1',
    name: 'Documents',
    type: 'folder',
    path: '/Documents',
    mtime: new Date().toISOString(),
    children: [
      {
        id: '1-1',
        name: 'README.md',
        type: 'file',
        path: '/Documents/README.md',
        mtime: new Date(Date.now() - 86400000).toISOString(),
        content: '# Hello World\nThis is a sample file.',
      },
      {
        id: '1-2',
        name: 'photo.jpg',
        type: 'file',
        path: '/Documents/photo.jpg',
        mtime: new Date(Date.now() - 172800000).toISOString(),
      },
    ],
  },
  {
    id: '2',
    name: 'Projects',
    type: 'folder',
    path: '/Projects',
    mtime: new Date().toISOString(),
    children: [
      {
        id: '2-1',
        name: 'app.js',
        type: 'file',
        path: '/Projects/app.js',
        mtime: new Date(Date.now() - 3600000).toISOString(),
        content: 'console.log("Hello Vue!");',
      },
    ],
  },
])

// 当前路径与面包屑
const currentPath = ref('/')
const breadcrumbs = computed(() => {
  const parts = currentPath.value.split('/').filter(Boolean)
  const path = []
  let current = ''
  return parts.map(part => {
    current += '/' + part
    path.push({ name: part, path: current })
    return { name: part, path: current }
  })
})

// 选中项
const selectedItems = ref([])
const editingItem = ref(null)
const renameValue = ref('')

// 搜索
const searchQuery = ref('')
const filteredItems = computed(() => {
  const query = searchQuery.value.toLowerCase()
  const items = []
  const traverse = (nodes) => {
    nodes.forEach(node => {
      if (query === '' || node.name.toLowerCase().includes(query)) {
        items.push(node)
      }
      if (node.children) traverse(node.children)
    })
  }
  traverse(root.value)
  return items
})

// 预览
const previewItem = ref(null)
const previewContent = ref('')
const previewUrl = (item) => {
  if (item.type === 'file' && item.path.endsWith('.jpg')) {
    return `/assets/images/${item.name}` // 模拟图片路径
  }
  return ''
}

// 拖拽状态
const dragItem = ref(null)
const isDragging = (item) => dragItem.value?.id === item.id

// 工具函数
const formatTime = (timeStr) => {
  return new Date(timeStr).toLocaleString()
}

const isImage = (item) => ['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(item.name.split('.').pop().toLowerCase())
const isText = (item) => ['txt', 'md', 'js', 'html', 'css', 'json'].includes(item.name.split('.').pop().toLowerCase())

// 事件处理
const navigateTo = (path) => {
  currentPath.value = path
}

const handleClick = (item, e) => {
  if (e.ctrlKey || e.metaKey) {
    if (isSelected(item)) {
      selectedItems.value = selectedItems.value.filter(i => i.id !== item.id)
    } else {
      selectedItems.value.push(item)
    }
  } else if (e.shiftKey) {
    // TODO: 实现范围选择
  } else {
    selectedItems.value = [item]
  }
}

const handleSelect = (item) => {
  currentPath.value = item.path
}

const handleRename = (item) => {
  editingItem.value = item
  renameValue.value = item.name
}

const saveRename = () => {
  if (!renameValue.value.trim()) return
  const item = editingItem.value
  const oldName = item.name
  const newName = renameValue.value.trim()
  if (oldName === newName) {
    editingItem.value = null
    return
  }

  // 重命名文件/文件夹
  const path = item.path
  const parentPath = path.substring(0, path.lastIndexOf('/'))
  const newPath = parentPath + '/' + newName

  // 更新结构
  const updateNode = (nodes) => {
    return nodes.map(node => {
      if (node.id === item.id) {
        return { ...node, name: newName, path: newPath }
      }
      if (node.children) {
        return { ...node, children: updateNode(node.children) }
      }
      return node
    })
  }

  root.value = updateNode(root.value)
  editingItem.value = null
  saveState()
}

const cancelRename = () => {
  editingItem.value = null
}

const handleDelete = (item) => {
  if (confirm(`确定删除 ${item.name}？`)) {
    const deleteNode = (nodes) => {
      return nodes.filter(node => {
        if (node.id === item.id) return false
        if (node.children) node.children = deleteNode(node.children)
        return true
      })
    }
    root.value = deleteNode(root.value)
    selectedItems.value = selectedItems.value.filter(i => i.id !== item.id)
    saveState()
  }
}

const handleCreate = (parent, type) => {
  const name = type === 'folder' ? '新文件夹' : '新文件.txt'
  const id = Date.now().toString(36) + Math.random().toString(36).substr(2, 5)
  const path = parent.path + '/' + name
  const newItem = {
    id,
    name,
    type,
    path,
    mtime: new Date().toISOString(),
    content: type === 'file' ? '' : null,
    children: type === 'folder' ? [] : null
  }
  parent.children = parent.children || []
  parent.children.push(newItem)
  saveState()
}

const createFile = () => {
  handleCreate({ path: currentPath.value }, 'file')
}

const createFolder = () => {
  handleCreate({ path: currentPath.value }, 'folder')
}

const deleteSelected = () => {
  selectedItems.value.forEach(item => handleDelete(item))
  selectedItems.value = []
}

const renameSelected = () => {
  if (selectedItems.value.length === 1) {
    handleRename(selectedItems.value[0])
  }
}

const handleDragStart = (item) => {
  dragItem.value = item
}

const handleDrop = (target) => {
  if (!dragItem.value || dragItem.value.id === target.id) return

  const fromPath = dragItem.value.path
  const toPath = target.path
  const fromParent = findParent(root.value, fromPath)
  const toParent = findParent(root.value, toPath)

  if (!fromParent || !toParent) return

  // 移动节点
  const moveNode = (nodes, id) => {
    return nodes.filter(node => {
      if (node.id === id) {
        const nodeCopy = { ...node }
        nodeCopy.path = toPath + '/' + node.name
        toParent.children = toParent.children || []
        toParent.children.push(nodeCopy)
        return false
      }
      if (node.children) {
        node.children = moveNode(node.children, id)
      }
      return true
    })
  }

  root.value = moveNode(root.value, dragItem.value.id)
  dragItem.value = null
  saveState()
}

const findParent = (nodes, path) => {
  const parts = path.split('/').filter(Boolean)
  const name = parts.pop()
  let current = nodes
  for (const part of parts) {
    const node = current.find(n => n.name === part)
    if (!node) return null
    current = node.children || []
  }
  return current
}

const isSelected = (item) => selectedItems.value.some(i => i.id === item.id)

const previewFile = (item) => {
  if (isImage(item) || isText(item)) {
    previewItem.value = item
    if (isText(item)) {
      previewContent.value = item.content || ''
    }
  }
}

const closePreview = () => {
  previewItem.value = null
}

// 本地持久化
const saveState = () => {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(root.value))
}

const loadState = () => {
  const saved = localStorage.getItem(STORAGE_KEY)
  if (saved) {
    try {
      root.value = JSON.parse(saved)
    } catch (e) {
      console.error('Failed to load state', e)
    }
  }
}

// 搜索防抖
const debounceSearch = () => {
  setTimeout(() => {}, 300)
}

// 初始化
onMounted(() => {
  loadState()
  window.addEventListener('beforeunload', saveState)
})
</script>

<style scoped>
.file-explorer {
  display: flex;
  height: 100vh;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  background: #f5f5f5;
  overflow: hidden;
}

.sidebar {
  width: 240px;
  background: #fff;
  border-right: 1px solid #ddd;
  display: flex;
  flex-direction: column;
  padding: 12px;
}

.breadcrumb {
  margin-bottom: 12px;
  font-size: 12px;
  color: #666;
}

.crumb {
  display: inline-flex;
  align-items: center;
}

.crumb .link {
  color: #1976d2;
  text-decoration: underline;
  cursor: pointer;
}

.crumb .separator {
  margin: 0 4px;
}

.tree {
  flex: 1;
  overflow-y: auto;
}

.main {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 16px;
}

.toolbar {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
  background: #fff;
  padding: 8px 12px;
  border-radius: 6px;
  box-shadow: 0 1px 3px rgba(0,0,0,0.1);
}

.toolbar button {
  padding: 6px 12px;
  font-size: 12px;
  border: none;
  background: #1976d2;
  color: white;
  border-radius: 4px;
  cursor: pointer;
}

.toolbar button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.search input {
  padding: 6px 10px;
  border: 1px solid #ccc;
  border-radius: 4px;
  font-size: 12px;
  width: 200px;
}

.file-list {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.file-item {
  display: flex;
  align-items: center;
  padding: 8px 12px;
  border-radius: 4px;
  cursor: pointer;
  transition: background 0.2s;
  border: 1px solid transparent;
}

.file-item:hover {
  background: #f0f0f0;
}

.file-item.selected {
  background: #e3f2fd;
  border-color: #1976d2;
}

.file-item.dragging {
  opacity: 0.5;
}

.icon {
  margin-right: 10px;
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.thumbnail {
  width: 20px;
  height: 20px;
  object-fit: cover;
  border-radius: 2px;
}

.info {
  flex: 1;
  min-width: 0;
}

.name {
  font-size: 13px;
  font-weight: 500;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.meta {
  font-size: 11px;
  color: #888;
  display: flex;
  gap: 8px;
}

.modal {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0,0,0,0.5);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
}

.modal-content {
  background: #fff;
  width: 80%;
  max-width: 800px;
  max-height: 80vh;
  border-radius: 8px;
  overflow: hidden;
  box-shadow: 0 4px 20px rgba(0,0,0,0.3);
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 16px;
  background: #f5f5f5;
  border-bottom: 1px solid #ddd;
}

.modal-header h3 {
  margin: 0;
  font-size: 16px;
}

.modal-body {
  padding: 16px;
  text-align: center;
}

.preview-img {
  max-width: 100%;
  max-height: 60vh;
  border-radius: 4px;
}

.preview-text {
  white-space: pre-wrap;
  font-family: 'Courier New', monospace;
  font-size: 12px;
  background: #f8f8f8;
  padding: 12px;
  border-radius: 4px;
  overflow-y: auto;
  max-height: 500px;
}

.rename-input {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  background: #fff;
  border: 1px solid #ccc;
  border-radius: 4px;
  padding: 6px 10px;
  z-index: 1001;
}

.rename-input input {
  border: none;
  outline: none;
  font-size: 12px;
  width: 150px;
}
</style>
