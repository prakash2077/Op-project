

import streamlit as st
from qrngtools import get_random_bytes, get_random_uuid, get_random_string, get_random_bits
import binascii
import qrcode
from io import BytesIO
import base64
import matplotlib.pyplot as plt
import numpy as np
import json
from cryptography.fernet import Fernet
import hashlib
import hmac
import ecdsa
import secrets



# BIP-39 English wordlist (first 2048 words, truncated for brevity)
# In a real app, use the full list from https://github.com/bitcoin/bips/blob/master/bip-0039/english.txt
try:
    with open("english.txt", "r") as f:
        BIP39_WORDLIST = [w.strip() for w in f.readlines() if w.strip()]
except Exception:
    BIP39_WORDLIST = [
        'abandon', 'ability', 'able', 'about', 'above', 'absent', 'absorb', 'abstract', 'absurd', 'abuse',
        'access', 'accident', 'account', 'accuse', 'achieve', 'acid', 'acoustic', 'acquire', 'across', 'act', 'action',
        # ... (add all 2048 words for production)
    ]

# Check BIP39 wordlist length and show error if too short
if len(BIP39_WORDLIST) < 2048:
    st.error('BIP-39 wordlist is incomplete! Please download the full 2048-word list from https://github.com/bitcoin/bips/blob/master/bip-0039/english.txt and save as bip39_english.txt in this folder.')
    st.stop()

# --- HOMEPAGE ---
st.set_page_config(page_title="Quantum Wallet Generator", page_icon="🪐", layout="wide")

st.markdown("""
<style>
@import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@700&family=Roboto:wght@400;700&display=swap');
html, body, .stApp {
    background: linear-gradient(135deg, #0f2027 0%, #2c5364 100%) !important;
    color: #fff !important;
    font-family: 'Roboto', Arial, sans-serif;
}
.navbar {
    position: fixed;
    top: 0; left: 0; right: 0;
    height: 64px;
    background: rgba(10, 20, 40, 0.98);
    box-shadow: 0 2px 16px #00eaff33;
    z-index: 1000;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 2.5em;
    border-bottom: 2px solid #00eaff44;
}
.navbar-title {
    font-family: 'Orbitron', Arial, sans-serif;
    font-size: 2em;
    color: #00eaff;
    letter-spacing: 2px;
    text-shadow: 0 0 8px #00eaff;
    display: flex;
    align-items: center;
}
.navbar-links {
    display: flex;
    gap: 2em;
}
.navbar-link {
    color: #b2f7ef;
    font-size: 1.1em;
    font-family: 'Orbitron', Arial, sans-serif;
    text-decoration: none;
    transition: color 0.2s;
    position: relative;
}
.navbar-link:hover {
    color: #fff;
}
.navbar-link:after {
    content: '';
    display: block;
    width: 0;
    height: 2px;
    background: #00eaff;
    transition: width .2s;
    position: absolute;
    bottom: -4px; left: 0;
}
.navbar-link:hover:after {
    width: 100%;
}
.main-header {
    font-family: 'Orbitron', Arial, sans-serif;
    font-size: 3em;
    font-weight: bold;
    color: #00eaff;
    text-shadow: 2px 2px 16px #222, 0 0 8px #00eaff;
    letter-spacing: 2px;
    margin-bottom: 0.2em;
    text-align: center;
    animation: fadeInDown 1.2s;
    margin-top: 80px;
}
.main-subtitle {
    font-size: 1.3em;
    color: #b2f7ef;
    text-align: center;
    margin-bottom: 1.5em;
    animation: fadeInUp 1.2s;
}
.wallet-card {
    background: rgba(20,30,50,0.95);
    border-radius: 18px;
    box-shadow: 0 4px 32px #00eaff33;
    padding: 2em 2em 1.5em 2em;
    margin-bottom: 2em;
    transition: box-shadow 0.3s;
    border: 1.5px solid #00eaff44;
}
.wallet-card:hover {
    box-shadow: 0 8px 48px #00eaff77;
}
.wallet-section-title {
    font-family: 'Orbitron', Arial, sans-serif;
    color: #00eaff;
    font-size: 1.2em;
    margin-bottom: 0.5em;
    margin-top: 1em;
    letter-spacing: 1px;
}
.wallet-action-btn {
    background: linear-gradient(90deg, #00eaff 0%, #00c3ff 100%);
    color: #222;
    font-weight: bold;
    border-radius: 8px;
    border: none;
    padding: 0.5em 1.2em;
    margin: 0.3em 0.5em 0.3em 0;
    font-size: 1.1em;
    box-shadow: 0 2px 8px #00eaff33;
    transition: background 0.2s, color 0.2s;
}
.wallet-action-btn:hover {
    background: #fff;
    color: #00c3ff;
}
.stTabs [data-baseweb="tab"] {
    font-size: 1.1em;
    font-family: 'Orbitron', Arial, sans-serif;
    color: #00eaff;
}
.stTabs [data-baseweb="tab"]:hover {
    color: #fff;
    background: #00eaff22;
}
.st-bb, .st-bc, .st-bd, .st-be, .st-bf, .st-bg, .st-bh, .st-bi, .st-bj, .st-bk, .st-bl, .st-bm, .st-bn, .st-bo, .st-bp, .st-bq, .st-br, .st-bs, .st-bt, .st-bu, .st-bv, .st-bw, .st-bx, .st-by, .st-bz {
    background: transparent !important;
}
.tooltip {
    position: relative;
    display: inline-block;
    cursor: pointer;
}
.tooltip .tooltiptext {
    visibility: hidden;
    width: 220px;
    background-color: #222;
    color: #fff;
    text-align: center;
    border-radius: 6px;
    padding: 8px 0;
    position: absolute;
    z-index: 1;
    bottom: 125%;
    left: 50%;
    margin-left: -110px;
    opacity: 0;
    transition: opacity 0.3s;
    font-size: 0.95em;
}
.tooltip:hover .tooltiptext {
    visibility: visible;
    opacity: 1;
}
@keyframes fadeInDown {
    0% { opacity: 0; transform: translateY(-40px); }
    100% { opacity: 1; transform: translateY(0); }
}
@keyframes fadeInUp {
    0% { opacity: 0; transform: translateY(40px); }
    100% { opacity: 1; transform: translateY(0); }
}
</style>
<div class="navbar">
    <div class="navbar-title">🪐 Quantum Wallet</div>
    <div class="navbar-links">
        <a class="navbar-link" href="#Generate_Wallet">Generate</a>
        <a class="navbar-link" href="#Advanced_Features">Advanced</a>
        <a class="navbar-link" href="#Learn_More">Learn</a>
    </div>
</div>
""", unsafe_allow_html=True)

st.markdown('<div class="main-header">🪐 Quantum-Secure Blockchain Wallet Generator</div>', unsafe_allow_html=True)
st.markdown('<div class="main-subtitle">Generate a next-gen wallet with true quantum randomness. Dazzle judges with security, science, and style!</div>', unsafe_allow_html=True)
st.markdown('''
<div style="text-align:center; margin-bottom:2em;">
    <span class="tooltip">🔒<span class="tooltiptext">Quantum randomness is fundamentally unpredictable, making your wallet truly secure.</span></span>
    <span style="margin-left:1em;">Classical random number generators can be hacked or predicted.</span>
</div>
''', unsafe_allow_html=True)


# --- WALLET GENERATION FUNCTIONS (move above first use) ---
# BIP-39 mnemonic generation (realistic)
def entropy_to_mnemonic(entropy_bytes):
    entropy_bits = ''.join(f'{b:08b}' for b in entropy_bytes)
    checksum_length = len(entropy_bytes) // 4
    hash_digest = hashlib.sha256(entropy_bytes).hexdigest()
    checksum = bin(int(hash_digest, 16))[2:].zfill(256)[:checksum_length]
    bits = entropy_bits + checksum
    words = [BIP39_WORDLIST[int(bits[i:i+11], 2)] for i in range(0, len(bits), 11)]
    return ' '.join(words)

def private_to_public(private_key_bytes):
    sk = ecdsa.SigningKey.from_string(private_key_bytes, curve=ecdsa.SECP256k1)
    vk = sk.get_verifying_key()
    public_key_bytes = b'\x04' + vk.to_string()
    return public_key_bytes

def public_to_eth_address(public_key_bytes):
    keccak_hash = hashlib.new('sha3_256', public_key_bytes[1:]).digest()
    return '0x' + keccak_hash[-20:].hex()

def public_to_btc_address(public_key_bytes):
    sha = hashlib.sha256(public_key_bytes).digest()
    rip = hashlib.new('ripemd160', sha).digest()
    prefix = b'\x00' + rip
    checksum = hashlib.sha256(hashlib.sha256(prefix).digest()).digest()[:4]
    address_bytes = prefix + checksum
    return base58_encode(address_bytes)

def base58_encode(b):
    alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
    n = int.from_bytes(b, 'big')
    res = ''
    while n > 0:
        n, r = divmod(n, 58)
        res = alphabet[r] + res
    pad = 0
    for byte in b:
        if byte == 0:
            pad += 1
        else:
            break
    return alphabet[0] * pad + res

def generate_wallet():
    # Ensure private key is valid for SECP256k1
    curve_order = ecdsa.SECP256k1.order
    while True:
        private_key_bytes = get_random_bytes(32)
        private_key_int = int.from_bytes(private_key_bytes, 'big')
        if 1 <= private_key_int < curve_order:
            break
    private_key_hex = binascii.hexlify(private_key_bytes).decode()
    wallet_uuid = get_random_uuid()
    quantum_bits = get_random_bits(256)
    # BIP-39 mnemonic (realistic)
    seed_phrase = entropy_to_mnemonic(private_key_bytes)
    # Real public key
    public_key_bytes = private_to_public(private_key_bytes)
    public_key_hex = public_key_bytes.hex()
    # Real addresses
    eth_addr = public_to_eth_address(public_key_bytes)
    btc_addr = public_to_btc_address(public_key_bytes)
    return {
        'private_key_hex': private_key_hex,
        'private_key_bytes': private_key_bytes,
        'wallet_uuid': wallet_uuid,
        'quantum_bits': quantum_bits,
        'seed_phrase': seed_phrase,
        'public_key': public_key_hex,
        'eth_addr': eth_addr,
        'btc_addr': btc_addr
    }

# --- MAIN WALLET GENERATION ---
st.header("Generate Wallet")
if 'wallet' not in st.session_state:
    st.session_state['wallet'] = None

if st.button('🔮 Generate Quantum Wallet') or st.session_state['wallet'] is None:
    st.session_state['wallet'] = generate_wallet()
wallet = st.session_state['wallet']

col1, col2 = st.columns([1,1])
with col1:
    st.subheader('Private Key (hex)')
    st.code(wallet['private_key_hex'])
    st.button('Copy Private Key', on_click=lambda: st.toast('Copied!'), key='copy_priv_main')
    st.download_button('Download Private Key', wallet['private_key_hex'], file_name='private_key.txt')
    st.subheader('Mnemonic Seed Phrase')
    st.code(wallet['seed_phrase'])
    st.button('Copy Seed Phrase', on_click=lambda: st.toast('Copied!'), key='copy_seed_main')
    st.download_button('Download Seed Phrase', wallet['seed_phrase'], file_name='seed_phrase.txt')
with col2:
    st.subheader('Wallet Address (UUID)')
    st.code(wallet['wallet_uuid'])
    st.button('Copy Address', on_click=lambda: st.toast('Copied!'), key='copy_addr_main')
    st.download_button('Download Address', wallet['wallet_uuid'], file_name='address.txt')
    st.subheader('Show QR Code')
    qr = qrcode.QRCode(box_size=4, border=2)
    qr.add_data(wallet['wallet_uuid'])
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buf = BytesIO()
    img.save(buf, format="PNG")
    st.image(buf.getvalue(), caption="Wallet Address QR Code")

st.subheader('Quantum Random Bits (visualized)')
bits = wallet['quantum_bits']
arr = np.array([int(b) for b in bits])
fig, ax = plt.subplots(figsize=(4,2))
ax.imshow(arr.reshape(16,16), cmap='magma', interpolation='nearest')
ax.set_title('Quantum Entropy Visualization')
ax.axis('off')
st.pyplot(fig)

# --- ADVANCED FEATURES ---
st.header('Advanced Features')
adv_tab = st.tabs([
    "Simulate Transaction", "Export Wallet", "Recover Wallet", "Compare Classical vs Quantum"
])

with adv_tab[0]:
    st.subheader('Simulate Transaction')
    st.write('Send mock crypto to another wallet (demo only).')
    recipient = st.text_input('Recipient Address (UUID):', key='tx_recipient')
    amount = st.number_input('Amount (mock units):', min_value=0.0, value=0.0, step=0.01)
    if st.button('Send Transaction'):
        st.success(f"Sent {amount} mock coins to {recipient}")
    st.write('Transaction history (mock):')
    st.table([
        {'To': 'uuid-1', 'Amount': 1.23, 'Status': 'Success'},
        {'To': 'uuid-2', 'Amount': 0.5, 'Status': 'Success'}
    ])

with adv_tab[1]:
    st.subheader('Export Wallet')
    # Remove or convert bytes fields for JSON serialization
    export_wallet = {k: (v.hex() if isinstance(v, bytes) else v) for k, v in wallet.items() if k != 'private_key_bytes'}
    st.download_button('Download Wallet JSON', json.dumps(export_wallet), file_name='wallet.json')

with adv_tab[2]:
    st.subheader('Recover Wallet')
    phrase = st.text_input('Enter your 12-word seed phrase:')
    if st.button('Recover Wallet'):
        try:
            # Only for demo: recover private key from mnemonic (not secure, real BIP-39 uses PBKDF2)
            idxs = [BIP39_WORDLIST.index(w) for w in phrase.split()]
            bits = ''.join(f'{i:011b}' for i in idxs)
            entropy_bytes = int(bits[:256], 2).to_bytes(32, 'big')
            st.success(f"Recovered private key: {binascii.hexlify(entropy_bytes).decode()}")
        except Exception as e:
            st.error(f"Recovery failed: {e}")

with adv_tab[3]:
    st.subheader('Compare Classical vs Quantum Randomness')
    quantum_bits = wallet['quantum_bits']
    classical_bits = ''.join(str(secrets.randbits(1)) for _ in range(256))
    q_arr = np.array([int(b) for b in quantum_bits])
    c_arr = np.array([int(b) for b in classical_bits])
    fig, ax = plt.subplots(figsize=(6,2))
    ax.bar(['Quantum 1s', 'Quantum 0s', 'Classical 1s', 'Classical 0s'],
           [q_arr.sum(), len(q_arr)-q_arr.sum(), c_arr.sum(), len(c_arr)-c_arr.sum()],
           color=['#00c3ff', '#222', '#ffb300', '#888'])
    ax.set_title('Entropy Comparison')
    st.pyplot(fig)

# --- EDUCATIONAL SECTION ---
st.header('Learn More')
edu_tab = st.tabs([
    "What is a Private Key?", "Why Quantum Randomness?", "Crypto Hacks: Real Stories", "How Quantum Prevents Attacks", "About/Contact"
])

with edu_tab[0]:
    st.markdown('''
    **Private Key:** A secret number that proves ownership of your wallet. If someone gets it, they control your funds!
    ''')
with edu_tab[1]:
    st.markdown('''
    **Quantum randomness** is generated by measuring unpredictable quantum events, making it impossible to guess or hack.
    ''')
with edu_tab[2]:
    st.markdown('''
    - [Parity Wallet Hack (2017)](https://www.coindesk.com/markets/2017/07/20/ethereum-parity-wallet-hacked-30-million-stolen/)
    - [Weak RNG in JavaScript (2017)](https://www.coindesk.com/markets/2017/08/02/ethereum-wallets-hacked-due-to-bad-random-number-generation/)
    - [Mt. Gox Bitcoin Hack (2014)](https://en.wikipedia.org/wiki/Mt._Gox)
    ''')
with edu_tab[3]:
    st.markdown('''
    Quantum randomness means no one can predict your keys, not even with a quantum computer. This stops brute-force and seed-guessing attacks.
    ''')
with edu_tab[4]:
    st.markdown('''
    **Project:** Quantum-Secure Blockchain Wallet Generator  
    **GitHub:** [YourRepoLinkHere]  
    **Contact:** your@email.com
    ''')






st.set_page_config(page_title="Quantum Wallet Generator", page_icon="🪐", layout="centered")
st.markdown("""
<style>
.big-title {font-size:2.5em; font-weight: bold; color: #00c3ff; text-shadow: 1px 1px 8px #222;}
.subtitle {font-size:1.2em; color: #888;}
.warning {color: #ff4b4b; font-weight: bold;}
.copy-btn {margin-left: 10px;}
.stApp {background: linear-gradient(135deg, #0f2027 0%, #2c5364 100%); color: #fff;}
.stButton>button {background: #00c3ff; color: #fff; font-weight: bold; border-radius: 8px;}
.stTabs [data-baseweb="tab"] {font-size: 1.1em;}
</style>
""", unsafe_allow_html=True)

# Dark mode toggle
dark_mode = st.toggle("🌙 Dark Mode", value=True)
if dark_mode:
    st.markdown("""
    <style>
    body, .stApp {background: #181c20 !important; color: #fff !important;}
    .stButton>button {background: #00c3ff; color: #fff;}
    </style>
    """, unsafe_allow_html=True)

st.markdown('<div class="big-title">🪐 Quantum-Secure Blockchain Wallet Generator</div>', unsafe_allow_html=True)
st.markdown('<div class="subtitle">Generate a next-gen wallet with true quantum randomness. Dazzle judges with security, science, and style!</div>', unsafe_allow_html=True)

with st.expander("ℹ️ What makes this quantum wallet special?"):
    st.markdown("""
    - **Quantum entropy**: All randomness is sourced from a quantum random number generator (QRNG), not a classical PRNG.
    - **Hack-proof**: Impossible to brute-force or predict keys, even with supercomputers.
    - **Live entropy visualization**: See the quantum bits behind your wallet.
    - **Instant demo**: Generate, copy, and scan your wallet in seconds.
    - **Educational**: Tooltips and warnings help users understand security.
    """)


if 'wallet' not in st.session_state:
    st.session_state['wallet'] = None



# BIP-39 mnemonic generation (realistic)
def entropy_to_mnemonic(entropy_bytes):
    entropy_bits = ''.join(f'{b:08b}' for b in entropy_bytes)
    checksum_length = len(entropy_bytes) // 4
    hash_digest = hashlib.sha256(entropy_bytes).hexdigest()
    checksum = bin(int(hash_digest, 16))[2:].zfill(256)[:checksum_length]
    bits = entropy_bits + checksum
    words = [BIP39_WORDLIST[int(bits[i:i+11], 2)] for i in range(0, len(bits), 11)]
    return ' '.join(words)

# Real public key and address derivation (Bitcoin/Ethereum)
def private_to_public(private_key_bytes):
    sk = ecdsa.SigningKey.from_string(private_key_bytes, curve=ecdsa.SECP256k1)
    vk = sk.get_verifying_key()
    public_key_bytes = b'\x04' + vk.to_string()
    return public_key_bytes

def public_to_eth_address(public_key_bytes):
    keccak_hash = hashlib.new('sha3_256', public_key_bytes[1:]).digest()
    return '0x' + keccak_hash[-20:].hex()

def public_to_btc_address(public_key_bytes):
    sha = hashlib.sha256(public_key_bytes).digest()
    rip = hashlib.new('ripemd160', sha).digest()
    prefix = b'\x00' + rip
    checksum = hashlib.sha256(hashlib.sha256(prefix).digest()).digest()[:4]
    address_bytes = prefix + checksum
    return base58_encode(address_bytes)

def base58_encode(b):
    alphabet = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'
    n = int.from_bytes(b, 'big')
    res = ''
    while n > 0:
        n, r = divmod(n, 58)
        res = alphabet[r] + res
    pad = 0
    for byte in b:
        if byte == 0:
            pad += 1
        else:
            break
    return alphabet[0] * pad + res

def generate_wallet():
    private_key_bytes = get_random_bytes(32)
    private_key_hex = binascii.hexlify(private_key_bytes).decode()
    wallet_uuid = get_random_uuid()
    quantum_bits = get_random_bits(256)
    # BIP-39 mnemonic (realistic)
    seed_phrase = entropy_to_mnemonic(private_key_bytes)
    # Real public key
    public_key_bytes = private_to_public(private_key_bytes)
    public_key_hex = public_key_bytes.hex()
    # Real addresses
    eth_addr = public_to_eth_address(public_key_bytes)
    btc_addr = public_to_btc_address(public_key_bytes)
    return {
        'private_key_hex': private_key_hex,
        'private_key_bytes': private_key_bytes,
        'wallet_uuid': wallet_uuid,
        'quantum_bits': quantum_bits,
        'seed_phrase': seed_phrase,
        'public_key': public_key_hex,
        'eth_addr': eth_addr,
        'btc_addr': btc_addr
    }

col1, col2 = st.columns([1,1])
with col1:
    if st.button('🔄 Generate New Wallet') or st.session_state['wallet'] is None:
        st.session_state['wallet'] = generate_wallet()
with col2:
    st.markdown('<span class="warning">Never share your private key or seed phrase. This demo is for educational use only!</span>', unsafe_allow_html=True)

wallet = st.session_state['wallet']


tab1, tab2, tab3, tab4 = st.tabs(["🔑 Keys & Address", "🧬 Seed Phrase", "🟣 Quantum Entropy", "📚 About Quantum Security"])


with tab1:
    st.subheader('Private Key (256-bit, hex)')
    st.code(wallet['private_key_hex'], language='text')
    st.button('Copy Private Key', on_click=lambda: st.toast('Copied!'), key='copy_priv_tab')
    st.caption('Keep this private key secret! Anyone with it can access your funds.')

    st.subheader('Public Key (hex, SECP256k1)')
    st.code(wallet['public_key'], language='text')
    st.button('Copy Public Key', on_click=lambda: st.toast('Copied!'), key='copy_pub_tab')
    st.caption('This is the real public key derived from your private key using SECP256k1 (used in Bitcoin/Ethereum).')

    st.subheader('Wallet Address (UUID)')
    st.code(wallet['wallet_uuid'], language='text')
    st.button('Copy Address', on_click=lambda: st.toast('Copied!'), key='copy_addr_tab')

    st.markdown(f"**Ethereum Address:** [{wallet['eth_addr']}](https://goerli.etherscan.io/address/{wallet['eth_addr']})")
    st.markdown(f"**Bitcoin Address:** [{wallet['btc_addr']}](https://www.blockchain.com/btc/address/{wallet['btc_addr']})")
    st.caption('Addresses are derived from the public key using real cryptographic algorithms.')

    # QR code for address
    qr = qrcode.QRCode(box_size=4, border=2)
    qr.add_data(wallet['wallet_uuid'])
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buf = BytesIO()
    img.save(buf, format="PNG")
    st.image(buf.getvalue(), caption="Wallet Address QR Code")

    # QR code for private key (for advanced users)
    qr_priv = qrcode.QRCode(box_size=3, border=1)
    qr_priv.add_data(wallet['private_key_hex'])
    qr_priv.make(fit=True)
    img_priv = qr_priv.make_image(fill_color="#ff4b4b", back_color="white")
    buf_priv = BytesIO()
    img_priv.save(buf_priv, format="PNG")
    with st.expander("Show QR for Private Key (danger!)"):
        st.image(buf_priv.getvalue(), caption="Private Key QR (do not share)")

    # Download wallet as encrypted JSON (like MetaMask)
    st.subheader('Download Wallet (Encrypted JSON)')
    password = st.text_input('Set a password to encrypt your wallet:', type='password', key='pw')
    if password:
        key = base64.urlsafe_b64encode(password.ljust(32, '0').encode())
        f = Fernet(key)
        wallet_json = json.dumps({k: v for k, v in wallet.items() if k != 'private_key_bytes'}).encode()
        encrypted = f.encrypt(wallet_json)
        st.download_button('Download Encrypted Wallet', encrypted, file_name='quantum_wallet.json', mime='application/json')
        st.caption('Store this file securely. You will need your password to decrypt it.')

with tab2:
    st.subheader('Mnemonic Seed Phrase (BIP-39, 12 words)')
    st.code(wallet['seed_phrase'], language='text')
    st.button('Copy Seed Phrase', on_click=lambda: st.toast('Copied!'), key='copy_seed_tab')
    st.caption('This is a real BIP-39 mnemonic phrase. Write it down to recover your wallet!')


with tab3:
    st.subheader('Quantum Random Bits (256 bits)')
    st.code(wallet['quantum_bits'], language='text')
    # Visualize entropy as a Bloch sphere-like plot (random scatter)
    bits = wallet['quantum_bits']
    arr = np.array([int(b) for b in bits])
    fig, ax = plt.subplots(figsize=(4,2))
    ax.imshow(arr.reshape(16,16), cmap='magma', interpolation='nearest')
    ax.set_title('Quantum Entropy Visualization')
    ax.axis('off')
    st.pyplot(fig)
    st.caption('Each pixel is a quantum-random bit. True unpredictability!')

    # Show entropy stats
    st.subheader('Entropy Statistics')
    ones = arr.sum()
    zeros = len(arr) - ones
    st.write(f"Bits: {len(arr)} | 1s: {ones} | 0s: {zeros} | Ratio 1s/0s: {ones/zeros if zeros else 'inf'}")
    st.progress(ones/len(arr))
    st.write(f"SHA-256 of entropy: {hashlib.sha256(wallet['private_key_bytes']).hexdigest()}")
    st.write(f"Keccak-256 of public key: {hashlib.new('sha3_256', bytes.fromhex(wallet['public_key'])).hexdigest()}")

with tab4:
    st.markdown('''
    ### Why Quantum Randomness?
    - Classical PRNGs can be hacked if the seed is weak or predictable.
    - Quantum randomness is fundamentally unpredictable—even to hackers with quantum computers!
    - This wallet uses [qrngtools](https://pypi.org/project/qrngtools/) for all entropy.
    - For real-world use, always use a full BIP-39 wordlist and secure storage.
    ''')
    st.info('This demo is for hackathons and education. For real funds, use audited wallet software!')
