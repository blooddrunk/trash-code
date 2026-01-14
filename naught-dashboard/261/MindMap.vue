<template>
  <div class="mind-map-container">
    <!-- Toolbar -->
    <div class="toolbar">
      <button @click="centerView" title="Center View">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="10"></circle>
          <line x1="12" y1="8" x2="12" y2="12"></line>
          <line x1="12" y1="16" x2="12.01" y2="16"></line>
        </svg>
      </button>
      <button @click="fitToScreen" title="Fit to Screen">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
          <line x1="9" y1="9" x2="15" y2="15"></line>
          <polyline points="15,9 15,15 9,15"></polyline>
        </svg>
      </button>
      <button @click="exportMap" title="Export Map">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
          <polyline points="7 10 12 15 17 10"></polyline>
          <line x1="12" y1="15" x2="12" y2="3"></line>
        </svg>
      </button>
      <button @click="importMap" title="Import Map">
        <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
          <polyline points="17 8 12 3 7 8"></polyline>
          <line x1="12" y1="3" x2="12" y2="15"></line>
        </svg>
      </button>
      <button @click="toggleTheme" title="Toggle Theme">
        <svg v-if="isDark" xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="12" cy="12" r="5"></circle>
          <line x1="12" y1="1" x2="12" y2="3"></line>
          <line x1="12" y1="21" x2="12" y2="23"></line>
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
          <line x1="1" y1="12" x2="3" y2="12"></line>
          <line x1="21" y1="12" x2="23" y2="12"></line>
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
        </svg>
        <svg v-else xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
        </svg>
      </button>
    </div>

    <!-- Main canvas area -->
    <div 
      ref="canvasContainer"
      class="canvas-container"
      @wheel="handleZoom"
      @mousedown="startPan"
      @mousemove="doPan"
      @mouseup="endPan"
      @mouseleave="endPan"
    >
      <svg 
        ref="svgCanvas" 
        class="svg-canvas"
        :style="{ transform: `scale(${zoom}) translate(${offset.x}px, ${offset.y}px)` }"
      >
        <!-- Connection lines will be drawn here -->
        <g v-for="line in connectionLines" :key="`${line.from}-${line.to}`">
          <line 
            :x1="line.x1" 
            :y1="line.y1" 
            :x2="line.x2" 
            :y2="line.y2" 
            stroke="var(--connection-color)" 
            stroke-width="2"
            marker-end="url(#arrowhead)"
          />
        </g>
        
        <!-- Arrowhead marker definition -->
        <defs>
          <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
            <polygon points="0 0, 10 3.5, 0 7" fill="var(--connection-color)" />
          </marker>
        </defs>
      </svg>

      <!-- Node elements -->
      <div 
        v-for="node in allNodes" 
        :key="node.id"
        class="node"
        :class="{ 'collapsed': node.collapsed, 'root': node.isRoot }"
        :style="{
          left: `${node.x}px`,
          top: `${node.y}px`,
          backgroundColor: node.color,
          transform: `scale(${zoom})`,
          opacity: node.collapsed && !node.isRoot ? 0.5 : 1
        }"
        @mousedown="startDrag($event, node)"
        @dblclick="editNode(node)"
      >
        <div class="node-content">
          <span v-if="!node.editing">{{ node.text }}</span>
          <input 
            v-else 
            v-model="node.text" 
            @blur="finishEditing(node)"
            @keyup.enter="finishEditing(node)"
            ref="nodeInputs"
            class="node-input"
            autofocus
          />
        </div>
        
        <div class="node-actions">
          <button @click.stop="addChild(node)" class="add-btn" title="Add Child">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="12" y1="5" x2="12" y2="19"></line>
              <line x1="5" y1="12" x2="19" y2="12"></line>
            </svg>
          </button>
          <button @click.stop="removeNode(node)" class="remove-btn" title="Remove Node">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
          <button 
            v-if="node.children && node.children.length > 0" 
            @click.stop="toggleCollapse(node)" 
            class="collapse-btn" 
            title="Collapse/Expand"
          >
            <svg v-if="!node.collapsed" xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="6 9 12 15 18 9"></polyline>
            </svg>
            <svg v-else xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="9 18 15 12 9 6"></polyline>
            </svg>
          </button>
          <input 
            type="color" 
            v-model="node.color" 
            @change="updateNodeColor(node)"
            class="color-picker"
            title="Change Color"
          />
        </div>
      </div>
    </div>

    <!-- Hidden input for file import -->
    <input 
      type="file" 
      ref="fileInput" 
      @change="handleFileImport" 
      accept=".json" 
      style="display: none;"
    />
  </div>
</template>

<script>
import { nextTick } from 'vue';

// IDB helper functions
const DB_NAME = 'MindMapDB';
const STORE_NAME = 'maps';

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
  });
}

function saveMap(mapData) {
  return openDB().then(db => {
    const transaction = db.transaction([STORE_NAME], 'readwrite');
    const store = transaction.objectStore(STORE_NAME);
    return store.put(mapData);
  });
}

function loadMap(id) {
  return openDB().then(db => {
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    return store.get(id);
  });
}

function getAllMaps() {
  return openDB().then(db => {
    const transaction = db.transaction([STORE_NAME], 'readonly');
    const store = transaction.objectStore(STORE_NAME);
    return store.getAll();
  });
}

export default {
  name: 'MindMapCreator',
  data() {
    return {
      nodes: [],
      connections: [],
      draggedNode: null,
      dragOffset: { x: 0, y: 0 },
      isPanning: false,
      panStart: { x: 0, y: 0 },
      offset: { x: 0, y: 0 },
      zoom: 1,
      isDark: false,
      newNodeId: 1,
      activeMapId: 'default'
    };
  },
  computed: {
    allNodes() {
      const result = [];
      const traverse = (nodes) => {
        nodes.forEach(node => {
          result.push(node);
          if (node.children && !node.collapsed) {
            traverse(node.children);
          }
        });
      };
      traverse(this.nodes);
      return result;
    },
    connectionLines() {
      const lines = [];
      const traverse = (nodes, parentId = null) => {
        nodes.forEach(node => {
          if (parentId !== null) {
            const parent = this.findNode(parentId);
            if (parent && node) {
              lines.push({
                from: parentId,
                to: node.id,
                x1: parent.x + 100,
                y1: parent.y + 25,
                x2: node.x,
                y2: node.y + 25
              });
            }
          }
          if (node.children && !node.collapsed) {
            traverse(node.children, node.id);
          }
        });
      };
      traverse(this.nodes);
      return lines;
    }
  },
  mounted() {
    this.initializeMap();
    this.loadFromIndexedDB();
    window.addEventListener('mouseup', this.endDrag);
  },
  beforeUnmount() {
    window.removeEventListener('mouseup', this.endDrag);
  },
  methods: {
    initializeMap() {
      // Create root node if no nodes exist
      if (this.nodes.length === 0) {
        this.nodes = [{
          id: 'root',
          text: 'Main Idea',
          x: window.innerWidth / 2 - 100,
          y: window.innerHeight / 2 - 25,
          color: '#4F46E5',
          children: [],
          isRoot: true,
          collapsed: false,
          editing: false
        }];
      }
    },
    
    findNode(id, nodes = this.nodes) {
      for (const node of nodes) {
        if (node.id === id) return node;
        if (node.children) {
          const found = this.findNode(id, node.children);
          if (found) return found;
        }
      }
      return null;
    },
    
    startDrag(event, node) {
      this.draggedNode = node;
      this.dragOffset.x = event.clientX - node.x;
      this.dragOffset.y = event.clientY - node.y;
      
      const moveHandler = (e) => {
        if (this.draggedNode) {
          this.draggedNode.x = e.clientX - this.dragOffset.x - this.offset.x;
          this.draggedNode.y = e.clientY - this.dragOffset.y - this.offset.y;
        }
      };
      
      const upHandler = () => {
        document.removeEventListener('mousemove', moveHandler);
        document.removeEventListener('mouseup', upHandler);
        this.draggedNode = null;
      };
      
      document.addEventListener('mousemove', moveHandler);
      document.addEventListener('mouseup', upHandler);
    },
    
    addChild(parentNode) {
      const newId = `node-${this.newNodeId++}`;
      const newNode = {
        id: newId,
        text: 'New Idea',
        x: parentNode.x + 250,
        y: parentNode.y,
        color: this.getRandomColor(),
        children: [],
        collapsed: false,
        editing: true
      };
      
      if (!parentNode.children) {
        this.$set(parentNode, 'children', []);
      }
      
      parentNode.children.push(newNode);
      this.saveToIndexedDB();
    },
    
    removeNode(nodeToRemove) {
      const remove = (nodes) => {
        const index = nodes.findIndex(n => n.id === nodeToRemove.id);
        if (index !== -1) {
          nodes.splice(index, 1);
          return true;
        }
        
        for (const node of nodes) {
          if (node.children) {
            if (remove(node.children)) return true;
          }
        }
        return false;
      };
      
      remove(this.nodes);
      this.saveToIndexedDB();
    },
    
    editNode(node) {
      node.editing = true;
      this.$nextTick(() => {
        const input = this.$refs.nodeInputs?.[this.allNodes.indexOf(node)];
        if (input) input.focus();
      });
    },
    
    finishEditing(node) {
      node.editing = false;
      this.saveToIndexedDB();
    },
    
    updateNodeColor(node) {
      this.saveToIndexedDB();
    },
    
    toggleCollapse(node) {
      node.collapsed = !node.collapsed;
      this.saveToIndexedDB();
    },
    
    getRandomColor() {
      const colors = [
        '#EF4444', '#F97316', '#EAB308', '#22C55E', 
        '#06B6D4', '#3B82F6', '#8B5CF6', '#EC4899'
      ];
      return colors[Math.floor(Math.random() * colors.length)];
    },
    
    startPan(event) {
      if (event.button !== 1 && !event.ctrlKey) return; // Only middle mouse or Ctrl+left
      this.isPanning = true;
      this.panStart.x = event.clientX - this.offset.x;
      this.panStart.y = event.clientY - this.offset.y;
    },
    
    doPan(event) {
      if (!this.isPanning) return;
      this.offset.x = event.clientX - this.panStart.x;
      this.offset.y = event.clientY - this.panStart.y;
    },
    
    endPan() {
      this.isPanning = false;
    },
    
    handleZoom(event) {
      event.preventDefault();
      const zoomIntensity = 0.1;
      const factor = event.deltaY < 0 ? 1 + zoomIntensity : 1 - zoomIntensity;
      
      // Limit zoom range
      const newZoom = this.zoom * factor;
      if (newZoom > 0.5 && newZoom < 3) {
        this.zoom = newZoom;
      }
    },
    
    centerView() {
      const rootNode = this.findNode('root');
      if (rootNode) {
        this.offset.x = window.innerWidth / 2 - rootNode.x - 100;
        this.offset.y = window.innerHeight / 2 - rootNode.y - 25;
        this.zoom = 1;
      }
    },
    
    fitToScreen() {
      // Simple fit implementation - could be enhanced
      this.centerView();
      this.zoom = Math.min(
        window.innerWidth / 1000,
        window.innerHeight / 800,
        1
      );
    },
    
    exportMap() {
      const dataStr = JSON.stringify({
        nodes: this.nodes,
        id: this.activeMapId,
        createdAt: new Date().toISOString()
      }, null, 2);
      
      const blob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      
      const a = document.createElement('a');
      a.href = url;
      a.download = `mindmap-${this.activeMapId}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    },
    
    importMap() {
      this.$refs.fileInput.click();
    },
    
    handleFileImport(event) {
      const file = event.target.files[0];
      if (!file) return;
      
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const mapData = JSON.parse(e.target.result);
          this.nodes = mapData.nodes;
          this.activeMapId = mapData.id || 'imported-' + Date.now();
          this.saveToIndexedDB();
          this.centerView();
        } catch (err) {
          console.error('Error importing map:', err);
          alert('Invalid file format');
        }
      };
      reader.readAsText(file);
    },
    
    toggleTheme() {
      this.isDark = !this.isDark;
      document.documentElement.setAttribute(
        'data-theme', 
        this.isDark ? 'dark' : 'light'
      );
    },
    
    saveToIndexedDB() {
      const mapData = {
        id: this.activeMapId,
        nodes: this.nodes,
        updatedAt: new Date().toISOString()
      };
      
      saveMap(mapData).catch(err => {
        console.error('Failed to save map:', err);
      });
    },
    
    loadFromIndexedDB() {
      getAllMaps().then(maps => {
        if (maps.length > 0) {
          // Load the most recent map
          const latestMap = maps.reduce((latest, current) => {
            return new Date(current.updatedAt || 0) > new Date(latest.updatedAt || 0) 
              ? current 
              : latest;
          });
          
          this.nodes = latestMap.nodes;
          this.activeMapId = latestMap.id;
        }
        this.initializeMap();
        this.centerView();
      }).catch(err => {
        console.error('Failed to load maps:', err);
        this.initializeMap();
      });
    }
  }
};
</script>

<style scoped>
.mind-map-container {
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  background: var(--bg-color, #f8fafc);
  color: var(--text-color, #1e293b);
  position: relative;
}

.toolbar {
  position: absolute;
  top: 20px;
  left: 20px;
  z-index: 100;
  display: flex;
  gap: 10px;
  padding: 10px;
  background: rgba(255, 255, 255, 0.8);
  border-radius: 12px;
  backdrop-filter: blur(10px);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}

.toolbar button {
  background: white;
  border: none;
  border-radius: 8px;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
  box-shadow: 0 2px 5px rgba(0, 0, 0, 0.05);
}

.toolbar button:hover {
  background: #f1f5f9;
  transform: translateY(-2px);
}

.canvas-container {
  width: 100%;
  height: 100%;
  overflow: hidden;
  position: relative;
  cursor: grab;
}

.canvas-container:active {
  cursor: grabbing;
}

.svg-canvas {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  transform-origin: 0 0;
  transition: transform 0.1s linear;
}

.node {
  position: absolute;
  width: 200px;
  padding: 15px;
  border-radius: 12px;
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.1);
  transition: all 0.3s ease;
  transform-origin: center;
  z-index: 10;
  border: 2px solid transparent;
}

.node.root {
  width: 220px;
  font-weight: bold;
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.15);
}

.node:hover {
  transform: translateY(-3px);
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.15);
}

.node.collapsed {
  opacity: 0.7;
}

.node-content {
  min-height: 20px;
  word-break: break-word;
  font-size: 16px;
  margin-bottom: 10px;
}

.node-input {
  width: 100%;
  border: none;
  background: rgba(255, 255, 255, 0.9);
  border-radius: 6px;
  padding: 5px;
  font-size: 16px;
  outline: none;
}

.node-actions {
  display: flex;
  gap: 5px;
  opacity: 0;
  transition: opacity 0.2s ease;
}

.node:hover .node-actions {
  opacity: 1;
}

.node-actions button {
  background: rgba(255, 255, 255, 0.8);
  border: none;
  border-radius: 6px;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
}

.node-actions button:hover {
  background: white;
  transform: scale(1.1);
}

.color-picker {
  width: 28px;
  height: 28px;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  background: rgba(255, 255, 255, 0.8);
}

/* Dark theme */
[data-theme="dark"] {
  --bg-color: #0f172a;
  --text-color: #f1f5f9;
  --connection-color: #94a3b8;
}

[data-theme="dark"] .toolbar {
  background: rgba(30, 41, 59, 0.8);
}

[data-theme="dark"] .toolbar button {
  background: #1e293b;
  color: #f1f5f9;
}

[data-theme="dark"] .toolbar button:hover {
  background: #334155;
}

[data-theme="dark"] .node {
  box-shadow: 0 4px 15px rgba(0, 0, 0, 0.3),
              0 0 15px rgba(100, 100, 255, 0.1);
}

[data-theme="dark"] .node:hover {
  box-shadow: 0 6px 20px rgba(0, 0, 0, 0.4),
              0 0 20px rgba(100, 100, 255, 0.2);
}

[data-theme="dark"] .node-input {
  background: rgba(30, 41, 59, 0.9);
  color: #f1f5f9;
}

[data-theme="dark"] .node-actions button {
  background: rgba(30, 41, 59, 0.8);
}

[data-theme="dark"] .node-actions button:hover {
  background: #1e293b;
}

/* Responsive design */
@media (max-width: 768px) {
  .toolbar {
    top: 10px;
    left: 10px;
    padding: 8px;
    gap: 8px;
  }
  
  .toolbar button {
    width: 36px;
    height: 36px;
  }
  
  .node {
    width: 160px;
    padding: 12px;
  }
  
  .node-content {
    font-size: 14px;
  }
}
</style>
