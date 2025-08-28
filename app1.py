import streamlit as st
import json
from qrngtools import get_random_bytes, get_random_uuid, get_random_string, get_random_bits
import binascii

# Set page config
st.set_page_config(page_title="QRNG Code Generator", page_icon="🔬", layout="wide")

# Custom CSS - Dark Mode
st.markdown("""
<style>
@import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&family=Inter:wght@400;600;700&display=swap');

/* Dark theme for Streamlit */
.stApp {
    background-color: #0E1117;
    color: #FAFAFA;
}

.main-header {
    font-family: 'Inter', sans-serif;
    font-size: 2.5em;
    font-weight: 700;
    color: #FAFAFA;
    text-align: center;
    margin-bottom: 0.5em;
    text-shadow: 0 0 10px rgba(138, 43, 226, 0.5);
}

.block-container {
    background: #1E2329;
    border: 2px solid #30363D;
    border-radius: 12px;
    padding: 1.5em;
    margin: 1em 0;
    transition: all 0.3s ease;
}

.block-container:hover {
    border-color: #7C3AED;
    box-shadow: 0 4px 12px rgba(124, 58, 237, 0.25);
}

.block-header {
    font-family: 'Inter', sans-serif;
    font-weight: 600;
    color: #FAFAFA;
    font-size: 1.2em;
    margin-bottom: 0.5em;
}

.code-output {
    background: #0D1117;
    color: #F0F6FC;
    font-family: 'JetBrains Mono', monospace;
    border-radius: 8px;
    padding: 1.5em;
    font-size: 0.9em;
    line-height: 1.6;
    overflow-x: auto;
    border: 1px solid #30363D;
}

.function-block {
    background: linear-gradient(135deg, #7C3AED 0%, #3B82F6 100%);
    color: white;
    border-radius: 8px;
    padding: 1em;
    margin: 0.5em 0;
    cursor: pointer;
    transition: transform 0.2s;
    box-shadow: 0 2px 8px rgba(124, 58, 237, 0.3);
}

.function-block:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 12px rgba(124, 58, 237, 0.4);
}

.parameter-input {
    margin: 0.5em 0;
}

.generated-code {
    border-left: 4px solid #7C3AED;
    background: #1E2329;
    padding: 1em;
    margin: 1em 0;
    border-radius: 0 8px 8px 0;
}

/* Streamlit specific dark theme overrides */
.stSelectbox > div > div {
    background-color: #1E2329;
    color: #FAFAFA;
}

.stTextInput > div > div > input {
    background-color: #1E2329;
    color: #FAFAFA;
    border-color: #30363D;
}

.stNumberInput > div > div > input {
    background-color: #1E2329;
    color: #FAFAFA;
    border-color: #30363D;
}

.stButton > button {
    background: linear-gradient(135deg, #7C3AED 0%, #3B82F6 100%);
    color: white;
    border: none;
    border-radius: 8px;
    font-weight: 600;
    transition: all 0.3s ease;
}

.stButton > button:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 12px rgba(124, 58, 237, 0.4);
}

.stExpander {
    background-color: #1E2329;
    border: 1px solid #30363D;
    border-radius: 8px;
}

.stExpander > div > div {
    background-color: #1E2329;
}

/* Code block styling */
.stCode {
    background-color: #0D1117 !important;
    border: 1px solid #30363D !important;
}

/* Headers */
h1, h2, h3 {
    color: #FAFAFA !important;
}

/* Divider */
hr {
    border-color: #30363D;
}
</style>
""", unsafe_allow_html=True)

# Initialize session state
if 'blocks' not in st.session_state:
    st.session_state.blocks = []
if 'block_counter' not in st.session_state:
    st.session_state.block_counter = 0

# Header
st.markdown('<div class="main-header">🔬 Quantum Random Number Generator - Visual Code Builder</div>', unsafe_allow_html=True)
st.markdown("**Build quantum random number generation code visually with drag-and-drop blocks!**")

# Layout
col1, col2 = st.columns([1, 1])

with col1:
    st.header("🧩 Function Blocks")
    
    # Function palette
    st.subheader("Available Functions")
    
    # get_random_bytes block
    if st.button("🔢 get_random_bytes", key="add_bytes", help="Generate random bytes"):
        st.session_state.block_counter += 1
        new_block = {
            'id': st.session_state.block_counter,
            'type': 'get_random_bytes',
            'params': {'length': 32},
            'variable_name': f'random_bytes_{st.session_state.block_counter}'
        }
        st.session_state.blocks.append(new_block)
    
    # get_random_uuid block
    if st.button("🆔 get_random_uuid", key="add_uuid", help="Generate random UUID"):
        st.session_state.block_counter += 1
        new_block = {
            'id': st.session_state.block_counter,
            'type': 'get_random_uuid',
            'params': {},
            'variable_name': f'random_uuid_{st.session_state.block_counter}'
        }
        st.session_state.blocks.append(new_block)
    
    # get_random_string block
    if st.button("📝 get_random_string", key="add_string", help="Generate random string"):
        st.session_state.block_counter += 1
        new_block = {
            'id': st.session_state.block_counter,
            'type': 'get_random_string',
            'params': {'length': 16, 'charset': 'alphanumeric'},
            'variable_name': f'random_string_{st.session_state.block_counter}'
        }
        st.session_state.blocks.append(new_block)
    
    # get_random_bits block
    if st.button("⚡ get_random_bits", key="add_bits", help="Generate random bits"):
        st.session_state.block_counter += 1
        new_block = {
            'id': st.session_state.block_counter,
            'type': 'get_random_bits',
            'params': {'length': 256},
            'variable_name': f'random_bits_{st.session_state.block_counter}'
        }
        st.session_state.blocks.append(new_block)
    
    # Convert to hex block
    if st.button("🔄 Convert to Hex", key="add_hex", help="Convert bytes to hexadecimal"):
        st.session_state.block_counter += 1
        new_block = {
            'id': st.session_state.block_counter,
            'type': 'to_hex',
            'params': {'input_var': ''},
            'variable_name': f'hex_value_{st.session_state.block_counter}'
        }
        st.session_state.blocks.append(new_block)
    
    # Print block
    if st.button("🖨️ Print Output", key="add_print", help="Print variable to console"):
        st.session_state.block_counter += 1
        new_block = {
            'id': st.session_state.block_counter,
            'type': 'print',
            'params': {'input_var': '', 'message': 'Result:'},
            'variable_name': ''
        }
        st.session_state.blocks.append(new_block)
    
    st.divider()
    
    # Block editor
    st.subheader("🔧 Block Configuration")
    
    for i, block in enumerate(st.session_state.blocks):
        with st.expander(f"Block {block['id']}: {block['type']}", expanded=False):
            
            # Variable name
            if block['type'] != 'print':
                new_var_name = st.text_input(
                    "Variable name:", 
                    value=block['variable_name'], 
                    key=f"var_{block['id']}"
                )
                st.session_state.blocks[i]['variable_name'] = new_var_name
            
            # Parameters based on block type
            if block['type'] == 'get_random_bytes':
                length = st.number_input(
                    "Length (bytes):", 
                    min_value=1, 
                    max_value=1024, 
                    value=block['params']['length'], 
                    key=f"length_{block['id']}"
                )
                st.session_state.blocks[i]['params']['length'] = length
                
            elif block['type'] == 'get_random_string':
                length = st.number_input(
                    "Length:", 
                    min_value=1, 
                    max_value=1000, 
                    value=block['params']['length'], 
                    key=f"str_length_{block['id']}"
                )
                charset = st.selectbox(
                    "Character set:", 
                    ['alphanumeric', 'alphabetic', 'numeric', 'hexadecimal'],
                    index=['alphanumeric', 'alphabetic', 'numeric', 'hexadecimal'].index(block['params']['charset']),
                    key=f"charset_{block['id']}"
                )
                st.session_state.blocks[i]['params']['length'] = length
                st.session_state.blocks[i]['params']['charset'] = charset
                
            elif block['type'] == 'get_random_bits':
                length = st.number_input(
                    "Number of bits:", 
                    min_value=1, 
                    max_value=10000, 
                    value=block['params']['length'], 
                    key=f"bits_length_{block['id']}"
                )
                st.session_state.blocks[i]['params']['length'] = length
                
            elif block['type'] == 'to_hex':
                # Get available variables
                available_vars = [b['variable_name'] for b in st.session_state.blocks if b['type'] in ['get_random_bytes'] and b['variable_name']]
                if available_vars:
                    input_var = st.selectbox(
                        "Input variable:", 
                        available_vars,
                        index=available_vars.index(block['params']['input_var']) if block['params']['input_var'] in available_vars else 0,
                        key=f"input_var_{block['id']}"
                    )
                    st.session_state.blocks[i]['params']['input_var'] = input_var
                else:
                    st.warning("No byte variables available. Add a get_random_bytes block first.")
                    
            elif block['type'] == 'print':
                # Get all available variables
                available_vars = [b['variable_name'] for b in st.session_state.blocks if b['variable_name'] and b['type'] != 'print']
                if available_vars:
                    input_var = st.selectbox(
                        "Variable to print:", 
                        available_vars,
                        index=available_vars.index(block['params']['input_var']) if block['params']['input_var'] in available_vars else 0,
                        key=f"print_var_{block['id']}"
                    )
                    st.session_state.blocks[i]['params']['input_var'] = input_var
                else:
                    st.warning("No variables available to print.")
                    
                message = st.text_input(
                    "Message:", 
                    value=block['params']['message'], 
                    key=f"message_{block['id']}"
                )
                st.session_state.blocks[i]['params']['message'] = message
            
            # Move and delete buttons
            col_up, col_down, col_del = st.columns(3)
            with col_up:
                if st.button("⬆️", key=f"up_{block['id']}", help="Move up"):
                    if i > 0:
                        st.session_state.blocks[i], st.session_state.blocks[i-1] = st.session_state.blocks[i-1], st.session_state.blocks[i]
                        st.rerun()
            with col_down:
                if st.button("⬇️", key=f"down_{block['id']}", help="Move down"):
                    if i < len(st.session_state.blocks) - 1:
                        st.session_state.blocks[i], st.session_state.blocks[i+1] = st.session_state.blocks[i+1], st.session_state.blocks[i]
                        st.rerun()
            with col_del:
                if st.button("🗑️", key=f"del_{block['id']}", help="Delete block"):
                    st.session_state.blocks.pop(i)
                    st.rerun()

with col2:
    st.header("📝 Generated Code")
    
    # Generate code
    def generate_code():
        code_lines = ["# Generated Quantum Random Number Code", "from qrngtools import get_random_bytes, get_random_uuid, get_random_string, get_random_bits", "import binascii", ""]
        
        for block in st.session_state.blocks:
            if block['type'] == 'get_random_bytes':
                code_lines.append(f"{block['variable_name']} = get_random_bytes({block['params']['length']})")
                
            elif block['type'] == 'get_random_uuid':
                code_lines.append(f"{block['variable_name']} = get_random_uuid()")
                
            elif block['type'] == 'get_random_string':
                code_lines.append(f"{block['variable_name']} = get_random_string({block['params']['length']}, '{block['params']['charset']}')")
                
            elif block['type'] == 'get_random_bits':
                code_lines.append(f"{block['variable_name']} = get_random_bits({block['params']['length']})")
                
            elif block['type'] == 'to_hex':
                if block['params']['input_var']:
                    code_lines.append(f"{block['variable_name']} = binascii.hexlify({block['params']['input_var']}).decode()")
                    
            elif block['type'] == 'print':
                if block['params']['input_var']:
                    code_lines.append(f"print('{block['params']['message']}', {block['params']['input_var']})")
        
        return "\n".join(code_lines)
    
    generated_code = generate_code()
    
    # Display generated code
    st.code(generated_code, language='python')
    
    # Download button
    st.download_button(
        label="📥 Download Code",
        data=generated_code,
        file_name="quantum_random_code.py",
        mime="text/plain"
    )
    
    # Live execution
    st.subheader("🚀 Live Execution")
    
    if st.button("▶️ Run Code", key="run_code"):
        if st.session_state.blocks:
            try:
                with st.expander("Execution Output", expanded=True):
                    # Execute the generated code
                    exec_globals = {
                        'get_random_bytes': get_random_bytes,
                        'get_random_uuid': get_random_uuid, 
                        'get_random_string': get_random_string,
                        'get_random_bits': get_random_bits,
                        'binascii': binascii
                    }
                    
                    # Capture print outputs
                    import io
                    import sys
                    
                    old_stdout = sys.stdout
                    sys.stdout = captured_output = io.StringIO()
                    
                    try:
                        exec(generated_code, exec_globals)
                        output = captured_output.getvalue()
                        if output:
                            st.text(output)
                        else:
                            st.success("Code executed successfully (no output)")
                            
                        # Show variable values
                        st.subheader("Variable Values:")
                        for block in st.session_state.blocks:
                            if block['variable_name'] and block['variable_name'] in exec_globals:
                                value = exec_globals[block['variable_name']]
                                if isinstance(value, bytes):
                                    st.code(f"{block['variable_name']} = {value} (hex: {binascii.hexlify(value).decode()})")
                                else:
                                    st.code(f"{block['variable_name']} = {value}")
                                    
                    finally:
                        sys.stdout = old_stdout
                        
            except Exception as e:
                st.error(f"Execution error: {str(e)}")
        else:
            st.warning("Add some blocks first!")
    
    # Clear all blocks
    if st.button("🧹 Clear All Blocks", key="clear_all"):
        st.session_state.blocks = []
        st.session_state.block_counter = 0
        st.rerun()

# Footer
st.divider()
st.markdown("**🔬 Quantum Random Number Generator Code Builder** - Drag, drop, and generate quantum random code visually!")
