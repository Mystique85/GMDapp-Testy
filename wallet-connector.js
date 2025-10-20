// Wallet Connector - POPRAWIONY - wykrywa dostępne portfele
class WalletConnector {
    constructor() {
        this.provider = null;
        this.signer = null;
        this.currentNetworkId = null;
        this.isConnected = false;
        this.detectedWallets = {};
        this.init();
    }

    init() {
        this.detectWallets();
        this.setupModal();
        this.setupEventListeners();
        this.checkExistingConnection();
    }

    detectWallets() {
        this.detectedWallets = {
            injected: typeof window.ethereum !== 'undefined',
            metamask: typeof window.ethereum !== 'undefined' && window.ethereum.isMetaMask,
            rabby: typeof window.ethereum !== 'undefined' && window.ethereum.isRabby,
            coinbase: typeof window.ethereum !== 'undefined' && (window.ethereum.isCoinbaseWallet || window.ethereum.providers?.some(p => p.isCoinbaseWallet)),
            trust: typeof window.ethereum !== 'undefined' && window.ethereum.isTrust,
            rainbow: typeof window.ethereum !== 'undefined' && window.ethereum.isRainbow
        };

        console.log('Detected wallets:', this.detectedWallets);
    }

    setupModal() {
        const modalHTML = `
        <div id="walletModal" class="wallet-modal" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.8); z-index: 10000; align-items: center; justify-content: center;">
            <div style="background: #000; border-radius: 12px; width: 320px; max-height: 500px; overflow-y: auto; padding: 20px; border: 1px solid #333; position: relative;">
                <button onclick="walletConnector.closeModal()" style="position: absolute; top: 15px; right: 15px; background: none; border: none; color: #666; font-size: 20px; cursor: pointer; z-index: 10001;">×</button>
                
                <h2 style="color: white; text-align: center; margin: 10px 0 25px 0; font-size: 18px; font-weight: 600;">Connect a Wallet</h2>
                
                <!-- Available Wallets -->
                <div style="margin-bottom: 25px;">
                    <h3 style="color: #888; font-size: 12px; font-weight: 600; margin-bottom: 12px; text-transform: uppercase;">Available</h3>
                    ${this.generateAvailableWallets()}
                </div>

                <!-- Recommended -->
                <div style="margin-bottom: 25px;">
                    <h3 style="color: #888; font-size: 12px; font-weight: 600; margin-bottom: 12px; text-transform: uppercase;">Recommended</h3>
                    ${this.generateRecommendedWallets()}
                </div>

                <!-- Other -->
                <div style="margin-bottom: 20px;">
                    <h3 style="color: #888; font-size: 12px; font-weight: 600; margin-bottom: 12px; text-transform: uppercase;">Other</h3>
                    ${this.generateOtherWallets()}
                </div>
            </div>
        </div>
        `;
        
        document.body.insertAdjacentHTML('beforeend', modalHTML);
        this.modal = document.getElementById('walletModal');
        this.attachWalletClickHandlers();
    }

    generateAvailableWallets() {
        let html = '';
        
        // Rabby Wallet
        if (this.detectedWallets.rabby) {
            html += `
            <div data-wallet="rabby" style="display: flex; align-items: center; padding: 12px; background: #1a1a1a; border-radius: 10px; margin-bottom: 8px; cursor: pointer; border: 1px solid #333; transition: all 0.2s;">
                <div style="width: 40px; height: 40px; background: #4CAF50; border-radius: 8px; display: flex; align-items: center; justify-content: center; margin-right: 12px; color: white; font-weight: bold; font-size: 16px;">R</div>
                <div>
                    <div style="color: white; font-size: 14px; font-weight: 600;">Rabby Wallet</div>
                    <div style="color: #10b981; font-size: 11px; margin-top: 2px;">Recent • Detected</div>
                </div>
            </div>
            `;
        }

        // MetaMask
        if (this.detectedWallets.metamask) {
            html += `
            <div data-wallet="metamask" style="display: flex; align-items: center; padding: 12px; background: #1a1a1a; border-radius: 10px; margin-bottom: 8px; cursor: pointer; border: 1px solid #333; transition: all 0.2s;">
                <div style="width: 40px; height: 40px; background: #F6851B; border-radius: 8px; display: flex; align-items: center; justify-content: center; margin-right: 12px; color: white; font-weight: bold; font-size: 16px;">M</div>
                <div>
                    <div style="color: white; font-size: 14px; font-weight: 600;">MetaMask</div>
                    <div style="color: #10b981; font-size: 11px; margin-top: 2px;">Detected</div>
                </div>
            </div>
            `;
        }

        // Browser Wallet (zawsze dostępne jeśli jest ethereum)
        if (this.detectedWallets.injected) {
            html += `
            <div data-wallet="browser" style="display: flex; align-items: center; padding: 12px; background: #1a1a1a; border-radius: 10px; margin-bottom: 8px; cursor: pointer; border: 1px solid #333; transition: all 0.2s;">
                <div style="width: 40px; height: 40px; background: #FF6B6B; border-radius: 8px; display: flex; align-items: center; justify-content: center; margin-right: 12px; color: white; font-weight: bold; font-size: 18px;">🌐</div>
                <div>
                    <div style="color: white; font-size: 14px; font-weight: 600;">Browser Wallet</div>
                    <div style="color: #10b981; font-size: 11px; margin-top: 2px;">Available</div>
                </div>
            </div>
            `;
        }

        return html || '<div style="color: #666; text-align: center; padding: 20px;">No wallets detected</div>';
    }

    generateRecommendedWallets() {
        return `
        <div data-wallet="install" style="display: flex; align-items: center; padding: 12px; background: #1a1a1a; border-radius: 10px; margin-bottom: 8px; cursor: pointer; border: 1px solid #333; transition: all 0.2s;" onclick="window.open('https://metamask.io/download/', '_blank')">
            <div style="width: 40px; height: 40px; background: #F6851B; border-radius: 8px; display: flex; align-items: center; justify-content: center; margin-right: 12px; color: white; font-weight: bold; font-size: 16px;">M</div>
            <div>
                <div style="color: white; font-size: 14px; font-weight: 600;">MetaMask</div>
                <div style="color: #666; font-size: 11px; margin-top: 2px;">Get Extension</div>
            </div>
        </div>
        
        <div data-wallet="install" style="display: flex; align-items: center; padding: 12px; background: #1a1a1a; border-radius: 10px; margin-bottom: 8px; cursor: pointer; border: 1px solid #333; transition: all 0.2s;" onclick="window.open('https://rabby.io/', '_blank')">
            <div style="width: 40px; height: 40px; background: #4CAF50; border-radius: 8px; display: flex; align-items: center; justify-content: center; margin-right: 12px; color: white; font-weight: bold; font-size: 16px;">R</div>
            <div>
                <div style="color: white; font-size: 14px; font-weight: 600;">Rabby Wallet</div>
                <div style="color: #666; font-size: 11px; margin-top: 2px;">Get Extension</div>
            </div>
        </div>
        `;
    }

    generateOtherWallets() {
        return `
        <div data-wallet="install" style="display: flex; align-items: center; padding: 12px; background: #1a1a1a; border-radius: 10px; margin-bottom: 8px; cursor: pointer; border: 1px solid #333; transition: all 0.2s;" onclick="window.open('https://www.coinbase.com/wallet', '_blank')">
            <div style="width: 40px; height: 40px; background: #0052FF; border-radius: 8px; display: flex; align-items: center; justify-content: center; margin-right: 12px; color: white; font-weight: bold; font-size: 16px;">C</div>
            <div style="color: white; font-size: 14px; font-weight: 600;">Coinbase Wallet</div>
        </div>
        
        <div data-wallet="install" style="display: flex; align-items: center; padding: 12px; background: #1a1a1a; border-radius: 10px; margin-bottom: 8px; cursor: pointer; border: 1px solid #333; transition: all 0.2s;" onclick="window.open('https://trustwallet.com/', '_blank')">
            <div style="width: 40px; height: 40px; background: #3375BB; border-radius: 8px; display: flex; align-items: center; justify-content: center; margin-right: 12px; color: white; font-weight: bold; font-size: 16px;">T</div>
            <div style="color: white; font-size: 14px; font-weight: 600;">Trust Wallet</div>
        </div>
        `;
    }

    attachWalletClickHandlers() {
        // Dla dostępnych portfeli - łącz się
        const availableWallets = this.modal.querySelectorAll('[data-wallet="rabby"], [data-wallet="metamask"], [data-wallet="browser"]');
        availableWallets.forEach(wallet => {
            wallet.addEventListener('click', (e) => {
                e.stopPropagation();
                this.connectAvailableWallet();
            });
        });

        // Dla instalacji - otwieraj linki (już są ustawione w onclick)
    }

    setupEventListeners() {
        document.getElementById('connectBtn').addEventListener('click', () => {
            this.showModal();
        });

        document.getElementById('disconnectBtn').addEventListener('click', () => {
            this.disconnectWallet();
        });

        this.modal.addEventListener('click', (e) => {
            if (e.target === this.modal) {
                this.closeModal();
            }
        });
    }

    checkExistingConnection() {
        if (window.ethereum && window.ethereum.selectedAddress) {
            this.completeConnection();
        }
    }

    showModal() {
        this.modal.style.display = 'flex';
    }

    closeModal() {
        this.modal.style.display = 'none';
    }

    async connectAvailableWallet() {
        console.log('🔄 Connecting to available wallet...');
        
        if (!this.detectedWallets.injected) {
            alert('No Ethereum wallet detected! Please install MetaMask or Rabby Wallet.');
            this.closeModal();
            return;
        }

        try {
            this.closeModal();
            
            // KROK 1: Prośba o dostęp do kont
            console.log('📝 Requesting accounts access...');
            await window.ethereum.request({ 
                method: 'eth_requestAccounts' 
            });

            // KROK 2: PODPIS WIADOMOŚCI - to pokaże popup "Sign" w portfelu
            console.log('✍️ Requesting message signature...');
            const accounts = await window.ethereum.request({ 
                method: 'eth_accounts' 
            });
            
            if (accounts.length === 0) {
                throw new Error('No accounts found');
            }

            const message = `Welcome to GM Hub Ecosystem!\n\nPlease sign this message to verify your ownership of this wallet.\n\nThis signature will not cost any gas fees.\n\nTimestamp: ${Date.now()}`;
            
            // TO JEST KLUCZOWE - to wywoła popup "Sign" w portfelu
            const signature = await window.ethereum.request({
                method: 'personal_sign',
                params: [message, accounts[0]]
            });

            console.log('✅ Message signed:', signature);
            
            // Jeśli dotarliśmy tutaj, użytkownik podpisał wiadomość
            await this.completeConnection();
            
        } catch (error) {
            console.error('❌ Wallet connection failed:', error);
            if (error.code === 4001) {
                alert('Connection rejected by user');
            } else {
                alert('Failed to connect wallet: ' + error.message);
            }
        }
    }

    async completeConnection() {
        try {
            this.provider = new ethers.providers.Web3Provider(window.ethereum);
            this.signer = this.provider.getSigner();
            const network = await this.provider.getNetwork();
            this.currentNetworkId = network.chainId;
            this.isConnected = true;
            
            // Update UI
            document.getElementById('connectBtn').disabled = true;
            document.getElementById('connectBtn').textContent = 'Connected';
            document.getElementById('disconnectBtn').disabled = false;
            
            console.log('✅ Wallet fully connected and authenticated');
            
            // Setup listeners for changes
            window.ethereum.on('accountsChanged', (accounts) => {
                if (accounts.length === 0) {
                    this.disconnectWallet();
                } else {
                    this.completeConnection();
                }
            });

            window.ethereum.on('chainChanged', (chainId) => {
                console.log('Chain changed to:', chainId);
                this.currentNetworkId = parseInt(chainId, 16);
                this.completeConnection();
            });

        } catch (error) {
            console.error('Error completing connection:', error);
        }
    }

    disconnectWallet() {
        this.provider = null;
        this.signer = null;
        this.currentNetworkId = null;
        this.isConnected = false;
        
        document.getElementById('connectBtn').disabled = false;
        document.getElementById('connectBtn').textContent = 'Connect Wallet';
        document.getElementById('disconnectBtn').disabled = true;
        
        if (window.ethereum) {
            window.ethereum.removeAllListeners('chainChanged');
            window.ethereum.removeAllListeners('accountsChanged');
        }
        
        console.log('🔌 Wallet disconnected');
    }

    getProvider() {
        return this.provider;
    }

    getSigner() {
        return this.signer;
    }

    getCurrentNetworkId() {
        return this.currentNetworkId;
    }

    getIsConnected() {
        return this.isConnected;
    }
}

// Global instance
const walletConnector = new WalletConnector();