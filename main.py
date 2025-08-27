import streamlit as st
from qrngtools import get_random_bytes, get_random_string, get_random_uuid, get_random_bits
import bip39  # For generating seed phrases from bytes
import hashlib  # For deriving a simple public address

# App Title and Description
st.title("Quantum-Secure Crypto Wallet Generator")
st.markdown("""
This app uses quantum randomness to generate secure wallet components. 
Prevent hacks with true unpredictability! 🚀

**Why Quantum?** Classical RNGs can be predicted (e.g., $3.7B stolen in 2022 hacks). QRNG ensures true randomness for private keys and seeds.
""")

# Function to Generate Wallet Components
def generate_wallet():
    # Step 1: Generate 32 random bytes for a 256-bit private key (standard for BTC/ETH)
    private_key_bytes = get_random_bytes(32)
    private_key_hex = private_key_bytes.hex()  # Convert to hexadecimal string
    
    # Step 2: Generate a mnemonic seed phrase using BIP-39
    # Using 128 bits for a 12-word phrase
    entropy_bytes = get_random_bytes(16)  # 128 bits
    seed_phrase = bip39.entropy_to_phrase(entropy_bytes.hex())
    
    # Step 3: Generate a unique wallet ID (like a UUID for accounts)
    wallet_id = get_random_uuid()
    
    # Step 4: Show raw quantum bits for proof (e.g., 8 bits)
    raw_bits = get_random_bits(8)
    
    # Step 5: Generate a random string (e.g., for custom use or demo)
    random_string = get_random_string(12)  # 12 characters
    
    # Step 6: Derive a simple public address (Ethereum-style Keccak-256 hash of private key)
    keccak = hashlib.sha3_256()
    keccak.update(private_key_bytes)
    public_address = '0x' + keccak.hexdigest()[-40:]  # Last 20 bytes as hex
    
    return {
        "private_key": private_key_hex,
        "seed_phrase": seed_phrase,
        "wallet_id": wallet_id,
        "raw_quantum_bits": raw_bits,
        "random_string": random_string,
        "public_address": public_address
    }

# User Interaction
if st.button("Generate Quantum-Secure Wallet"):
    with st.spinner("Generating with quantum randomness... 🔮"):
        wallet = generate_wallet()
    
    st.subheader("Your Generated Wallet")
    st.write("**Private Key** (Keep this secret!):", wallet["private_key"])
    st.write("**Seed Phrase** (Backup words):", wallet["seed_phrase"])
    st.write("**Wallet ID** (Unique identifier):", wallet["wallet_id"])
    st.write("**Public Address** (For receiving funds):", wallet["public_address"])
    st.write("**Raw Quantum Bits** (Proof of randomness):", wallet["raw_quantum_bits"])
    st.write("**Random String** (e.g., for custom use):", wallet["random_string"])
    
    st.success("Wallet generated successfully! Remember: Never share your private key or seed phrase. 🔒")
    st.warning("This is for demo purposes only. Test on a blockchain testnet!")

# Additional Info
st.markdown("""
### Hackathon Demo Tips
- Deploy to Streamlit Cloud: Share via GitHub for free hosting.
- Add Proof: Integrate NIST tests or Bloch visuals from qrngtools.
- Extend: For multipage (e.g., add a 'Why QRNG?' page), create a `pages/` folder later[8].
""")

# Footer
st.markdown("Built with ❤️ using QRNGTools and Streamlit. Single-file for simplicity!")
