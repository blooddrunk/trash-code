<template>
  <div class="dependency-graph">
    <div class="toolbar">
      <button @click="addModule">添加模块</button>
      <button @click="removeSelected">删除选中</button>
      <button @click="detectCycles">检测循环依赖</button>
      <button @click="autoLayout">自动布局</button>
      <button @click="exportGraph">导出</button>
      <button @click="importGraph">导入</button>
      <input type="text" v-model="filterText" placeholder="过滤模块..." />
    </div>
    
    <div class="graph-container">
      <svg :width="svgWidth" :height="svgHeight" ref="svg">
        <!-- 边缘连接线 -->
        <g v-for="edge in edges" :key="edge.id">
          <line 
            :x1="edge.from.x" 
            :y1="edge.from.y" 
            :x2="edge.to.x" 
            :y2="edge.to.y" 
            :class="{ 'cycle': edge.isCycle }"
            stroke-width="2"
          />
        </g>
        
        <!-- 节点 -->
        <g v-for="node in nodes" :key="node.id">
          <rect 
            :x="node.x - node.width/2" 
            :y="node.y - node.height/2" 
            :width="node.width" 
            :height="node.height"
            :class="{ 
              'selected': selectedNode === node.id,
              'cycle': node.isCycle
            }"
            @click="selectNode(node.id)"
          />
          <text 
            :x="node.x" 
            :y="node.y" 
            text-anchor="middle" 
            dominant-baseline="middle"
            font-size="12"
            fill="white"
          >
            {{ node.label }}
          </text>
        </g>
      </svg>
      
      <!-- 小地图 -->
      <div class="minimap" v-if="showMinimap">
        <svg :width="minimapWidth" :height="minimapHeight">
          <rect 
            x="0" 
            y="0" 
            :width="minimapWidth" 
            :height="minimapHeight" 
            fill="#333" 
            opacity="0.7"
          />
          <g v-for="node in nodes" :key="node.id">
            <rect 
              :x="node.x * minimapScale" 
              :y="node.y * minimapScale" 
              :width="node.width * minimapScale" 
              :height="node.height * minimapScale"
              fill="lightblue"
              opacity="0.8"
            />
          </g>
        </svg>
      </div>
    </div>
    
    <!-- 详细信息面板 -->
    <div class="details-panel" v-if="selectedNode">
      <h3>模块详情</h3>
      <div v-if="selectedNodeData">
        <p><strong>ID:</strong> {{ selectedNodeData.id }}</p>
        <p><strong>标签:</strong> {{ selectedNodeData.label }}</p>
        <p><strong>依赖:</strong> {{ selectedNodeData.dependencies.join(', ') }}</p>
        <p><strong>被依赖:</strong> {{ selectedNodeData.dependents.join(', ') }}</p>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'DependencyGraphVisualizer',
  data() {
    return {
      nodes: [],
      edges: [],
      selectedNode: null,
      filterText: '',
      showMinimap: true,
      svgWidth: 800,
      svgHeight: 600,
      minimapWidth: 200,
      minimapHeight: 150,
      minimapScale: 0.25
    }
  },
  computed: {
    selectedNodeData() {
      return this.nodes.find(node => node.id === this.selectedNode)
    },
    filteredNodes() {
      if (!this.filterText) return this.nodes
      return this.nodes.filter(node => 
        node.label.toLowerCase().includes(this.filterText.toLowerCase())
      )
    }
  },
  mounted() {
    this.initializeGraph()
  },
  methods: {
    initializeGraph() {
      // 初始化一些默认节点
      this.addModule('Module A', '模块A')
      this.addModule('Module B', '模块B')
      this.addModule('Module C', '模块C')
      this.addModule('Module D', '模块D')
      
      // 添加依赖关系
      this.addDependency('Module A', 'Module B')
      this.addDependency('Module B', 'Module C')
      this.addDependency('Module C', 'Module D')
      this.addDependency('Module D', 'Module A') // 产生循环依赖
    },
    
    addModule(moduleId = null, label = '新模块') {
      const id = moduleId || `module_${Date.now()}`
      const newNode = {
        id,
        label,
        x: Math.random() * 600 + 100,
        y: Math.random() * 400 + 100,
        width: 100,
        height: 40,
        dependencies: [],
        dependents: [],
        isCycle: false
      }
      
      this.nodes.push(newNode)
      this.updateEdges()
    },
    
    removeSelected() {
      if (this.selectedNode) {
        const index = this.nodes.findIndex(node => node.id === this.selectedNode)
        if (index !== -1) {
          this.nodes.splice(index, 1)
          this.selectedNode = null
          this.updateEdges()
        }
      }
    },
    
    addDependency(fromId, toId) {
      const fromNode = this.nodes.find(n => n.id === fromId)
      const toNode = this.nodes.find(n => n.id === toId)
      
      if (fromNode && toNode) {
        if (!fromNode.dependencies.includes(toId)) {
          fromNode.dependencies.push(toId)
          toNode.dependents.push(fromId)
        }
        this.updateEdges()
      }
    },
    
    updateEdges() {
      // 清除所有边缘
      this.edges = []
      
      // 为每个依赖关系创建边缘
      this.nodes.forEach(node => {
        node.dependencies.forEach(depId => {
          const destNode = this.nodes.find(n => n.id === depId)
          if (destNode) {
            this.edges.push({
              id: `${node.id}-${depId}`,
              from: { x: node.x, y: node.y },
              to: { x: destNode.x, y: destNode.y },
              isCycle: node.isCycle || destNode.isCycle
            })
          }
        })
      })
    },
    
    selectNode(nodeId) {
      this.selectedNode = nodeId
    },
    
    detectCycles() {
      // 简单的循环检测算法（深度优先搜索）
      const visited = new Set()
      const recursionStack = new Set()
      const cycleNodes = new Set()
      
      const detectCycleInNode = (nodeId) => {
        if (!visited.has(nodeId)) {
          visited.add(nodeId)
          recursionStack.add(nodeId)
          
          const node = this.nodes.find(n => n.id === nodeId)
          if (node) {
            for (const depId of node.dependencies) {
              if (!visited.has(depId) && detectCycleInNode(depId)) {
                cycleNodes.add(nodeId)
                cycleNodes.add(depId)
              } else if (recursionStack.has(depId)) {
                cycleNodes.add(nodeId)
                cycleNodes.add(depId)
              }
            }
          }
          
          recursionStack.delete(nodeId)
        }
        return cycleNodes.has(nodeId)
      }
      
      // 检测所有节点
      this.nodes.forEach(node => {
        if (!visited.has(node.id)) {
          detectCycleInNode(node.id)
        }
      })
      
      // 标记循环节点
      this.nodes.forEach(node => {
        node.isCycle = cycleNodes.has(node.id)
      })
      
      // 更新边缘样式
      this.edges.forEach(edge => {
        const fromNode = this.nodes.find(n => n.id === 
          edge.id.split('-')[0])
        const toNode = this.nodes.find(n => n.id === 
          edge.id.split('-')[1])
        edge.isCycle = fromNode?.isCycle || toNode?.isCycle
      })
    },
    
    autoLayout() {
      // 简单的树形布局算法
      const centerX = this.svgWidth / 2
      const centerY = this.svgHeight / 2
      
      // 找到根节点（没有被依赖的节点）
      const rootNodes = this.nodes.filter(node => 
        node.dependents.length === 0
      )
      
      // 广度优先搜索布局
      const queue = [...rootNodes]
      const visited = new Set()
      let level = 0
      
      while (queue.length > 0) {
        const levelSize = queue.length
        const levelNodes = []
        
        for (let i = 0; i < levelSize; i++) {
          const node = queue.shift()
          if (!visited.has(node.id)) {
            visited.add(node.id)
            levelNodes.push(node)
            
            // 添加依赖节点到下一层
            node.dependencies.forEach(depId => {
              const depNode = this.nodes.find(n => n.id === depId)
              if (depNode && !visited.has(depId)) {
                queue.push(depNode)
              }
            })
          }
        }
        
        // 布局当前层
        const layerWidth = Math.max(100, levelNodes.length * 120)
        const startX = centerX - layerWidth / 2 + 60
        
        levelNodes.forEach((node, index) => {
          node.x = startX + index * 120
          node.y = 100 + level * 100
        })
        
        level++
      }
      
      this.updateEdges()
    },
    
    exportGraph() {
      const graphData = {
        nodes: this.nodes.map(node => ({
          id: node.id,
          label: node.label,
          x: node.x,
          y: node.y,
          dependencies: node.dependencies
        })),
        edges: this.edges.map(edge => ({
          from: edge.from,
          to: edge.to
        }))
      }
      
      const dataStr = JSON.stringify(graphData, null, 2)
      const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr)
      
      const exportFileDefaultName = 'dependency-graph.json'
      
      const linkElement = document.createElement('a')
      linkElement.setAttribute('href', dataUri)
      linkElement.setAttribute('download', exportFileDefaultName)
      linkElement.click()
    },
    
    importGraph() {
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.json'
      
      input.onchange = e => {
        const file = e.target.files[0]
        const reader = new FileReader()
        
        reader.onload = event => {
          try {
            const graphData = JSON.parse(event.target.result)
            
            // 清空当前图
            this.nodes = []
            this.edges = []
            
            // 加载节点
            graphData.nodes.forEach(nodeData => {
              const newNode = {
                id: nodeData.id,
                label: nodeData.label,
                x: nodeData.x,
                y: nodeData.y,
                width: 100,
                height: 40,
                dependencies: nodeData.dependencies,
                dependents: [],
                isCycle: false
              }
              this.nodes.push(newNode)
            })
            
            // 更新依赖关系
            this.nodes.forEach(node => {
              node.dependencies.forEach(depId => {
                const depNode = this.nodes.find(n => n.id === depId)
                if (depNode) {
                  depNode.dependents.push(node.id)
                }
              })
            })
            
            this.updateEdges()
          } catch (error) {
            console.error('导入失败:', error)
          }
        }
        
        reader.readAsText(file)
      }
      
      input.click()
    }
  }
}
</script>

<style scoped>
.dependency-graph {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: 10px;
}

.toolbar {
  margin-bottom: 10px;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  align-items: center;
  padding: 10px;
  background-color: #f5f5f5;
  border-radius: 4px;
}

.toolbar button {
  padding: 5px 10px;
  background-color: #007bff;
  color: white;
  border: none;
  border-radius: 3px;
  cursor: pointer;
}

.toolbar button:hover {
  background-color: #0056b3;
}

.graph-container {
  position: relative;
  flex: 1;
  border: 1px solid #ddd;
  border-radius: 4px;
  overflow: hidden;
}

svg {
  background-color: #1e1e1e;
  cursor: grab;
}

svg:active {
  cursor: grabbing;
}

rect {
  fill: #4a90e2;
  stroke: #2c5aa0;
  stroke-width: 1;
  rx: 4;
  ry: 4;
}

rect.selected {
  stroke: #ffd700;
  stroke-width: 3;
}

rect.cycle {
  fill: #e74c3c;
  stroke: #c0392b;
}

line {
  stroke: #999;
}

line.cycle {
  stroke: #e74c3c;
  stroke-width: 3;
}

.minimap {
  position: absolute;
  top: 10px;
  right: 10px;
  background-color: rgba(0, 0, 0, 0.7);
  border-radius: 4px;
  padding: 5px;
}

.details-panel {
  margin-top: 10px;
  padding: 10px;
  background-color: #f5f5f5;
  border-radius: 4px;
  border: 1px solid #ddd;
}

.details-panel h3 {
  margin-top: 0;
  margin-bottom: 10px;
  color: #333;
}

.details-panel p {
  margin: 5px 0;
  font-size: 14px;
}
</style>
