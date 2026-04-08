
<!--
CSWID-2026-00SEC6
-->
<template>
  <div class="dependency-graph-container">
    <!-- Controls -->
    <div class="controls-panel">
      <button @click="addModule">Add Module</button>
      <button @click="exportGraph">Export</button>
      <button @click="importGraph">Import</button>
      <input v-model="filterText" placeholder="Filter modules..." />
      <label>
        Layout:
        <select v-model="layoutType">
          <option value="force">Force</option>
          <option value="tree">Tree</option>
        </select>
      </label>
    </div>

    <!-- Main Graph Area -->
    <div class="graph-area" ref="graphContainer">
      <svg ref="svgElement" :viewBox="viewBox" class="graph-svg">
        <!-- Edges -->
        <g class="edges-group">
          <line
            v-for="edge in edges"
            :key="`${edge.source}-${edge.target}`"
            :x1="getNodePosition(edge.source).x"
            :y1="getNodePosition(edge.source).y"
            :x2="getNodePosition(edge.target).x"
            :y2="getNodePosition(edge.target).y"
            :class="{ 'circular-dependency': edge.isCircular }"
          />
        </g>

        <!-- Nodes -->
        <g class="nodes-group">
          <g
            v-for="node in filteredNodes"
            :key="node.id"
            :transform="`translate(${getNodePosition(node.id).x}, ${getNodePosition(node.id).y})`"
            @click="inspectNode(node)"
            class="node"
          >
            <circle
              :r="nodeRadius"
              :class="{ selected: selectedNode === node.id, 'circular-node': isCircularNode(node.id) }"
            />
            <text text-anchor="middle" dy=".35em">{{ node.name }}</text>
          </g>
        </g>
      </svg>

      <!-- Minimap -->
      <div class="minimap-container">
        <svg class="minimap" viewBox="0 0 200 150">
          <rect
            :x="minimapViewport.x"
            :y="minimapViewport.y"
            :width="minimapViewport.width"
            :height="minimapViewport.height"
            class="viewport-rect"
          />
          <circle
            v-for="node in nodes"
            :key="`minimap-${node.id}`"
            :cx="(getNodePosition(node.id).x / graphWidth) * 200"
            :cy="(getNodePosition(node.id).y / graphHeight) * 150"
            r="3"
            class="minimap-node"
          />
        </svg>
      </div>
    </div>

    <!-- Node Inspector -->
    <div v-if="inspectedNode" class="inspector-panel">
      <h3>Module: {{ inspectedNode.name }}</h3>
      <pre>{{ JSON.stringify(inspectedNode.metadata, null, 2) }}</pre>
      <button @click="removeModule(inspectedNode.id)">Remove Module</button>
      <button @click="inspectedNode = null">Close</button>
    </div>
  </div>
</template>

<script>
import { forceSimulation, forceLink, forceManyBody, forceCenter } from 'd3-force';
import { hierarchy, tree as d3Tree } from 'd3-hierarchy';

const LOCAL_STORAGE_KEY = 'dependency-graph-data';

export default {
  name: 'DependencyGraphVisualizer',
  data() {
    return {
      nodes: [],
      edges: [],
      layoutType: 'force',
      filterText: '',
      selectedNode: null,
      inspectedNode: null,
      nodePositions: {},
      graphWidth: 800,
      graphHeight: 600,
      nodeRadius: 20,
      simulation: null,
      // Animation state
      isAnimating: false
    };
  },
  computed: {
    filteredNodes() {
      if (!this.filterText) return this.nodes;
      const filter = this.filterText.toLowerCase();
      return this.nodes.filter(node => 
        node.name.toLowerCase().includes(filter) ||
        (node.metadata && JSON.stringify(node.metadata).toLowerCase().includes(filter))
      );
    },
    viewBox() {
      return `0 0 ${this.graphWidth} ${this.graphHeight}`;
    },
    minimapViewport() {
      // Simplified viewport calculation
      return {
        x: 0,
        y: 0,
        width: 50,
        height: 50
      };
    }
  },
  methods: {
    getNodePosition(nodeId) {
      return this.nodePositions[nodeId] || { x: 0, y: 0 };
    },
    isCircularNode(nodeId) {
      return this.edges.some(edge => 
        edge.isCircular && (edge.source === nodeId || edge.target === nodeId)
      );
    },
    addModule() {
      const id = `module-${Date.now()}`;
      const newNode = {
        id,
        name: `Module ${this.nodes.length + 1}`,
        metadata: {
          version: '1.0.0',
          dependencies: []
        }
      };
      
      this.nodes.push(newNode);
      this.persistGraph();
      this.recalculateLayout();
    },
    removeModule(nodeId) {
      this.nodes = this.nodes.filter(n => n.id !== nodeId);
      this.edges = this.edges.filter(e => e.source !== nodeId && e.target !== nodeId);
      this.inspectedNode = null;
      this.persistGraph();
      this.recalculateLayout();
    },
    inspectNode(node) {
      this.selectedNode = node.id;
      this.inspectedNode = node;
    },
    exportGraph() {
      const data = {
        nodes: this.nodes,
        edges: this.edges
      };
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'dependency-graph.json';
      a.click();
      URL.revokeObjectURL(url);
    },
    importGraph() {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      input.onchange = event => {
        const file = event.target.files[0];
        const reader = new FileReader();
        reader.onload = e => {
          try {
            const data = JSON.parse(e.target.result);
            this.nodes = data.nodes || [];
            this.edges = data.edges || [];
            this.recalculateLayout();
            this.persistGraph();
          } catch (error) {
            console.error('Error importing graph:', error);
          }
        };
        reader.readAsText(file);
      };
      input.click();
    },
    detectCircularDependencies() {
      // Reset circular flags
      this.edges.forEach(edge => {
        edge.isCircular = false;
      });

      // Simple cycle detection (for demonstration)
      const visited = new Set();
      const recursionStack = new Set();

      const dfs = (nodeId) => {
        if (recursionStack.has(nodeId)) {
          // Found circular dependency
          for (const edge of this.edges) {
            if (edge.source === nodeId || recursionStack.has(edge.source)) {
              edge.isCircular = true;
            }
          }
          return true;
        }

        if (visited.has(nodeId)) return false;

        visited.add(nodeId);
        recursionStack.add(nodeId);

        const outgoingEdges = this.edges.filter(e => e.source === nodeId);
        for (const edge of outgoingEdges) {
          if (dfs(edge.target)) {
            edge.isCircular = true;
            return true;
          }
        }

        recursionStack.delete(nodeId);
        return false;
      };

      this.nodes.forEach(node => {
        if (!visited.has(node.id)) {
          dfs(node.id);
        }
      });
    },
    recalculateLayout() {
      this.isAnimating = true;
      
      if (this.layoutType === 'force') {
        this.calculateForceLayout();
      } else {
        this.calculateTreeLayout();
      }
      
      this.detectCircularDependencies();
      
      setTimeout(() => {
        this.isAnimating = false;
      }, 500);
    },
    calculateForceLayout() {
      if (this.simulation) {
        this.simulation.stop();
      }

      this.simulation = forceSimulation(this.nodes)
        .force('link', forceLink(this.edges).id(d => d.id).distance(100))
        .force('charge', forceManyBody().strength(-300))
        .force('center', forceCenter(this.graphWidth / 2, this.graphHeight / 2))
        .on('tick', () => {
          this.nodes.forEach(node => {
            this.$set(this.nodePositions, node.id, { x: node.x, y: node.y });
          });
        });

      // Initial positions
      this.nodes.forEach(node => {
        if (!this.nodePositions[node.id]) {
          this.$set(this.nodePositions, node.id, {
            x: Math.random() * this.graphWidth,
            y: Math.random() * this.graphHeight
          });
        }
        node.x = this.nodePositions[node.id].x;
        node.y = this.nodePositions[node.id].y;
      });
    },
    calculateTreeLayout() {
      if (this.nodes.length === 0) return;

      // Create hierarchy from edges
      const root = hierarchy({ id: this.nodes[0].id, children: [] });
      
      // Convert to tree structure (simplified)
      const treeRoot = d3Tree().size([this.graphWidth, this.graphHeight])(root);
      
      treeRoot.each(d => {
        this.$set(this.nodePositions, d.data.id, { x: d.x, y: d.y });
      });
    },
    persistGraph() {
      const data = {
        nodes: this.nodes,
        edges: this.edges,
        layoutType: this.layoutType
      };
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
    },
    loadGraph() {
      const savedData = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (savedData) {
        try {
          const data = JSON.parse(savedData);
          this.nodes = data.nodes || [];
          this.edges = data.edges || [];
          this.layoutType = data.layoutType || 'force';
        } catch (e) {
          console.error('Failed to load graph data', e);
        }
      }
    }
  },
  mounted() {
    this.loadGraph();
    this.recalculateLayout();
    
    // Handle window resize
    window.addEventListener('resize', this.recalculateLayout);
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.recalculateLayout);
    if (this.simulation) {
      this.simulation.stop();
    }
  },
  watch: {
    layoutType() {
      this.recalculateLayout();
    },
    nodes: {
      handler() {
        this.recalculateLayout();
      },
      deep: true
    },
    edges: {
      handler() {
        this.recalculateLayout();
      },
      deep: true
    }
  }
};
</script>

<style scoped>
.dependency-graph-container {
  display: flex;
  flex-direction: column;
  height: 100vh;
  font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
  background-color: #1e1e1e;
  color: #eee;
}

.controls-panel {
  padding: 1rem;
  background-color: #2d2d30;
  border-bottom: 1px solid #3f3f46;
  display: flex;
  gap: 1rem;
  align-items: center;
  flex-wrap: wrap;
}

.controls-panel button,
.controls-panel select,
.controls-panel input {
  background-color: #3f3f46;
  color: #fff;
  border: 1px solid #555;
  padding: 0.5rem;
  border-radius: 3px;
}

.controls-panel input {
  flex: 1;
  min-width: 200px;
}

.graph-area {
  position: relative;
  flex: 1;
  overflow: hidden;
  background-color: #1a1a1a;
}

.graph-svg {
  width: 100%;
  height: 100%;
}

.nodes-group .node {
  cursor: pointer;
}

.nodes-group circle {
  fill: #42b883;
  stroke: #339966;
  stroke-width: 2;
  transition: fill 0.3s, r 0.3s;
}

.nodes-group circle.selected {
  fill: #ff9900;
  r: 25;
}

.nodes-group circle.circular-node {
  fill: #ff5555;
}

.edges-group line {
  stroke: #666;
  stroke-width: 2;
}

.edges-group line.circular-dependency {
  stroke: #ff5555;
  stroke-dasharray: 5,5;
}

.minimap-container {
  position: absolute;
  bottom: 20px;
  right: 20px;
  border: 2px solid #444;
  background: rgba(30, 30, 30, 0.8);
  border-radius: 4px;
  padding: 5px;
}

.minimap {
  width: 200px;
  height: 150px;
  background: #252526;
}

.minimap-node {
  fill: #42b883;
}

.viewport-rect {
  fill: none;
  stroke: rgba(255, 255, 255, 0.5);
  stroke-width: 1;
  stroke-dasharray: 3,3;
}

.inspector-panel {
  position: absolute;
  top: 20px;
  right: 20px;
  width: 300px;
  background: #252526;
  border: 1px solid #444;
  border-radius: 4px;
  padding: 1rem;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.5);
  z-index: 10;
}

.inspector-panel h3 {
  margin-top: 0;
  color: #42b883;
}

.inspector-panel pre {
  background: #1e1e1e;
  padding: 0.5rem;
  border-radius: 3px;
  max-height: 200px;
  overflow-y: auto;
  font-size: 0.9rem;
}

.inspector-panel button {
  margin-right: 0.5rem;
  margin-top: 0.5rem;
  background-color: #3f3f46;
  color: #fff;
  border: 1px solid #555;
  padding: 0.3rem 0.5rem;
  border-radius: 3px;
  cursor: pointer;
}
</style>
