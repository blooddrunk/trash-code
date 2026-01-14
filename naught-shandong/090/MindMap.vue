<template>
  <div class="mind-map-container" @wheel="handleZoom" @mousewheel="handleZoom">
    <div class="toolbar">
      <button @click="addNode" class="btn">添加节点</button>
      <button @click="centerOnRoot" class="btn">居中根节点</button>
      <button @click="fitToScreen" class="btn">适应屏幕</button>
      <button @click="exportMap" class="btn">导出</button>
      <button @click="importMap" class="btn">导入</button>
      <input type="file" ref="fileInput" accept=".json" @change="handleImport" style="display: none;">
    </div>

    <div 
      class="canvas-container" 
      ref="canvasContainer"
      @mousedown="handleCanvasMouseDown"
      @mousemove="handleCanvasMouseMove"
      @mouseup="handleCanvasMouseUp"
    >
      <svg 
        ref="svg" 
        class="mind-map-svg"
        :width="svgWidth"
        :height="svgHeight"
        @mousedown="handleSvgMouseDown"
      >
        <!-- 连接线 -->
        <g v-for="edge in edges" :key="edge.id">
          <line 
            :x1="edge.from.x" 
            :y1="edge.from.y" 
            :x2="edge.to.x" 
            :y2="edge.to.y" 
            stroke="#666" 
            stroke-width="2"
            marker-end="url(#arrowhead)"
          />
        </g>

        <!-- 节点 -->
        <g v-for="node in nodes" :key="node.id">
          <rect 
            :x="node.x - node.width/2" 
            :y="node.y - node.height/2" 
            :width="node.width" 
            :height="node.height"
            :fill="node.color"
            :stroke="node.selected ? '#409eff' : '#ccc'"
            stroke-width="2"
            rx="8"
            class="node-rect"
            @mousedown="handleNodeMouseDown(node, $event)"
            @click="selectNode(node)"
          />
          
          <foreignObject 
            :x="node.x - node.width/2 + 5" 
            :y="node.y - node.height/2 + 5" 
            :width="node.width - 10" 
            :height="node.height - 10"
            class="node-text"
          >
            <div 
              class="node-text-content"
              @click.stop
              @dblclick="editNode(node)"
            >
              {{ node.text }}
            </div>
          </foreignObject>
        </g>

        <!-- 箭头标记 -->
        <defs>
          <marker 
            id="arrowhead" 
            markerWidth="10" 
            markerHeight="7" 
            refX="0" 
            refY="3.5" 
            orient="auto"
          >
            <polygon points="0 0, 10 3.5, 0 7" fill="#666" />
          </marker>
        </defs>
      </svg>
    </div>

    <!-- 编辑面板 -->
    <div v-if="editingNode" class="node-edit-panel">
      <input 
        v-model="editingNode.text" 
        @blur="saveEdit"
        @keyup.enter="saveEdit"
        @keyup.esc="cancelEdit"
        ref="editInput"
      />
      <input 
        type="color" 
        v-model="editingNode.color" 
        @change="saveEdit"
      />
      <button @click="saveEdit">保存</button>
      <button @click="cancelEdit">取消</button>
    </div>

    <!-- 主题切换 -->
    <div class="theme-toggle">
      <button @click="toggleTheme">
        {{ isDarkTheme ? '切换到浅色主题' : '切换到深色主题' }}
      </button>
    </div>
  </div>
</template>

<script>
  // CSWID-2025-00SL81
export default {
  name: 'MindMapCreator',
  data() {
    return {
      nodes: [
        { id: 'root', text: '根节点', x: 400, y: 300, width: 120, height: 60, color: '#409eff', selected: true, expanded: true }
      ],
      edges: [],
      selectedNode: null,
      editingNode: null,
      isDragging: false,
      isPanning: false,
      dragOffset: { x: 0, y: 0 },
      panStart: { x: 0, y: 0 },
      zoomLevel: 1,
      panOffset: { x: 0, y: 0 },
      isDarkTheme: false,
      canvasContainer: null,
      svg: null
    }
  },
  computed: {
    svgWidth() {
      return 800 * this.zoomLevel
    },
    svgHeight() {
      return 600 * this.zoomLevel
    }
  },
  mounted() {
    this.canvasContainer = this.$refs.canvasContainer
    this.svg = this.$refs.svg
    this.loadFromIndexedDB()
  },
  methods: {
    addNode() {
      const parentNode = this.selectedNode || this.nodes[0]
      const newNode = {
        id: `node_${Date.now()}`,
        text: '新节点',
        x: parentNode.x + 150,
        y: parentNode.y + 100,
        width: 120,
        height: 60,
        color: this.getRandomColor(),
        selected: false,
        expanded: true
      }
      
      this.nodes.push(newNode)
      this.addEdge(parentNode, newNode)
      
      // 动画效果
      this.animateNodeCreation(newNode)
      
      this.saveToIndexedDB()
    },
    
    addEdge(fromNode, toNode) {
      const edge = {
        id: `edge_${fromNode.id}_${toNode.id}`,
        from: { x: fromNode.x, y: fromNode.y },
        to: { x: toNode.x, y: toNode.y }
      }
      this.edges.push(edge)
    },
    
    handleNodeMouseDown(node, event) {
      event.stopPropagation()
      this.isDragging = true
      this.selectedNode = node
      this.dragOffset.x = event.clientX - node.x
      this.dragOffset.y = event.clientY - node.y
    },
    
    handleCanvasMouseDown(event) {
      if (event.target === this.canvasContainer) {
        this.isPanning = true
        this.panStart = { x: event.clientX, y: event.clientY }
        this.canvasContainer.style.cursor = 'grabbing'
      }
    },
    
    handleCanvasMouseMove(event) {
      if (this.isDragging && this.selectedNode) {
        this.selectedNode.x = event.clientX - this.dragOffset.x
        this.selectedNode.y = event.clientY - this.dragOffset.y
        this.updateEdges()
      } else if (this.isPanning) {
        const dx = event.clientX - this.panStart.x
        const dy = event.clientY - this.panStart.y
        this.panOffset.x += dx
        this.panOffset.y += dy
        this.panStart = { x: event.clientX, y: event.clientY }
        this.applyTransform()
      }
    },
    
    handleCanvasMouseUp() {
      this.isDragging = false
      this.isPanning = false
      this.canvasContainer.style.cursor = 'default'
    },
    
    handleSvgMouseDown(event) {
      // 如果点击的是空白区域，取消选择
      if (event.target === this.svg) {
        this.selectedNode = null
        this.editingNode = null
      }
    },
    
    selectNode(node) {
      this.selectedNode = node
      this.editingNode = null
    },
    
    editNode(node) {
      this.editingNode = node
      this.$nextTick(() => {
        this.$refs.editInput.focus()
      })
    },
    
    saveEdit() {
      this.editingNode = null
      this.saveToIndexedDB()
    },
    
    cancelEdit() {
      this.editingNode = null
    },
    
    getRandomColor() {
      const colors = ['#409eff', '#67c23a', '#e6a23c', '#f56c6c', '#909399', '#723ed1']
      return colors[Math.floor(Math.random() * colors.length)]
    },
    
    updateEdges() {
      this.edges = []
      for (let i = 0; i < this.nodes.length; i++) {
        if (this.nodes[i].parent && i > 0) {
          const parent = this.nodes.find(n => n.id === this.nodes[i].parent)
          if (parent) {
            this.addEdge(parent, this.nodes[i])
          }
        }
      }
    },
    
    centerOnRoot() {
      const rootNode = this.nodes[0]
      if (rootNode) {
        this.panOffset.x = this.$refs.canvasContainer.clientWidth / 2 - rootNode.x
        this.panOffset.y = this.$refs.canvasContainer.clientHeight / 2 - rootNode.y
        this.applyTransform()
      }
    },
    
    fitToScreen() {
      if (this.nodes.length === 0) return
      
      let minX = Infinity, minY = Infinity
      let maxX = -Infinity, maxY = -Infinity
      
      this.nodes.forEach(node => {
        minX = Math.min(minX, node.x)
        minY = Math.min(minY, node.y)
        maxX = Math.max(maxX, node.x)
        maxY = Math.max(maxY, node.y)
      })
      
      const centerX = (minX + maxX) / 2
      const centerY = (minY + maxY) / 2
      const containerWidth = this.$refs.canvasContainer.clientWidth
      const containerHeight = this.$refs.canvasContainer.clientHeight
      
      const scale = Math.min(
        containerWidth / (maxX - minX || 1),
        containerHeight / (maxY - minY || 1)
      ) * 0.8
      
      this.zoomLevel = scale
      this.panOffset.x = containerWidth / 2 - centerX * scale
      this.panOffset.y = containerHeight / 2 - centerY * scale
      this.applyTransform()
    },
    
    handleZoom(event) {
      event.preventDefault()
      const delta = event.deltaY > 0 ? 0.9 : 1.1
      this.zoomLevel *= delta
      this.zoomLevel = Math.max(0.1, Math.min(3, this.zoomLevel))
      this.applyTransform()
    },
    
    applyTransform() {
      const transform = `translate(${this.panOffset.x}, ${this.panOffset.y}) scale(${this.zoomLevel})`
      this.svg.style.transform = transform
    },
    
    animateNodeCreation(node) {
      // 简化的节点创建动画
      const originalWidth = node.width
      node.width = 0
      node.height = 0
      this.$nextTick(() => {
        node.width = originalWidth
        node.height = 60
      })
    },
    
    toggleTheme() {
      this.isDarkTheme = !this.isDarkTheme
      document.body.classList.toggle('dark-theme', this.isDarkTheme)
    },
    
    exportMap() {
      const data = {
        nodes: this.nodes,
        edges: this.edges,
        theme: this.isDarkTheme
      }
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'mindmap.json'
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    },
    
    importMap() {
      this.$refs.fileInput.click()
    },
    
    handleImport(event) {
      const file = event.target.files[0]
      if (!file) return
      
      const reader = new FileReader()
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target.result)
          this.nodes = data.nodes || []
          this.edges = data.edges || []
          this.isDarkTheme = data.theme || false
          this.saveToIndexedDB()
        } catch (error) {
          console.error('导入失败:', error)
        }
      }
      reader.readAsText(file)
    },
    
    saveToIndexedDB() {
      if (typeof indexedDB === 'undefined') return
      
      const request = indexedDB.open('MindMapDB', 1)
      
      request.onerror = () => {
        console.error('IndexedDB 打开失败')
      }
      
      request.onsuccess = () => {
        const db = request.result
        const transaction = db.transaction(['mindmaps'], 'readwrite')
        const store = transaction.objectStore('mindmaps')
        store.put({
          id: 'current',
          data: {
            nodes: this.nodes,
            edges: this.edges,
            theme: this.isDarkTheme
          }
        })
      }
      
      request.onupgradeneeded = (event) => {
        const db = event.target.result
        if (!db.objectStoreNames.contains('mindmaps')) {
          const store = db.createObjectStore('mindmaps', { keyPath: 'id' })
          store.createIndex('id', 'id', { unique: true })
        }
      }
    },
    
    loadFromIndexedDB() {
      if (typeof indexedDB === 'undefined') return
      
      const request = indexedDB.open('MindMapDB', 1)
      
      request.onerror = () => {
        console.error('IndexedDB 打开失败')
      }
      
      request.onsuccess = () => {
        const db = request.result
        const transaction = db.transaction(['mindmaps'], 'readonly')
        const store = transaction.objectStore('mindmaps')
        const getRequest = store.get('current')
        
        getRequest.onsuccess = () => {
          if (getRequest.result) {
            const data = getRequest.result.data
            this.nodes = data.nodes || []
            this.edges = data.edges || []
            this.isDarkTheme = data.theme || false
          }
        }
      }
    }
  }
}
</script>

<style scoped>
.mind-map-container {
  position: relative;
  width: 100%;
  height: 100vh;
  background: #f5f5f5;
}

.dark-theme .mind-map-container {
  background: #1a1a1a;
}

.toolbar {
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 10;
  display: flex;
  gap: 10px;
  flex-wrap: wrap;
}

.btn {
  padding: 8px 16px;
  background: #fff;
  border: 1px solid #ddd;
  border-radius: 4px;
  cursor: pointer;
  transition: all 0.3s;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.btn:hover {
  background: #f0f0f0;
  transform: translateY(-1px);
}

.dark-theme .btn {
  background: #333;
  border-color: #555;
  color: #fff;
}

.dark-theme .btn:hover {
  background: #444;
}

.canvas-container {
  width: 100%;
  height: 100%;
  overflow: hidden;
  cursor: default;
  position: relative;
}

.mind-map-svg {
  background: #ffffff;
  border-radius: 8px;
  box-shadow: 0 4px 12px rgba(0,0,0,0.1);
}

.dark-theme .mind-map-svg {
  background: #2d2d2d;
}

.node-rect {
  cursor: move;
  transition: all 0.2s;
}

.node-text {
  pointer-events: none;
}

.node-text-content {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 14px;
  color: #333;
  cursor: pointer;
}

.dark-theme .node-text-content {
  color: #fff;
}

.node-edit-panel {
  position: absolute;
  top: 50px;
  right: 10px;
  background: #fff;
  padding: 10px;
  border-radius: 4px;
  box-shadow: 0 2px 10px rgba(0,0,0,0.1);
  z-index: 100;
}

.dark-theme .node-edit-panel {
  background: #333;
  color: #fff;
}

.node-edit-panel input[type="color"] {
  margin: 5px;
  width: 40px;
  height: 30px;
  border: none;
  border-radius: 4px;
}

.theme-toggle {
  position: absolute;
  bottom: 10px;
  right: 10px;
  z-index: 10;
}

.theme-toggle button {
  padding: 8px 16px;
  background: #fff;
  border: 1px solid #ddd;
  border-radius: 4px;
  cursor: pointer;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.dark-theme .theme-toggle button {
  background: #333;
  border-color: #555;
  color: #fff;
}

/* 动画效果 */
@keyframes node-pop {
  0% { transform: scale(0); opacity: 0; }
  100% { transform: scale(1); opacity: 1; }
}

.node-rect {
  animation: node-pop 0.3s ease-out;
}
</style>
