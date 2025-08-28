// Quantum Random Number Generator - Visual Code Builder
class QuantumCodeBuilder {
    constructor() {
        this.blocks = [];
        this.connections = [];
        this.blockCounter = 0;
        this.currentLanguage = 'python';
        this.draggingBlock = null;
        this.workspace = document.getElementById('workspace');
        this.codeOutput = document.getElementById('generatedCode');
        this.executionOutput = document.getElementById('executionOutput');
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.setupDragAndDrop();
        this.updateCode();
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
    }

    setupDragAndDrop() {
        // Make function blocks draggable
        document.querySelectorAll('.function-block').forEach(block => {
            block.addEventListener('dragstart', (e) => {
                this.draggingBlock = {
                    type: e.target.dataset.type,
                    element: e.target
                };
                e.dataTransfer.effectAllowed = 'copy';
            });
        });

        // Workspace drop handling
        this.workspace.addEventListener('dragover', (e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
            document.querySelector('.drop-zone')?.classList.add('drag-over');
        });

        this.workspace.addEventListener('dragleave', (e) => {
            if (!this.workspace.contains(e.relatedTarget)) {
                document.querySelector('.drop-zone')?.classList.remove('drag-over');
            }
        });

        this.workspace.addEventListener('drop', (e) => {
            e.preventDefault();
            document.querySelector('.drop-zone')?.classList.remove('drag-over');
            
            if (this.draggingBlock) {
                const rect = this.workspace.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                
                this.createBlock(this.draggingBlock.type, x, y);
                this.draggingBlock = null;
            }
        });
    }

    createBlock(type, x, y) {
        this.blockCounter++;
        const blockId = `block_${this.blockCounter}`;
        
        const blockData = {
            id: blockId,
            type: type,
            x: x,
            y: y,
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

        this.blocks.push(blockData);
        this.updateCode();
        
        return blockElement;
    }

    createBlockElement(blockData) {
        const block = document.createElement('div');
        block.className = 'workspace-block';
        block.id = blockData.id;
        block.style.left = `${blockData.x}px`;
        block.style.top = `${blockData.y}px`;

        const config = this.getBlockConfig(blockData.type);
        
        block.innerHTML = `
            <div class="block-header">
                <div class="block-title">
                    <i class="${config.icon}"></i>
                    <span>${config.name}</span>
                </div>
                <div class="block-actions">
                    <button class="block-btn" onclick="quantumBuilder.configureBlock('${blockData.id}')">
                        <i class="fas fa-cog"></i>
                    </button>
                    <button class="block-btn" onclick="quantumBuilder.deleteBlock('${blockData.id}')">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
            <div class="block-content">
                <div class="block-param">
                    <label>Variable:</label>
                    <input type="text" value="${blockData.variableName}" onchange="quantumBuilder.updateBlockParam('${blockData.id}', 'variableName', this.value)">
                </div>
                ${this.generateParamInputs(blockData)}
            </div>
            ${this.needsInput(blockData.type) ? '<div class="connection-point input"></div>' : ''}
            ${this.hasOutput(blockData.type) ? '<div class="connection-point output"></div>' : ''}
        `;

        // Make block draggable within workspace
        this.makeBlockDraggable(block);
        
        return block;
    }

    makeBlockDraggable(block) {
        let isDragging = false;
        let startX, startY, startLeft, startTop;

        block.addEventListener('mousedown', (e) => {
            if (e.target.closest('.block-btn') || e.target.closest('input') || e.target.closest('select')) {
                return;
            }
            
            isDragging = true;
            startX = e.clientX;
            startY = e.clientY;
            startLeft = parseInt(block.style.left);
            startTop = parseInt(block.style.top);
            
            block.classList.add('selected');
            
            document.addEventListener('mousemove', onMouseMove);
            document.addEventListener('mouseup', onMouseUp);
        });

        const onMouseMove = (e) => {
            if (!isDragging) return;
            
            const deltaX = e.clientX - startX;
            const deltaY = e.clientY - startY;
            
            block.style.left = `${startLeft + deltaX}px`;
            block.style.top = `${startTop + deltaY}px`;
            
            // Update block data
            const blockData = this.blocks.find(b => b.id === block.id);
            if (blockData) {
                blockData.x = startLeft + deltaX;
                blockData.y = startTop + deltaY;
            }
        };

        const onMouseUp = () => {
            isDragging = false;
            block.classList.remove('selected');
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
        };
    }

    getBlockConfig(type) {
        const configs = {
            'get_random_bytes': { name: 'Random Bytes', icon: 'fas fa-dice' },
            'get_random_uuid': { name: 'Random UUID', icon: 'fas fa-fingerprint' },
            'get_random_string': { name: 'Random String', icon: 'fas fa-font' },
            'get_random_bits': { name: 'Random Bits', icon: 'fas fa-binary' },
            'to_hex': { name: 'To Hex', icon: 'fas fa-hashtag' },
            'to_base64': { name: 'To Base64', icon: 'fas fa-code' },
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
            'to_hex': { input: '' },
            'to_base64': { input: '' },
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
            'to_hex': `hex_value_${this.blockCounter}`,
            'to_base64': `b64_value_${this.blockCounter}`,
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
        }

        return html;
    }

    getAvailableVariables(currentBlockId) {
        return this.blocks
            .filter(block => block.id !== currentBlockId && block.variableName && this.hasOutput(block.type))
            .map(block => block.variableName);
    }

    needsInput(type) {
        return ['to_hex', 'to_base64', 'print', 'save_file'].includes(type);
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
        
        this.blocks = this.blocks.filter(b => b.id !== blockId);
        
        // Show drop zone if no blocks left
        if (this.blocks.length === 0) {
            this.workspace.innerHTML = `
                <div class="drop-zone">
                    <i class="fas fa-hand-paper"></i>
                    <p>Drag blocks here to build your quantum code</p>
                </div>
            `;
        }
        
        this.updateCode();
        this.refreshBlockInputs();
    }

    clearAllBlocks() {
        this.blocks = [];
        this.connections = [];
        this.blockCounter = 0;
        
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
}

// Initialize the application
const quantumBuilder = new QuantumCodeBuilder();

// Make it globally available for onclick handlers
window.quantumBuilder = quantumBuilder;
