// Quantum Random Number Generator - Visual Code Builder
class QuantumCodeBuilder {
    constructor() {
        this.blocks = [];
        this.connections = [];
        this.blockCounter = 0;
        this.currentLanguage = 'python';
        this.workspace = document.getElementById('workspace');
        this.codeOutput = document.getElementById('generatedCode');
        this.executionOutput = document.getElementById('executionOutput');
        this.connectionLines = document.getElementById('connectionLines');
        
        // Connection state
        this.isConnecting = false;
        this.connectionSource = null;
        this.connectionTarget = null;
        this.tempLine = null;
        
        // Selection and interaction
        this.selectedBlocks = new Set();
        this.isSelecting = false;
        this.selectionBox = null;
        this.clipboardData = null;
        
        // Viewport and scaling
        this.workspaceScale = 1;
        this.workspaceOffset = { x: 0, y: 0 };
        
        // Performance monitoring
        this.frameCount = 0;
        this.lastTime = 0;
        this.fps = 60;
        
        // Grid and snapping
        this.gridSize = 20;
        this.snapEnabled = true;
        this.showGrid = false;
        
        // Performance optimizations
        this.drawDebounceTimer = null;
        this.updateDebounceTimer = null;
        this.animationFrameId = null;
        this.cachedElements = new Map();
        this.isDirty = false;
        this.rearrangeAnimationFrame = null;
        this.lastConnectionTime = 0;
        this.connectionThrottle = 100; // ms
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setupConnections();
        this.setupKeyboardShortcuts();
        this.setupPerformanceMonitor();
        this.setupThemeToggle();
        this.updateCode();
        this.startAnimationLoop();
        this.scheduleCleanup();
    }

    setupThemeToggle() {
        const themeToggle = document.getElementById('themeToggle');
        const body = document.body;
        
        // Check for saved theme or default to light
        const savedTheme = localStorage.getItem('theme') || 'light';
        this.setTheme(savedTheme);
        
        themeToggle.addEventListener('click', () => {
            const currentTheme = body.getAttribute('data-theme') || 'light';
            const newTheme = currentTheme === 'light' ? 'dark' : 'light';
            this.setTheme(newTheme);
            localStorage.setItem('theme', newTheme);
        });
    }

    setTheme(theme) {
        const body = document.body;
        const themeToggle = document.getElementById('themeToggle');
        const icon = themeToggle.querySelector('i');
        
        body.setAttribute('data-theme', theme);
        
        if (theme === 'dark') {
            icon.className = 'fas fa-sun';
            themeToggle.title = 'Switch to Light Mode';
        } else {
            icon.className = 'fas fa-moon';
            themeToggle.title = 'Switch to Dark Mode';
        }
    }

    // Performance optimized drawing methods
    requestDraw() {
        this.isDirty = true;
    }

    performDraw() {
        if (!this.isDirty) return;
        this.drawConnectionsImmediate();
        this.drawExecutionFlowImmediate();
        this.isDirty = false;
    }

    debouncedDraw() {
        if (this.drawDebounceTimer) {
            clearTimeout(this.drawDebounceTimer);
        }
        this.drawDebounceTimer = setTimeout(() => {
            this.requestDraw();
        }, 16); // ~60fps
    }

    debouncedUpdate() {
        if (this.updateDebounceTimer) {
            clearTimeout(this.updateDebounceTimer);
        }
        this.updateDebounceTimer = setTimeout(() => {
            this.updateCode();
        }, 100);
    }

    getCachedElement(id) {
        if (!this.cachedElements.has(id)) {
            this.cachedElements.set(id, document.getElementById(id));
        }
        return this.cachedElements.get(id);
    }

    clearElementCache() {
        this.cachedElements.clear();
    }

    // Cleanup method to prevent memory leaks
    cleanup() {
        // Cancel any pending animations
        if (this.animationFrameId) {
            cancelAnimationFrame(this.animationFrameId);
        }
        if (this.rearrangeAnimationFrame) {
            cancelAnimationFrame(this.rearrangeAnimationFrame);
        }
        
        // Clear timers
        if (this.drawDebounceTimer) {
            clearTimeout(this.drawDebounceTimer);
        }
        if (this.updateDebounceTimer) {
            clearTimeout(this.updateDebounceTimer);
        }
        
        // Clear caches
        this.clearElementCache();
        
        // Remove event listeners to prevent memory leaks
        this.workspace.removeEventListener('contextmenu', this.contextMenuHandler);
        this.workspace.removeEventListener('mousedown', this.mouseDownHandler);
        document.removeEventListener('click', this.documentClickHandler);
    }

    // Periodic cleanup
    scheduleCleanup() {
        setInterval(() => {
            // Clean up orphaned elements
            const blockIds = this.blocks.map(b => b.id);
            const existingElements = Array.from(this.workspace.querySelectorAll('.workspace-block'));
            
            existingElements.forEach(el => {
                if (!blockIds.includes(el.id)) {
                    el.remove();
                }
            });
            
            // Clean up orphaned cache entries
            for (const [id] of this.cachedElements) {
                if (!document.getElementById(id)) {
                    this.cachedElements.delete(id);
                }
            }
        }, 30000); // Clean up every 30 seconds
    }

    setupEventListeners() {
        // Clear all blocks
        document.getElementById('clearAll').addEventListener('click', () => {
            this.clearAllBlocks();
        });

        // Run code
        document.getElementById('runCode').addEventListener('click', () => {
            this.executeCode();
        });

        // Copy code
        document.getElementById('copyCode').addEventListener('click', () => {
            this.copyCode();
        });

        // Download code
        document.getElementById('downloadCode').addEventListener('click', () => {
            this.downloadCode();
        });

        // Language tabs
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                this.switchLanguage(btn.dataset.tab);
            });
        });

        // Modal controls
        document.getElementById('closeModal').addEventListener('click', () => {
            this.closeModal();
        });

        document.getElementById('cancelConfig').addEventListener('click', () => {
            this.closeModal();
        });

        document.getElementById('saveConfig').addEventListener('click', () => {
            this.saveBlockConfig();
        });

        // FAB menu
        document.getElementById('mainFab').addEventListener('click', () => {
            this.toggleFabMenu();
        });

        // FAB actions
        document.getElementById('autoArrange').addEventListener('click', () => {
            this.autoArrangeBlocks();
        });

        document.getElementById('zoomFit').addEventListener('click', () => {
            this.zoomToFit();
        });

        document.getElementById('exportImage').addEventListener('click', () => {
            this.exportAsImage();
        });

        document.getElementById('shareCode').addEventListener('click', () => {
            this.shareCode();
        });

        // Block dropdown functionality
        document.getElementById('addBlockBtn').addEventListener('click', () => {
            this.addBlockFromDropdown();
        });

        // Connection mode cancel
        document.getElementById('cancelConnection').addEventListener('click', () => {
            this.cancelConnection();
        });

        // Workspace interactions
        this.workspace.addEventListener('contextmenu', (e) => {
            e.preventDefault();
            this.showContextMenu(e.clientX, e.clientY);
        });

        // Selection
        this.workspace.addEventListener('mousedown', (e) => {
            if (e.target === this.workspace) {
                this.startSelection(e);
            }
        });

        // Click outside to deselect
        document.addEventListener('click', (e) => {
            if (!e.target.closest('.workspace-block') && !e.target.closest('.context-menu')) {
                this.clearSelection();
                this.hideContextMenu();
            }
        });
    }

    addBlockFromDropdown() {
        const blockSelect = document.getElementById('blockSelect');
        const selectedType = blockSelect.value;
        
        if (!selectedType) {
            this.showToast('Please select a function first', 'warning');
            return;
        }

        // Create the block using the existing createBlock function
        this.createBlock(selectedType);
        
        // Reset the dropdown
        blockSelect.value = '';
        
        this.showToast(`Added ${this.getBlockConfig(selectedType).name} block`, 'success');
    }

    setupConnections() {
        // Handle connection point clicks
        this.workspace.addEventListener('click', (e) => {
            if (e.target.classList.contains('connection-point')) {
                this.handleConnectionClick(e.target, e);
            }
        });

        // Handle mouse move for temporary connection line
        this.workspace.addEventListener('mousemove', (e) => {
            if (this.isConnecting && this.connectionSource) {
                this.updateTempConnectionLine(e);
            }
        });
    }

    setupKeyboardShortcuts() {
        document.addEventListener('keydown', (e) => {
            // Ctrl+K for search
            if (e.ctrlKey && e.key === 'k') {
                e.preventDefault();
                this.showBlockSearch();
            }
            
            // Delete key to remove selected blocks
            if (e.key === 'Delete' && this.selectedBlocks.size > 0) {
                this.deleteSelectedBlocks();
            }
            
            // Ctrl+A to select all
            if (e.ctrlKey && e.key === 'a') {
                e.preventDefault();
                this.selectAllBlocks();
            }
            
            // Ctrl+C to copy
            if (e.ctrlKey && e.key === 'c' && this.selectedBlocks.size > 0) {
                e.preventDefault();
                this.copySelectedBlocks();
            }
            
            // Ctrl+V to paste
            if (e.ctrlKey && e.key === 'v' && this.clipboardData) {
                e.preventDefault();
                this.pasteBlocks();
            }
            
            // Escape to cancel operations
            if (e.key === 'Escape') {
                this.cancelConnection();
                this.hideBlockSearch();
                this.clearSelection();
            }
            
            // G to toggle grid
            if (e.key === 'g') {
                this.toggleGrid();
            }
            
            // S to toggle snapping
            if (e.key === 's') {
                this.toggleSnapping();
            }
        });
    }

    setupPerformanceMonitor() {
        // Show performance monitor in debug mode
        if (window.location.search.includes('debug=true')) {
            document.getElementById('perfMonitor').style.display = 'block';
        }
    }

    startAnimationLoop() {
        const animate = (currentTime) => {
            // Calculate FPS
            if (currentTime - this.lastTime >= 1000) {
                this.fps = Math.round(this.frameCount * 1000 / (currentTime - this.lastTime));
                const fpsElement = this.getCachedElement('fpsCounter');
                if (fpsElement) {
                    fpsElement.textContent = this.fps;
                }
                this.frameCount = 0;
                this.lastTime = currentTime;
            }
            this.frameCount++;

            // Update animations
            this.updateConnectionAnimations();
            
            // Performance optimized drawing
            this.performDraw();
            
            requestAnimationFrame(animate);
        };
        
        requestAnimationFrame(animate);
    }

    handleConnectionClick(connectionPoint, event) {
        event.stopPropagation();
        
        const block = connectionPoint.closest('.workspace-block');
        const isOutput = connectionPoint.classList.contains('output');
        
        if (!this.isConnecting) {
            // Start connection
            if (isOutput) {
                this.startConnection(block, connectionPoint);
            } else {
                this.showToast('Start connections from output points', 'warning');
            }
        } else {
            // Complete connection
            if (!isOutput && this.connectionSource) {
                this.completeConnection(block, connectionPoint);
            } else {
                this.showToast('Connect to input points only', 'warning');
            }
        }
    }

    startConnection(sourceBlock, sourcePoint) {
        this.isConnecting = true;
        this.connectionSource = { block: sourceBlock, point: sourcePoint };
        
        // Visual feedback
        sourceBlock.classList.add('connecting-source');
        sourcePoint.classList.add('connecting');
        
        // Show connection mode indicator
        document.getElementById('connectionMode').style.display = 'flex';
        
        // Create temporary line
        this.createTempConnectionLine();
        
        this.showToast('Click on an input point to complete connection', 'info');
    }

    completeConnection(targetBlock, targetPoint) {
        if (!this.connectionSource) return;
        
        // Throttle connection creation
        const now = Date.now();
        if (now - this.lastConnectionTime < this.connectionThrottle) {
            return;
        }
        this.lastConnectionTime = now;
        
        const sourceBlockData = this.blocks.find(b => b.id === this.connectionSource.block.id);
        const targetBlockData = this.blocks.find(b => b.id === targetBlock.id);
        
        // Check if connection is valid
        if (this.isValidConnection(sourceBlockData, targetBlockData)) {
            // Create connection
            const connection = {
                id: `conn_${Date.now()}`,
                source: {
                    blockId: sourceBlockData.id,
                    variable: sourceBlockData.variableName
                },
                target: {
                    blockId: targetBlockData.id,
                    parameter: this.getConnectionParameter(targetBlockData.type)
                }
            };
            
            this.connections.push(connection);
            
            // Update target block parameter
            targetBlockData.params[connection.target.parameter] = sourceBlockData.variableName;
            
            // Visual feedback
            this.connectionSource.point.classList.add('connected');
            targetPoint.classList.add('connected');
            
            // Refresh block UI
            this.refreshBlockInputs();
            this.updateCode();
            this.drawConnections();
            
            this.showToast('Connection created successfully!', 'success');
        } else {
            this.showToast('Invalid connection: incompatible types', 'error');
        }
        
        this.cancelConnection();
    }

    isValidConnection(sourceBlock, targetBlock) {
        // Check if source has output and target has input
        if (!this.hasOutput(sourceBlock.type) || !this.needsInput(targetBlock.type)) {
            return false;
        }
        
        // Prevent self-connection
        if (sourceBlock.id === targetBlock.id) {
            return false;
        }
        
        // Check for existing connection to same input
        const existingConnection = this.connections.find(
            conn => conn.target.blockId === targetBlock.id
        );
        
        return !existingConnection;
    }

    getConnectionParameter(blockType) {
        const paramMap = {
            'to_hex': 'input',
            'to_base64': 'input',
            'print': 'input',
            'save_file': 'input'
        };
        return paramMap[blockType] || 'input';
    }

    cancelConnection() {
        if (this.connectionSource) {
            this.connectionSource.block.classList.remove('connecting-source');
            this.connectionSource.point.classList.remove('connecting');
        }
        
        this.isConnecting = false;
        this.connectionSource = null;
        this.connectionTarget = null;
        
        // Hide connection mode indicator
        document.getElementById('connectionMode').style.display = 'none';
        
        // Remove temporary line
        if (this.tempLine) {
            this.tempLine.remove();
            this.tempLine = null;
        }
        
        // Remove connecting classes from all blocks
        document.querySelectorAll('.connecting-source, .connecting-target').forEach(el => {
            el.classList.remove('connecting-source', 'connecting-target');
        });
    }

    createTempConnectionLine() {
        this.tempLine = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        this.tempLine.classList.add('connection-line', 'temp-line');
        this.tempLine.style.strokeDasharray = '5,5';
        this.tempLine.style.opacity = '0.6';
        this.connectionLines.appendChild(this.tempLine);
    }

    updateTempConnectionLine(event) {
        if (!this.tempLine || !this.connectionSource) return;
        
        const workspaceRect = this.workspace.getBoundingClientRect();
        const sourcePoint = this.connectionSource.point;
        const sourceRect = sourcePoint.getBoundingClientRect();
        
        const startX = sourceRect.left + sourceRect.width / 2 - workspaceRect.left;
        const startY = sourceRect.top + sourceRect.height / 2 - workspaceRect.top;
        const endX = event.clientX - workspaceRect.left;
        const endY = event.clientY - workspaceRect.top;
        
        const path = this.createConnectionPath(startX, startY, endX, endY);
        this.tempLine.setAttribute('d', path);
    }

    drawConnections() {
        this.debouncedDraw();
    }

    drawConnectionsImmediate() {
        // Clear existing connection lines
        const existingLines = this.connectionLines.querySelectorAll('.connection-line:not(.temp-line)');
        existingLines.forEach(line => line.remove());
        
        // Draw all connections efficiently
        const fragment = document.createDocumentFragment();
        this.connections.forEach(connection => {
            const connectionElement = this.createConnectionElement(connection);
            if (connectionElement) {
                fragment.appendChild(connectionElement);
            }
        });
        this.connectionLines.appendChild(fragment);
        
        // Update performance counter
        const counterElement = this.getCachedElement('connectionCount');
        if (counterElement) {
            counterElement.textContent = this.connections.length;
        }
    }

    createConnectionElement(connection) {
        const sourceBlock = this.getCachedElement(connection.source.blockId);
        const targetBlock = this.getCachedElement(connection.target.blockId);
        
        if (!sourceBlock || !targetBlock) return null;
        
        const sourcePoint = sourceBlock.querySelector('.connection-point.output');
        const targetPoint = targetBlock.querySelector('.connection-point.input');
        
        if (!sourcePoint || !targetPoint) return null;
        
        const workspaceRect = this.workspace.getBoundingClientRect();
        const sourceRect = sourcePoint.getBoundingClientRect();
        const targetRect = targetPoint.getBoundingClientRect();
        
        const startX = sourceRect.left + sourceRect.width / 2 - workspaceRect.left;
        const startY = sourceRect.top + sourceRect.height / 2 - workspaceRect.top;
        const endX = targetRect.left + targetRect.width / 2 - workspaceRect.left;
        const endY = targetRect.top + targetRect.height / 2 - workspaceRect.top;
        
        const line = document.createElementNS('http://www.w3.org/2000/svg', 'path');
        line.classList.add('connection-line');
        line.setAttribute('d', this.createConnectionPath(startX, startY, endX, endY));
        line.setAttribute('data-connection-id', connection.id);
        
        // Add data flow animation
        if (this.isDataFlowing(connection)) {
            line.classList.add('data-flow');
        }
        
        // Make connection clickable for deletion
        line.style.pointerEvents = 'stroke';
        line.style.cursor = 'pointer';
        line.addEventListener('click', (e) => {
            e.stopPropagation();
            this.deleteConnection(connection.id);
        });
        
        return line; // Return instead of immediately appending
    }

    createConnectionPath(startX, startY, endX, endY) {
        const controlPointOffset = Math.abs(endX - startX) * 0.5;
        const cp1X = startX + controlPointOffset;
        const cp1Y = startY;
        const cp2X = endX - controlPointOffset;
        const cp2Y = endY;
        
        return `M ${startX} ${startY} C ${cp1X} ${cp1Y}, ${cp2X} ${cp2Y}, ${endX} ${endY}`;
    }

    isDataFlowing(connection) {
        // Simulate data flow based on block execution order
        return Math.random() > 0.5; // Placeholder logic
    }

    deleteConnection(connectionId) {
        const connectionIndex = this.connections.findIndex(conn => conn.id === connectionId);
        if (connectionIndex === -1) return;
        
        const connection = this.connections[connectionIndex];
        
        // Remove connection
        this.connections.splice(connectionIndex, 1);
        
        // Clear parameter in target block
        const targetBlockData = this.blocks.find(b => b.id === connection.target.blockId);
        if (targetBlockData) {
            targetBlockData.params[connection.target.parameter] = '';
        }
        
        // Update visuals
        this.drawConnections();
        this.refreshBlockInputs();
        this.updateCode();
        
        // Remove connected class from connection points
        const sourceBlockElement = document.getElementById(connection.source.blockId);
        const targetBlockElement = document.getElementById(connection.target.blockId);
        
        if (sourceBlockElement) {
            sourceBlockElement.querySelector('.connection-point.output')?.classList.remove('connected');
        }
        if (targetBlockElement) {
            targetBlockElement.querySelector('.connection-point.input')?.classList.remove('connected');
        }
        
        this.showToast('Connection deleted', 'info');
    }

    createBlock(type) {
        this.blockCounter++;
        const blockId = `block_${this.blockCounter}`;
        
        // Calculate vertical position based on existing blocks
        const verticalPosition = this.calculateVerticalPosition();
        
        const blockData = {
            id: blockId,
            type: type,
            x: 50, // Fixed horizontal position for vertical layout
            y: verticalPosition,
            order: this.blocks.length, // Track execution order
            params: this.getDefaultParams(type),
            variableName: this.generateVariableName(type)
        };

        const blockElement = this.createBlockElement(blockData);
        this.workspace.appendChild(blockElement);
        
        // Remove drop zone if it exists
        const dropZone = document.querySelector('.drop-zone');
        if (dropZone) {
            dropZone.remove();
        }

        // Add vertical mode class to workspace
        this.workspace.classList.add('vertical-mode');

        this.blocks.push(blockData);
        this.clearElementCache(); // Clear cache when new elements are added
        this.debouncedUpdate();
        this.debouncedDraw();
        this.updatePerformanceCounters();
        
        // Add entrance animation
        blockElement.classList.add('new');
        setTimeout(() => blockElement.classList.remove('new'), 600);
        
        return blockElement;
    }

    calculateVerticalPosition() {
        if (this.blocks.length === 0) {
            return 40; // First block position
        }
        
        // Find the bottom-most block and add spacing
        const lastBlock = this.blocks[this.blocks.length - 1];
        return lastBlock.y + 180; // Increased spacing to prevent overlap
    }

    createBlockElement(blockData) {
        const block = document.createElement('div');
        block.className = 'workspace-block';
        block.id = blockData.id;
        block.style.left = `${blockData.x}px`;
        block.style.top = `${blockData.y}px`;
        block.dataset.order = blockData.order || 0;

        const config = this.getBlockConfig(blockData.type);
        
        // Determine block category for styling
        const category = this.getBlockCategory(blockData.type);
        
        block.innerHTML = `
            <div class="block-drag-handle" title="Drag to reorder">
                <div class="drag-grip">
                    <div class="grip-dot"></div>
                    <div class="grip-dot"></div>
                </div>
                <div class="block-order-controls">
                    <button class="order-btn up" onclick="quantumBuilder.moveBlockUp('${blockData.id}')" title="Move Up">
                        <i class="fas fa-chevron-up"></i>
                    </button>
                    <span class="block-order-number">${(blockData.order || 0) + 1}</span>
                    <button class="order-btn down" onclick="quantumBuilder.moveBlockDown('${blockData.id}')" title="Move Down">
                        <i class="fas fa-chevron-down"></i>
                    </button>
                </div>
            </div>
            <div class="block-main-content">
                <div class="block-header">
                    <div class="block-title">
                        <i class="${config.icon}"></i>
                        <span>${config.name}</span>
                    </div>
                    <div class="block-actions">
                        <button class="block-btn" onclick="quantumBuilder.duplicateBlock('${blockData.id}')" title="Duplicate">
                            <i class="fas fa-copy"></i>
                        </button>
                        <button class="block-btn" onclick="quantumBuilder.deleteBlock('${blockData.id}')" title="Delete">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </div>
                <div class="block-content">
                    <div class="block-param">
                        <label>Variable:</label>
                        <input type="text" class="param-input" value="${blockData.variableName}" onchange="quantumBuilder.updateBlockParam('${blockData.id}', 'variableName', this.value)">
                    </div>
                    ${this.generateParamInputs(blockData)}
                </div>
                ${this.needsInput(blockData.type) ? '<div class="connection-point input" title="Input connection"></div>' : ''}
                ${this.hasOutput(blockData.type) ? '<div class="connection-point output" title="Output connection"></div>' : ''}
            </div>
        `;

        // Make block draggable for reordering only
        this.makeBlockReorderable(block);
        
        return block;
    }

    getBlockCategory(type) {
        if (type.startsWith('get_random')) return 'quantum';
        if (['to_hex', 'to_base64', 'to_binary'].includes(type)) return 'conversion';
        if (['print', 'save_file'].includes(type)) return 'output';
        return 'utility';
    }

    duplicateBlock(blockId) {
        const originalBlock = this.blocks.find(b => b.id === blockId);
        if (!originalBlock) return;
        
        this.blockCounter++;
        const newBlock = {
            ...originalBlock,
            id: `block_${this.blockCounter}`,
            x: originalBlock.x + 30,
            y: originalBlock.y + 30,
            variableName: this.generateVariableName(originalBlock.type)
        };
        
        const blockElement = this.createBlockElement(newBlock);
        this.workspace.appendChild(blockElement);
        this.blocks.push(newBlock);
        
        blockElement.classList.add('new');
        setTimeout(() => blockElement.classList.remove('new'), 600);
        
        this.updateCode();
        this.updatePerformanceCounters();
        this.showToast('Block duplicated', 'success');
    }

    makeBlockReorderable(block) {
        const dragHandle = block.querySelector('.block-drag-handle');
        let isDragging = false;
        let startY, startTop;
        let dragIndicator = null;

        dragHandle.addEventListener('mousedown', (e) => {
            // Only allow dragging from the grip area
            if (!e.target.closest('.drag-grip')) return;
            
            isDragging = true;
            startY = e.clientY;
            startTop = parseInt(block.style.top);
            
            block.classList.add('dragging');
            
            // Create drag indicator
            dragIndicator = this.createDragIndicator();
            
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
            
            e.preventDefault();
        });

        const onMouseMove = (e) => {
            if (!isDragging) return;
            
            const deltaY = e.clientY - startY;
            const newTop = startTop + deltaY;
            
            block.style.top = `${newTop}px`;
            
            // Update drag indicator position
            this.updateDragIndicator(dragIndicator, newTop);
            
            // Highlight potential drop zones
            this.highlightDropZones(block, newTop);
        };

        const onMouseUp = () => {
            if (!isDragging) return;
            
            isDragging = false;
            block.classList.remove('dragging');
            
            // Remove drag indicator
            if (dragIndicator) {
                dragIndicator.remove();
                dragIndicator = null;
            }
            
            // Perform the reorder based on final position
            this.finalizeBlockReorder(block);
            
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
        };
    }

    createDragIndicator() {
        const indicator = document.createElement('div');
        indicator.className = 'block-drag-indicator';
        indicator.innerHTML = '<i class="fas fa-arrows-alt-v"></i> Drop to reorder';
        this.workspace.appendChild(indicator);
        return indicator;
    }

    updateDragIndicator(indicator, yPosition) {
        indicator.style.left = '300px';
        indicator.style.top = `${yPosition}px`;
    }

    highlightDropZones(draggingBlock, yPosition) {
        // Remove existing highlights
        document.querySelectorAll('.drop-zone-highlight').forEach(el => el.remove());
        
        const blocks = this.blocks.slice().sort((a, b) => a.y - b.y);
        const blockHeight = 180;
        
        blocks.forEach((block, index) => {
            if (block.id === draggingBlock.id) return;
            
            const blockElement = document.getElementById(block.id);
            const blockTop = block.y;
            const blockBottom = block.y + blockHeight;
            
            // Check if dragging block is near this block
            if (yPosition >= blockTop - 20 && yPosition <= blockBottom + 20) {
                const highlight = document.createElement('div');
                highlight.className = 'drop-zone-highlight';
                
                if (yPosition < blockTop + blockHeight / 2) {
                    // Drop above
                    highlight.style.top = `${blockTop - 10}px`;
                    highlight.dataset.insertBefore = block.id;
                } else {
                    // Drop below
                    highlight.style.top = `${blockBottom + 10}px`;
                    highlight.dataset.insertAfter = block.id;
                }
                
                highlight.style.left = '50px';
                highlight.style.width = '400px';
                highlight.style.height = '4px';
                highlight.style.background = 'var(--accent-primary)';
                highlight.style.position = 'absolute';
                highlight.style.borderRadius = '2px';
                highlight.style.boxShadow = '0 0 10px var(--accent-primary)';
                
                this.workspace.appendChild(highlight);
            }
        });
    }

    finalizeBlockReorder(draggedBlock) {
        const highlights = document.querySelectorAll('.drop-zone-highlight');
        
        if (highlights.length > 0) {
            const highlight = highlights[0];
            const draggedBlockData = this.blocks.find(b => b.id === draggedBlock.id);
            
            if (highlight.dataset.insertBefore) {
                this.insertBlockBefore(draggedBlockData, highlight.dataset.insertBefore);
            } else if (highlight.dataset.insertAfter) {
                this.insertBlockAfter(draggedBlockData, highlight.dataset.insertAfter);
            }
        }
        
        // Clean up highlights
        document.querySelectorAll('.drop-zone-highlight').forEach(el => el.remove());
        
        // Rearrange all blocks vertically
        this.rearrangeBlocksVertically();
    }

    insertBlockBefore(blockToMove, targetBlockId) {
        const targetIndex = this.blocks.findIndex(b => b.id === targetBlockId);
        const moveIndex = this.blocks.findIndex(b => b.id === blockToMove.id);
        
        if (targetIndex === -1 || moveIndex === -1) return;
        
        // Remove from current position
        this.blocks.splice(moveIndex, 1);
        
        // Insert before target (adjust index if we removed from before target)
        const newTargetIndex = moveIndex < targetIndex ? targetIndex - 1 : targetIndex;
        this.blocks.splice(newTargetIndex, 0, blockToMove);
        
        this.updateBlockOrders();
    }

    insertBlockAfter(blockToMove, targetBlockId) {
        const targetIndex = this.blocks.findIndex(b => b.id === targetBlockId);
        const moveIndex = this.blocks.findIndex(b => b.id === blockToMove.id);
        
        if (targetIndex === -1 || moveIndex === -1) return;
        
        // Remove from current position
        this.blocks.splice(moveIndex, 1);
        
        // Insert after target (adjust index if we removed from before target)
        const newTargetIndex = moveIndex < targetIndex ? targetIndex : targetIndex + 1;
        this.blocks.splice(newTargetIndex, 0, blockToMove);
        
        this.updateBlockOrders();
    }

    moveBlockUp(blockId) {
        const blockIndex = this.blocks.findIndex(b => b.id === blockId);
        if (blockIndex <= 0) return; // Already at top
        
        // Swap with previous block
        [this.blocks[blockIndex], this.blocks[blockIndex - 1]] = [this.blocks[blockIndex - 1], this.blocks[blockIndex]];
        
        this.rearrangeBlocksVertically();
        this.updateBlockOrders();
        this.debouncedUpdate();
        this.debouncedDraw();
    }

    moveBlockDown(blockId) {
        const blockIndex = this.blocks.findIndex(b => b.id === blockId);
        if (blockIndex >= this.blocks.length - 1) return; // Already at bottom
        
        // Swap with next block
        [this.blocks[blockIndex], this.blocks[blockIndex + 1]] = [this.blocks[blockIndex + 1], this.blocks[blockIndex]];
        
        this.rearrangeBlocksVertically();
        this.updateBlockOrders();
        this.debouncedUpdate();
        this.debouncedDraw();
    }

    rearrangeBlocksVertically() {
        // Use requestAnimationFrame for smooth animations
        if (this.rearrangeAnimationFrame) {
            cancelAnimationFrame(this.rearrangeAnimationFrame);
        }
        
        this.rearrangeAnimationFrame = requestAnimationFrame(() => {
            this.blocks.forEach((block, index) => {
                const newY = 40 + (index * 180); // Fixed spacing: 40px start + 180px spacing
                block.y = newY;
                block.order = index;
                
                const blockElement = this.getCachedElement(block.id);
                if (blockElement) {
                    blockElement.style.transition = 'top 0.3s ease';
                    blockElement.style.top = `${newY}px`;
                    blockElement.dataset.order = index;
                    
                    // Update order number display
                    const orderNumber = blockElement.querySelector('.block-order-number');
                    if (orderNumber) {
                        orderNumber.textContent = index + 1;
                    }
                    
                    // Remove transition after animation
                    setTimeout(() => {
                        if (blockElement) {
                            blockElement.style.transition = '';
                        }
                    }, 300);
                }
            });
        });
    }

    updateBlockOrders() {
        this.blocks.forEach((block, index) => {
            block.order = index;
            const blockElement = this.getCachedElement(block.id);
            if (blockElement) {
                blockElement.dataset.order = index;
                const orderNumber = blockElement.querySelector('.block-order-number');
                if (orderNumber) {
                    orderNumber.textContent = index + 1;
                }
            }
        });
        
        this.debouncedUpdate();
    }

    getBlockConfig(type) {
        const configs = {
            'get_random_bytes': { name: 'Random Bytes', icon: 'fas fa-dice' },
            'get_random_uuid': { name: 'Random UUID', icon: 'fas fa-fingerprint' },
            'get_random_string': { name: 'Random String', icon: 'fas fa-font' },
            'get_random_bits': { name: 'Random Bits', icon: 'fas fa-binary' },
            'get_random_int': { name: 'Random Integer', icon: 'fas fa-hashtag' },
            'get_random_float': { name: 'Random Float', icon: 'fas fa-percentage' },
            'get_random_choice': { name: 'Random Choice', icon: 'fas fa-random' },
            'to_hex': { name: 'To Hex', icon: 'fas fa-hashtag' },
            'to_base64': { name: 'To Base64', icon: 'fas fa-code' },
            'to_binary': { name: 'To Binary', icon: 'fas fa-binary' },
            'print': { name: 'Print Output', icon: 'fas fa-print' },
            'save_file': { name: 'Save to File', icon: 'fas fa-save' }
        };
        return configs[type] || { name: 'Unknown', icon: 'fas fa-question' };
    }

    getDefaultParams(type) {
        const defaults = {
            'get_random_bytes': { length: 32 },
            'get_random_uuid': {},
            'get_random_string': { length: 16, charset: 'alphanumeric' },
            'get_random_bits': { length: 256 },
            'get_random_int': { min: 1, max: 100 },
            'get_random_float': { min: 0.0, max: 1.0 },
            'get_random_choice': { options: 'apple,banana,cherry' },
            'to_hex': { input: '' },
            'to_base64': { input: '' },
            'to_binary': { input: '' },
            'print': { input: '', message: 'Result:' },
            'save_file': { input: '', filename: 'output.txt' }
        };
        return defaults[type] || {};
    }

    generateVariableName(type) {
        const names = {
            'get_random_bytes': `random_bytes_${this.blockCounter}`,
            'get_random_uuid': `random_uuid_${this.blockCounter}`,
            'get_random_string': `random_string_${this.blockCounter}`,
            'get_random_bits': `random_bits_${this.blockCounter}`,
            'get_random_int': `random_int_${this.blockCounter}`,
            'get_random_float': `random_float_${this.blockCounter}`,
            'get_random_choice': `random_choice_${this.blockCounter}`,
            'to_hex': `hex_value_${this.blockCounter}`,
            'to_base64': `b64_value_${this.blockCounter}`,
            'to_binary': `binary_value_${this.blockCounter}`,
            'print': '',
            'save_file': ''
        };
        return names[type] || `variable_${this.blockCounter}`;
    }

    generateParamInputs(blockData) {
        const type = blockData.type;
        const params = blockData.params;
        let html = '';

        switch (type) {
            case 'get_random_bytes':
                html += `
                    <div class="block-param">
                        <label>Length:</label>
                        <input type="number" value="${params.length}" min="1" max="1024" 
                               onchange="quantumBuilder.updateBlockParam('${blockData.id}', 'length', parseInt(this.value))">
                    </div>
                `;
                break;
                
            case 'get_random_string':
                html += `
                    <div class="block-param">
                        <label>Length:</label>
                        <input type="number" value="${params.length}" min="1" max="1000"
                               onchange="quantumBuilder.updateBlockParam('${blockData.id}', 'length', parseInt(this.value))">
                    </div>
                    <div class="block-param">
                        <label>Charset:</label>
                        <select onchange="quantumBuilder.updateBlockParam('${blockData.id}', 'charset', this.value)">
                            <option value="alphanumeric" ${params.charset === 'alphanumeric' ? 'selected' : ''}>Alphanumeric</option>
                            <option value="alphabetic" ${params.charset === 'alphabetic' ? 'selected' : ''}>Alphabetic</option>
                            <option value="numeric" ${params.charset === 'numeric' ? 'selected' : ''}>Numeric</option>
                            <option value="hexadecimal" ${params.charset === 'hexadecimal' ? 'selected' : ''}>Hexadecimal</option>
                        </select>
                    </div>
                `;
                break;
                
            case 'get_random_bits':
                html += `
                    <div class="block-param">
                        <label>Bits:</label>
                        <input type="number" value="${params.length}" min="1" max="10000"
                               onchange="quantumBuilder.updateBlockParam('${blockData.id}', 'length', parseInt(this.value))">
                    </div>
                `;
                break;
                
            case 'to_hex':
            case 'to_base64':
                const availableVars = this.getAvailableVariables(blockData.id);
                html += `
                    <div class="block-param">
                        <label>Input:</label>
                        <select onchange="quantumBuilder.updateBlockParam('${blockData.id}', 'input', this.value)">
                            <option value="">Select variable...</option>
                            ${availableVars.map(v => `<option value="${v}" ${params.input === v ? 'selected' : ''}>${v}</option>`).join('')}
                        </select>
                    </div>
                `;
                break;
                
            case 'print':
                const printVars = this.getAvailableVariables(blockData.id);
                html += `
                    <div class="block-param">
                        <label>Message:</label>
                        <input type="text" value="${params.message}" 
                               onchange="quantumBuilder.updateBlockParam('${blockData.id}', 'message', this.value)">
                    </div>
                    <div class="block-param">
                        <label>Variable:</label>
                        <select onchange="quantumBuilder.updateBlockParam('${blockData.id}', 'input', this.value)">
                            <option value="">Select variable...</option>
                            ${printVars.map(v => `<option value="${v}" ${params.input === v ? 'selected' : ''}>${v}</option>`).join('')}
                        </select>
                    </div>
                `;
                break;
                
            case 'save_file':
                const saveVars = this.getAvailableVariables(blockData.id);
                html += `
                    <div class="block-param">
                        <label>Filename:</label>
                        <input type="text" value="${params.filename}" 
                               onchange="quantumBuilder.updateBlockParam('${blockData.id}', 'filename', this.value)">
                    </div>
                    <div class="block-param">
                        <label>Data:</label>
                        <select onchange="quantumBuilder.updateBlockParam('${blockData.id}', 'input', this.value)">
                            <option value="">Select variable...</option>
                            ${saveVars.map(v => `<option value="${v}" ${params.input === v ? 'selected' : ''}>${v}</option>`).join('')}
                        </select>
                    </div>
                `;
                break;
                
            case 'get_random_int':
                html += `
                    <div class="block-param">
                        <label>Min:</label>
                        <input type="number" value="${params.min}" 
                               onchange="quantumBuilder.updateBlockParam('${blockData.id}', 'min', parseInt(this.value))">
                    </div>
                    <div class="block-param">
                        <label>Max:</label>
                        <input type="number" value="${params.max}" 
                               onchange="quantumBuilder.updateBlockParam('${blockData.id}', 'max', parseInt(this.value))">
                    </div>
                `;
                break;
                
            case 'get_random_float':
                html += `
                    <div class="block-param">
                        <label>Min:</label>
                        <input type="number" step="0.01" value="${params.min}" 
                               onchange="quantumBuilder.updateBlockParam('${blockData.id}', 'min', parseFloat(this.value))">
                    </div>
                    <div class="block-param">
                        <label>Max:</label>
                        <input type="number" step="0.01" value="${params.max}" 
                               onchange="quantumBuilder.updateBlockParam('${blockData.id}', 'max', parseFloat(this.value))">
                    </div>
                `;
                break;
                
            case 'get_random_choice':
                html += `
                    <div class="block-param">
                        <label>Options (comma-separated):</label>
                        <input type="text" value="${params.options}" 
                               onchange="quantumBuilder.updateBlockParam('${blockData.id}', 'options', this.value)">
                    </div>
                `;
                break;
                
            case 'to_binary':
                const binaryVars = this.getAvailableVariables(blockData.id);
                html += `
                    <div class="block-param">
                        <label>Input:</label>
                        <select onchange="quantumBuilder.updateBlockParam('${blockData.id}', 'input', this.value)">
                            <option value="">Select variable...</option>
                            ${binaryVars.map(v => `<option value="${v}" ${params.input === v ? 'selected' : ''}>${v}</option>`).join('')}
                        </select>
                    </div>
                `;
                break;
        }

        return html;
    }

    getAvailableVariables(currentBlockId) {
        return this.blocks
            .filter(block => block.id !== currentBlockId && block.variableName && this.hasOutput(block.type))
            .map(block => block.variableName);
    }

    needsInput(type) {
        return ['to_hex', 'to_base64', 'to_binary', 'print', 'save_file'].includes(type);
    }

    hasOutput(type) {
        return !['print', 'save_file'].includes(type);
    }

    updateBlockParam(blockId, param, value) {
        const block = this.blocks.find(b => b.id === blockId);
        if (block) {
            if (param === 'variableName') {
                block.variableName = value;
            } else {
                block.params[param] = value;
            }
            this.updateCode();
            
            // Refresh dependent dropdowns
            this.refreshBlockInputs();
        }
    }

    refreshBlockInputs() {
        this.blocks.forEach(block => {
            const element = document.getElementById(block.id);
            if (element && (this.needsInput(block.type))) {
                const blockContent = element.querySelector('.block-content');
                const newContent = `
                    <div class="block-param">
                        <label>Variable:</label>
                        <input type="text" value="${block.variableName}" onchange="quantumBuilder.updateBlockParam('${block.id}', 'variableName', this.value)">
                    </div>
                    ${this.generateParamInputs(block)}
                `;
                blockContent.innerHTML = newContent;
            }
        });
    }

    configureBlock(blockId) {
        // Future implementation for advanced configuration modal
        console.log('Configure block:', blockId);
    }

    deleteBlock(blockId) {
        const blockElement = document.getElementById(blockId);
        if (blockElement) {
            blockElement.remove();
        }
        
        // Remove from cache
        this.cachedElements.delete(blockId);
        
        this.blocks = this.blocks.filter(b => b.id !== blockId);
        
        // Remove any connections involving this block
        this.connections = this.connections.filter(conn => 
            conn.source.blockId !== blockId && conn.target.blockId !== blockId
        );
        
        // Show drop zone if no blocks left
        if (this.blocks.length === 0) {
            this.workspace.innerHTML = `
                <div class="drop-zone">
                    <i class="fas fa-hand-paper"></i>
                    <p>Drag blocks here to build your quantum code</p>
                </div>
            `;
        }
        
        this.debouncedUpdate();
        this.debouncedDraw();
        this.refreshBlockInputs();
    }

    clearAllBlocks() {
        this.blocks = [];
        this.connections = [];
        this.blockCounter = 0;
        
        // Clear all caches
        this.clearElementCache();
        
        this.workspace.innerHTML = `
            <div class="drop-zone">
                <i class="fas fa-hand-paper"></i>
                <p>Drag blocks here to build your quantum code</p>
            </div>
        `;
        
        this.updateCode();
    }

    switchLanguage(language) {
        this.currentLanguage = language;
        
        // Update tab buttons
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.classList.toggle('active', btn.dataset.tab === language);
        });
        
        this.updateCode();
    }

    updateCode() {
        let code = '';
        
        if (this.currentLanguage === 'python') {
            code = this.generatePythonCode();
        } else if (this.currentLanguage === 'javascript') {
            code = this.generateJavaScriptCode();
        }
        
        this.codeOutput.textContent = code;
    }

    generatePythonCode() {
        if (this.blocks.length === 0) {
            return `# Quantum Random Number Generator
# Drag blocks to generate code automatically

from qrngtools import *
import binascii
import base64

# Your code will appear here...`;
        }

        let code = `# Generated Quantum Random Number Code
from qrngtools import get_random_bytes, get_random_uuid, get_random_string, get_random_bits
import random
import binascii
import base64

`;

        this.blocks.forEach(block => {
            switch (block.type) {
                case 'get_random_bytes':
                    code += `${block.variableName} = get_random_bytes(${block.params.length})\n`;
                    break;
                    
                case 'get_random_uuid':
                    code += `${block.variableName} = get_random_uuid()\n`;
                    break;
                    
                case 'get_random_string':
                    code += `${block.variableName} = get_random_string(${block.params.length}, '${block.params.charset}')\n`;
                    break;
                    
                case 'get_random_bits':
                    code += `${block.variableName} = get_random_bits(${block.params.length})\n`;
                    break;
                    
                case 'get_random_int':
                    code += `${block.variableName} = random.randint(${block.params.min}, ${block.params.max})\n`;
                    break;
                    
                case 'get_random_float':
                    code += `${block.variableName} = random.uniform(${block.params.min}, ${block.params.max})\n`;
                    break;
                    
                case 'get_random_choice':
                    const choices = block.params.options.split(',').map(s => s.trim()).filter(s => s);
                    code += `${block.variableName} = random.choice([${choices.map(c => `'${c}'`).join(', ')}])\n`;
                    break;
                    
                case 'to_hex':
                    if (block.params.input) {
                        code += `${block.variableName} = binascii.hexlify(${block.params.input}).decode()\n`;
                    }
                    break;
                    
                case 'to_base64':
                    if (block.params.input) {
                        code += `${block.variableName} = base64.b64encode(${block.params.input}).decode()\n`;
                    }
                    break;
                    
                case 'to_binary':
                    if (block.params.input) {
                        code += `${block.variableName} = bin(int.from_bytes(${block.params.input}, 'big'))\n`;
                    }
                    break;
                    
                case 'print':
                    if (block.params.input) {
                        code += `print('${block.params.message}', ${block.params.input})\n`;
                    }
                    break;
                    
                case 'save_file':
                    if (block.params.input && block.params.filename) {
                        code += `with open('${block.params.filename}', 'wb') as f:\n    f.write(${block.params.input})\n`;
                    }
                    break;
            }
        });

        return code;
    }

    generateJavaScriptCode() {
        if (this.blocks.length === 0) {
            return `// Quantum Random Number Generator
// Note: This is a Python-to-JavaScript simulation
// Real quantum randomness requires backend API calls

// Your code will appear here...`;
        }

        let code = `// Generated Quantum Random Number Code (JavaScript Simulation)
// Note: Real implementation would require API calls to quantum services

`;

        this.blocks.forEach(block => {
            switch (block.type) {
                case 'get_random_bytes':
                    code += `const ${block.variableName} = await getQuantumRandomBytes(${block.params.length});\n`;
                    break;
                    
                case 'get_random_uuid':
                    code += `const ${block.variableName} = await getQuantumRandomUUID();\n`;
                    break;
                    
                case 'get_random_string':
                    code += `const ${block.variableName} = await getQuantumRandomString(${block.params.length}, '${block.params.charset}');\n`;
                    break;
                    
                case 'get_random_bits':
                    code += `const ${block.variableName} = await getQuantumRandomBits(${block.params.length});\n`;
                    break;
                    
                case 'to_hex':
                    if (block.params.input) {
                        code += `const ${block.variableName} = Array.from(${block.params.input}).map(b => b.toString(16).padStart(2, '0')).join('');\n`;
                    }
                    break;
                    
                case 'to_base64':
                    if (block.params.input) {
                        code += `const ${block.variableName} = btoa(String.fromCharCode(...${block.params.input}));\n`;
                    }
                    break;
                    
                case 'print':
                    if (block.params.input) {
                        code += `console.log('${block.params.message}', ${block.params.input});\n`;
                    }
                    break;
                    
                case 'save_file':
                    if (block.params.input && block.params.filename) {
                        code += `downloadFile(${block.params.input}, '${block.params.filename}');\n`;
                    }
                    break;
            }
        });

        return code;
    }

    async executeCode() {
        this.executionOutput.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Executing code...';
        
        try {
            // Simulate code execution since we can't actually run qrngtools in browser
            await this.simulateExecution();
        } catch (error) {
            this.executionOutput.innerHTML = `<span style="color: var(--danger)">Error: ${error.message}</span>`;
        }
    }

    async simulateExecution() {
        let output = '';
        const variables = {};
        
        for (const block of this.blocks) {
            switch (block.type) {
                case 'get_random_bytes':
                    const bytes = new Uint8Array(block.params.length);
                    crypto.getRandomValues(bytes);
                    variables[block.variableName] = bytes;
                    output += `${block.variableName} = ${bytes.length} bytes generated\n`;
                    break;
                    
                case 'get_random_uuid':
                    const uuid = crypto.randomUUID();
                    variables[block.variableName] = uuid;
                    output += `${block.variableName} = ${uuid}\n`;
                    break;
                    
                case 'get_random_string':
                    const charset = this.getCharset(block.params.charset);
                    let str = '';
                    for (let i = 0; i < block.params.length; i++) {
                        str += charset[Math.floor(Math.random() * charset.length)];
                    }
                    variables[block.variableName] = str;
                    output += `${block.variableName} = ${str}\n`;
                    break;
                    
                case 'get_random_bits':
                    const bits = Array.from({length: block.params.length}, () => Math.floor(Math.random() * 2)).join('');
                    variables[block.variableName] = bits;
                    output += `${block.variableName} = ${bits.substring(0, 50)}${bits.length > 50 ? '...' : ''}\n`;
                    break;
                    
                case 'to_hex':
                    if (block.params.input && variables[block.params.input]) {
                        const input = variables[block.params.input];
                        if (input instanceof Uint8Array) {
                            const hex = Array.from(input).map(b => b.toString(16).padStart(2, '0')).join('');
                            variables[block.variableName] = hex;
                            output += `${block.variableName} = ${hex.substring(0, 50)}${hex.length > 50 ? '...' : ''}\n`;
                        }
                    }
                    break;
                    
                case 'to_base64':
                    if (block.params.input && variables[block.params.input]) {
                        const input = variables[block.params.input];
                        if (input instanceof Uint8Array) {
                            const b64 = btoa(String.fromCharCode(...input));
                            variables[block.variableName] = b64;
                            output += `${block.variableName} = ${b64.substring(0, 50)}${b64.length > 50 ? '...' : ''}\n`;
                        }
                    }
                    break;
                    
                case 'print':
                    if (block.params.input && variables[block.params.input]) {
                        const value = variables[block.params.input];
                        const displayValue = value instanceof Uint8Array ? 
                            `[${value.length} bytes]` : 
                            (typeof value === 'string' && value.length > 50 ? 
                                value.substring(0, 50) + '...' : value);
                        output += `${block.params.message} ${displayValue}\n`;
                    }
                    break;
                    
                case 'save_file':
                    if (block.params.input && variables[block.params.input] && block.params.filename) {
                        output += `File saved: ${block.params.filename}\n`;
                    }
                    break;
            }
            
            // Simulate processing delay
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        this.executionOutput.textContent = output || 'Code executed successfully (no output)';
    }

    getCharset(type) {
        const charsets = {
            'alphanumeric': 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
            'alphabetic': 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
            'numeric': '0123456789',
            'hexadecimal': '0123456789ABCDEF'
        };
        return charsets[type] || charsets.alphanumeric;
    }

    copyCode() {
        navigator.clipboard.writeText(this.codeOutput.textContent).then(() => {
            this.showNotification('Code copied to clipboard!');
        });
    }

    downloadCode() {
        const code = this.codeOutput.textContent;
        const extension = this.currentLanguage === 'python' ? 'py' : 'js';
        const filename = `quantum_random_code.${extension}`;
        
        const blob = new Blob([code], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
        
        this.showNotification(`Code downloaded as ${filename}`);
    }

    showNotification(message) {
        // Simple notification - could be enhanced with a proper toast system
        const notification = document.createElement('div');
        notification.style.cssText = `
            position: fixed;
            top: 20px;
            right: 20px;
            background: var(--success);
            color: white;
            padding: 1rem;
            border-radius: 6px;
            z-index: 10000;
            animation: slideIn 0.3s ease;
        `;
        notification.textContent = message;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    }

    closeModal() {
        document.getElementById('configModal').style.display = 'none';
    }

    saveBlockConfig() {
        // Implementation for saving block configuration
        this.closeModal();
    }

    // Enhanced Features Implementation
    
    updatePerformanceCounters() {
        document.getElementById('blockCount').textContent = this.blocks.length;
        document.getElementById('connectionCount').textContent = this.connections.length;
    }

    updateConnectionAnimations() {
        // Update animated connection lines
        this.connectionLines.querySelectorAll('.connection-line.data-flow').forEach(line => {
            // Add pulsing effect for active data flow
            if (Math.random() > 0.98) {
                line.style.strokeWidth = '4';
                setTimeout(() => line.style.strokeWidth = '3', 100);
            }
        });
    }

    toggleFabMenu() {
        const fabMenu = document.getElementById('fabMenu');
        const mainFab = document.getElementById('mainFab');
        
        fabMenu.classList.toggle('active');
        mainFab.style.transform = fabMenu.classList.contains('active') ? 'rotate(45deg)' : 'rotate(0deg)';
    }

    autoArrangeBlocks() {
        if (this.blocks.length === 0) return;
        
        this.showToast('Auto-arranging blocks...', 'info');
        
        // Simply rearrange vertically in current order
        this.rearrangeBlocksVertically();
        
        setTimeout(() => {
            this.debouncedDraw();
            this.showToast('Blocks arranged vertically', 'success');
        }, 500);
    }

    drawExecutionFlow() {
        this.debouncedDraw();
    }

    drawExecutionFlowImmediate() {
        // Remove existing flow indicators efficiently
        const existingFlow = this.workspace.querySelectorAll('.execution-flow-line, .execution-flow-arrow');
        existingFlow.forEach(el => el.remove());
        
        if (this.blocks.length < 2) return;
        
        // Sort blocks by order
        const sortedBlocks = this.blocks.slice().sort((a, b) => a.order - b.order);
        
        // Create flow elements in a document fragment for better performance
        const fragment = document.createDocumentFragment();
        
        // Draw flow line
        const firstBlock = sortedBlocks[0];
        const lastBlock = sortedBlocks[sortedBlocks.length - 1];
        
        const flowLine = document.createElement('div');
        flowLine.className = 'execution-flow-line';
        flowLine.style.top = `${firstBlock.y + 70}px`;
        flowLine.style.height = `${lastBlock.y - firstBlock.y}px`;
        fragment.appendChild(flowLine);
        
        // Draw arrows between blocks
        for (let i = 0; i < sortedBlocks.length - 1; i++) {
            const currentBlock = sortedBlocks[i];
            
            const arrow = document.createElement('div');
            arrow.className = 'execution-flow-arrow';
            arrow.style.top = `${currentBlock.y + 125}px`;
            fragment.appendChild(arrow);
        }
        
        this.workspace.appendChild(fragment);
    }

    zoomToFit() {
        if (this.blocks.length === 0) return;
        
        // Calculate bounding box of all blocks
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
        
        this.blocks.forEach(block => {
            minX = Math.min(minX, block.x);
            minY = Math.min(minY, block.y);
            maxX = Math.max(maxX, block.x + 220);
            maxY = Math.max(maxY, block.y + 120);
        });
        
        const width = maxX - minX;
        const height = maxY - minY;
        const workspaceRect = this.workspace.getBoundingClientRect();
        
        // Calculate zoom and offset
        const scaleX = (workspaceRect.width - 100) / width;
        const scaleY = (workspaceRect.height - 100) / height;
        const scale = Math.min(scaleX, scaleY, 1);
        
        // Apply zoom (simplified - in a real implementation you'd use CSS transforms)
        this.showToast(`Zoom to fit: ${Math.round(scale * 100)}%`, 'info');
    }

    async exportAsImage() {
        this.showToast('Exporting workspace as image...', 'info');
        
        try {
            const canvas = await html2canvas(this.workspace, {
                backgroundColor: '#1a1a2e',
                scale: 2,
                useCORS: true
            });
            
            // Download the image
            const link = document.createElement('a');
            link.download = 'quantum-workspace.png';
            link.href = canvas.toDataURL();
            link.click();
            
            this.showToast('Workspace exported successfully!', 'success');
        } catch (error) {
            this.showToast('Failed to export image', 'error');
            console.error('Export error:', error);
        }
    }

    shareCode() {
        const shareData = {
            blocks: this.blocks,
            connections: this.connections,
            timestamp: Date.now()
        };
        
        const shareUrl = `${window.location.origin}${window.location.pathname}?shared=${btoa(JSON.stringify(shareData))}`;
        
        navigator.clipboard.writeText(shareUrl).then(() => {
            this.showToast('Share link copied to clipboard!', 'success');
        }).catch(() => {
            this.showToast('Failed to copy share link', 'error');
        });
    }

    showBlockSearch() {
        const searchModal = document.getElementById('blockSearch');
        const searchInput = document.getElementById('searchInput');
        
        searchModal.style.display = 'block';
        searchInput.focus();
        
        // Populate search results
        this.updateSearchResults('');
        
        searchInput.oninput = (e) => {
            this.updateSearchResults(e.target.value);
        };
    }

    hideBlockSearch() {
        document.getElementById('blockSearch').style.display = 'none';
    }

    updateSearchResults(query) {
        const resultsContainer = document.getElementById('searchResults');
        const allBlocks = [
            { type: 'get_random_bytes', name: 'Random Bytes', icon: 'fas fa-dice' },
            { type: 'get_random_uuid', name: 'Random UUID', icon: 'fas fa-fingerprint' },
            { type: 'get_random_string', name: 'Random String', icon: 'fas fa-font' },
            { type: 'get_random_bits', name: 'Random Bits', icon: 'fas fa-binary' },
            { type: 'to_hex', name: 'To Hex', icon: 'fas fa-hashtag' },
            { type: 'to_base64', name: 'To Base64', icon: 'fas fa-code' },
            { type: 'print', name: 'Print Output', icon: 'fas fa-print' },
            { type: 'save_file', name: 'Save to File', icon: 'fas fa-save' }
        ];
        
        const filtered = allBlocks.filter(block => 
            block.name.toLowerCase().includes(query.toLowerCase()) ||
            block.type.toLowerCase().includes(query.toLowerCase())
        );
        
        resultsContainer.innerHTML = filtered.map(block => `
            <div class="search-result" onclick="quantumBuilder.createBlockFromSearch('${block.type}')">
                <i class="${block.icon}"></i>
                <span>${block.name}</span>
            </div>
        `).join('');
    }

    createBlockFromSearch(type) {
        this.hideBlockSearch();
        
        // Create block at center of workspace
        const workspaceRect = this.workspace.getBoundingClientRect();
        const x = workspaceRect.width / 2 - 110;
        const y = workspaceRect.height / 2 - 60;
        
        this.createBlock(type, x, y);
    }

    startSelection(event) {
        this.isSelecting = true;
        const rect = this.workspace.getBoundingClientRect();
        const startX = event.clientX - rect.left;
        const startY = event.clientY - rect.top;
        
        this.selectionBox = document.createElement('div');
        this.selectionBox.className = 'selection-box';
        this.selectionBox.style.left = `${startX}px`;
        this.selectionBox.style.top = `${startY}px`;
        this.workspace.appendChild(this.selectionBox);
        
        const onMouseMove = (e) => {
            if (!this.isSelecting) return;
            
            const currentX = e.clientX - rect.left;
            const currentY = e.clientY - rect.top;
            
            const left = Math.min(startX, currentX);
            const top = Math.min(startY, currentY);
            const width = Math.abs(currentX - startX);
            const height = Math.abs(currentY - startY);
            
            this.selectionBox.style.left = `${left}px`;
            this.selectionBox.style.top = `${top}px`;
            this.selectionBox.style.width = `${width}px`;
            this.selectionBox.style.height = `${height}px`;
        };
        
        const onMouseUp = () => {
            this.isSelecting = false;
            this.finishSelection();
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
        };
        
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
    }

    finishSelection() {
        if (!this.selectionBox) return;
        
        const selectionRect = this.selectionBox.getBoundingClientRect();
        const workspaceRect = this.workspace.getBoundingClientRect();
        
        // Find blocks within selection
        this.blocks.forEach(block => {
            const blockElement = document.getElementById(block.id);
            if (blockElement) {
                const blockRect = blockElement.getBoundingClientRect();
                
                const isInSelection = (
                    blockRect.left >= selectionRect.left &&
                    blockRect.right <= selectionRect.right &&
                    blockRect.top >= selectionRect.top &&
                    blockRect.bottom <= selectionRect.bottom
                );
                
                if (isInSelection) {
                    this.selectedBlocks.add(block.id);
                    blockElement.classList.add('selected');
                }
            }
        });
        
        this.selectionBox.remove();
        this.selectionBox = null;
    }

    clearSelection() {
        this.selectedBlocks.clear();
        document.querySelectorAll('.workspace-block.selected').forEach(block => {
            block.classList.remove('selected');
        });
    }

    selectAllBlocks() {
        this.clearSelection();
        this.blocks.forEach(block => {
            this.selectedBlocks.add(block.id);
            document.getElementById(block.id)?.classList.add('selected');
        });
        this.showToast(`${this.blocks.length} blocks selected`, 'info');
    }

    deleteSelectedBlocks() {
        if (this.selectedBlocks.size === 0) return;
        
        const count = this.selectedBlocks.size;
        
        // Delete blocks
        this.selectedBlocks.forEach(blockId => {
            this.deleteBlock(blockId);
        });
        
        this.clearSelection();
        this.showToast(`${count} blocks deleted`, 'info');
    }

    copySelectedBlocks() {
        if (this.selectedBlocks.size === 0) return;
        
        this.clipboardData = {
            blocks: this.blocks.filter(block => this.selectedBlocks.has(block.id)),
            timestamp: Date.now()
        };
        
        this.showToast(`${this.selectedBlocks.size} blocks copied`, 'info');
    }

    pasteBlocks() {
        if (!this.clipboardData) return;
        
        const offset = 50;
        
        this.clearSelection();
        
        this.clipboardData.blocks.forEach(originalBlock => {
            this.blockCounter++;
            const newBlock = {
                ...originalBlock,
                id: `block_${this.blockCounter}`,
                x: originalBlock.x + offset,
                y: originalBlock.y + offset,
                variableName: this.generateVariableName(originalBlock.type)
            };
            
            const blockElement = this.createBlockElement(newBlock);
            this.workspace.appendChild(blockElement);
            this.blocks.push(newBlock);
            
            this.selectedBlocks.add(newBlock.id);
            blockElement.classList.add('selected', 'new');
            setTimeout(() => blockElement.classList.remove('new'), 600);
        });
        
        this.updateCode();
        this.updatePerformanceCounters();
        this.showToast(`${this.clipboardData.blocks.length} blocks pasted`, 'success');
    }

    toggleGrid() {
        this.showGrid = !this.showGrid;
        this.workspace.classList.toggle('grid-mode', this.showGrid);
        this.showToast(`Grid ${this.showGrid ? 'enabled' : 'disabled'}`, 'info');
    }

    toggleSnapping() {
        this.snapEnabled = !this.snapEnabled;
        this.showToast(`Snapping ${this.snapEnabled ? 'enabled' : 'disabled'}`, 'info');
    }

    showContextMenu(x, y) {
        // Remove existing context menu
        this.hideContextMenu();
        
        const contextMenu = document.createElement('div');
        contextMenu.className = 'context-menu';
        contextMenu.style.left = `${x}px`;
        contextMenu.style.top = `${y}px`;
        
        contextMenu.innerHTML = `
            <div class="context-menu-item" onclick="quantumBuilder.pasteBlocks()">
                <i class="fas fa-paste"></i>
                <span>Paste</span>
            </div>
            <div class="context-menu-item" onclick="quantumBuilder.selectAllBlocks()">
                <i class="fas fa-select-all"></i>
                <span>Select All</span>
            </div>
            <div class="context-menu-separator"></div>
            <div class="context-menu-item" onclick="quantumBuilder.toggleGrid()">
                <i class="fas fa-grid-3x3"></i>
                <span>Toggle Grid</span>
            </div>
            <div class="context-menu-item" onclick="quantumBuilder.autoArrangeBlocks()">
                <i class="fas fa-object-group"></i>
                <span>Auto Arrange</span>
            </div>
        `;
        
        document.body.appendChild(contextMenu);
        
        // Remove on click outside
        setTimeout(() => {
            document.addEventListener('click', this.hideContextMenu.bind(this), { once: true });
        }, 10);
    }

    hideContextMenu() {
        document.querySelectorAll('.context-menu').forEach(menu => menu.remove());
    }

    showToast(message, type = 'info') {
        const toastContainer = document.querySelector('.toast-container') || this.createToastContainer();
        
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        
        const icon = {
            success: 'fas fa-check-circle',
            error: 'fas fa-exclamation-circle',
            warning: 'fas fa-exclamation-triangle',
            info: 'fas fa-info-circle'
        }[type] || 'fas fa-info-circle';
        
        toast.innerHTML = `
            <i class="${icon}"></i>
            <span>${message}</span>
        `;
        
        toastContainer.appendChild(toast);
        
        // Auto remove after 3 seconds
        setTimeout(() => {
            toast.remove();
        }, 3000);
    }

    createToastContainer() {
        const container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
        return container;
    }
}

// Initialize the application
const quantumBuilder = new QuantumCodeBuilder();

// Make it globally available for onclick handlers
window.quantumBuilder = quantumBuilder;
