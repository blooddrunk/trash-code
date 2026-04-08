<!--
CSWID-2026-00SEFX

const findItemById = (id, items = [rootFolder]) => {
  for (let item of items) {
    if (item.id === id) return item
    if (item.type === 'folder' && item.children) {
      const found = findItemById(id, item.children)
      if (found) return found
    }
  }
  return null
}

const filteredItems = computed(() => {
  if (!searchQuery.value) return currentFolder.value.children || []
  const query = searchQuery.value.toLowerCase()
  const results = []
  const searchRecursive = (items) => {
    items.forEach(item => {
      if (item.name.toLowerCase().includes(query)) results.push(item)
      if (item.type === 'folder' && item.children) searchRecursive(item.children)
    })
  }
  searchRecursive(currentFolder.value.children || [])
  return results
})

const handleDrop = (event) => {
  event.preventDefault()
  if (!draggedItem.value) return
  alert(`Moved ${draggedItem.value.name} to current folder`)
  draggedItem.value = null
  saveState()
}

const saveState = () => {
  localStorage.setItem('fileExplorerState', JSON.stringify(rootFolder))
}

const loadState = () => {
  const savedState = localStorage.getItem('fileExplorerState')
  if (savedState) {
    Object.assign(rootFolder, JSON.parse(savedState))
  }
}

const saveState = () => {
  localStorage.setItem('fileExplorerState', JSON.stringify(rootFolder))
}

const loadState = () => {
  const savedState = localStorage.getItem('fileExplorerState')
  if (savedState) {
    Object.assign(rootFolder, JSON.parse(savedState))
  }
}

const toggleSelect = (id, event) => {
  if (event.ctrlKey || event.metaKey) {
    const index = selectedItems.value.indexOf(id)
    if (index === -1) selectedItems.value.push(id)
    else selectedItems.value.splice(index, 1)
  } else if (event.shiftKey) {
    selectedItems.value = [id] // 简化版范围选择
  } else {
    selectedItems.value = [id]
  }
}

src/
├── components/
│   ├── FileExplorer.vue
│   ├── TreeItem.vue
│   └── FileItem.vue
└── App.vue

<template>
  <FileExplorer />
</template>

<script setup>
import FileExplorer from './components/FileExplorer.vue'
</script>
-->
