// GM Hub functionality - POPRAWIONY
const NETWORKS = [
    { 
        id: "base", 
        name: "Base", 
        chainId: 8453, 
        contractAddress: "0x4cA7cdA1A56bd2e9247f832BB863f92De53B16FD", 
        buttonColor: "#1a1a1a", 
        logoUrl: "img/base.jpg",
        rpcUrls: [
            "https://mainnet.base.org",
            "https://base.publicnode.com",
            "https://1rpc.io/base"
        ],
        blockExplorer: "https://basescan.org",
        currency: "ETH"
    },
    { 
        id: "celo", 
        name: "Celo", 
        chainId: 42220, 
        contractAddress: "0x316bBce718B16818434cD5E185Cec820086cf1fe", 
        buttonColor: "#35d07f", 
        logoUrl: "img/celo.logo.png",
        rpcUrls: ["https://forno.celo.org"],
        blockExplorer: "https://celoscan.io",
        currency: "CELO"
    },
    { 
        id: "optimism", 
        name: "Optimism", 
        chainId: 10, 
        contractAddress: "0x669364218144b85975218271f6001CA80d77781f",
        buttonColor: "#ff0000", 
        logoUrl: "img/optimism.svg",
        rpcUrls: [
            "https://mainnet.optimism.io",
            "https://optimism.publicnode.com",
            "https://1rpc.io/op"
        ],
        blockExplorer: "https://optimistic.etherscan.io",
        currency: "ETH"
    }
];

const GM_ABI = [
    "function sayGM() external payable",
    "function getGmFee() view returns (uint256)",
    "function getUserStats(address) view returns (uint256,uint256,uint256)",
    "function getFeeInUSD() view returns (uint256)",
    "function getCeloPrice() view returns (uint256)"
];

class GMHub {
    constructor() {
        this.networks = NETWORKS;
        this.init();
    }

    init() {
        this.createCards();
        this.setupEventListeners();
        console.log("🚀 GM Hub initialized");
    }

    createCards() {
        const networksRow = document.getElementById("networksRow");
        networksRow.innerHTML = ''; // Wyczyść stare karty

        this.networks.forEach(net => {
            const col = document.createElement("div");
            col.className = "col-12 col-md-6 col-lg-4";
            col.innerHTML = `
            <div class="card" data-net="${net.id}">
                <div class="d-flex align-items-center mb-2">
                    <img src="${net.logoUrl}" width="30" height="30" class="me-2" alt="${net.name} logo">
                    <h5 class="m-0">${net.name}</h5>
                    <span class="networkIndicator badge bg-secondary ms-2">Switch Network</span>
                </div>
                <p>Chain ID: ${net.chainId}</p>
                <p>Status: <span class="statusText">Disconnected</span></p>
                <p>GM Fee: <span class="feeEth">—</span></p>
                <p>🔥 Streak: <span class="streak">—</span></p>
                <p>💬 Total GM: <span class="totalGm">—</span></p>
                <button class="switchNetworkBtn btn btn-outline-primary w-100 mb-2">Switch to ${net.name}</button>
                <button class="fetchFeeBtn btn text-white w-100 mb-2" style="background-color:${net.buttonColor}" disabled>Check Fee</button>
                <button class="sayGmBtn btn text-white w-100" style="background-color:${net.buttonColor}" disabled>Say GM ☀️</button>
                <p class="txStatus small">—</p>
            </div>`;
            networksRow.appendChild(col);
            net._dom = col;
        });
    }

    setupEventListeners() {
        // Obsługa przycisku disconnect
        document.getElementById('disconnectBtn').addEventListener('click', () => {
            this.disconnect();
        });

        // Sprawdzaj stan połączenia co sekundę
        setInterval(() => {
            this.updateConnectionState();
        }, 1000);
    }

    updateConnectionState() {
        const isConnected = walletConnector.getIsConnected();
        const currentNetworkId = walletConnector.getCurrentNetworkId();
        const provider = walletConnector.getProvider();
        const signer = walletConnector.getSigner();

        this.networks.forEach(net => {
            const root = net._dom;
            const networkIndicator = root.querySelector(".networkIndicator");
            const statusText = root.querySelector(".statusText");
            const switchBtn = root.querySelector(".switchNetworkBtn");
            const fetchBtn = root.querySelector(".fetchFeeBtn");
            const sayBtn = root.querySelector(".sayGmBtn");

            if (isConnected && currentNetworkId === net.chainId) {
                // Podłączony do tej sieci
                networkIndicator.className = "networkIndicator badge bg-success ms-2";
                networkIndicator.textContent = "Connected";
                statusText.textContent = "Connected ✅";
                statusText.style.color = "#10b981";
                
                switchBtn.disabled = false;
                fetchBtn.disabled = false;
                sayBtn.disabled = false;

                // Załaduj dane jeśli przyciski są aktywne
                if (!fetchBtn._loaded) {
                    this.loadNetworkData(net, provider, signer);
                    fetchBtn._loaded = true;
                }

            } else if (isConnected) {
                // Podłączony ale do innej sieci
                networkIndicator.className = "networkIndicator badge bg-warning ms-2";
                networkIndicator.textContent = "Switch Network";
                statusText.textContent = "Different Network";
                statusText.style.color = "#f59e0b";
                
                switchBtn.disabled = false;
                fetchBtn.disabled = true;
                sayBtn.disabled = true;

            } else {
                // Niepodłączony
                networkIndicator.className = "networkIndicator badge bg-secondary ms-2";
                networkIndicator.textContent = "Switch Network";
                statusText.textContent = "Disconnected";
                statusText.style.color = "#6b7280";
                
                switchBtn.disabled = true;
                fetchBtn.disabled = true;
                sayBtn.disabled = true;
            }

            // Dodaj event listenery jeśli nie są jeszcze dodane
            this.attachButtonListeners(net, switchBtn, fetchBtn, sayBtn);
        });
    }

    attachButtonListeners(net, switchBtn, fetchBtn, sayBtn) {
        // Switch Network
        if (!switchBtn._listenerAttached) {
            switchBtn.addEventListener("click", async () => {
                await this.switchNetwork(net);
            });
            switchBtn._listenerAttached = true;
        }

        // Fetch Fee
        if (!fetchBtn._listenerAttached) {
            fetchBtn.addEventListener("click", async () => {
                await this.fetchFee(net);
            });
            fetchBtn._listenerAttached = true;
        }

        // Say GM
        if (!sayBtn._listenerAttached) {
            sayBtn.addEventListener("click", async () => {
                await this.sayGM(net);
            });
            sayBtn._listenerAttached = true;
        }
    }

    async switchNetwork(network) {
        const switchBtn = network._dom.querySelector(".switchNetworkBtn");
        const statusText = network._dom.querySelector(".statusText");
        
        try {
            switchBtn.disabled = true;
            statusText.textContent = "Switching network...";
            statusText.style.color = "#f59e0b";

            console.log(`🔄 Switching to ${network.name}...`);

            if (!window.ethereum) {
                throw new Error("No Ethereum provider found");
            }

            const chainIdHex = `0x${network.chainId.toString(16)}`;

            try {
                // Spróbuj przełączyć sieć
                await window.ethereum.request({
                    method: 'wallet_switchEthereumChain',
                    params: [{ chainId: chainIdHex }],
                });
            } catch (switchError) {
                // Jeśli sieć nie jest dodana, dodaj ją
                if (switchError.code === 4902) {
                    console.log(`📝 Adding ${network.name} to wallet...`);
                    await window.ethereum.request({
                        method: 'wallet_addEthereumChain',
                        params: [{
                            chainId: chainIdHex,
                            chainName: network.name,
                            nativeCurrency: {
                                name: network.currency,
                                symbol: network.currency,
                                decimals: 18
                            },
                            rpcUrls: network.rpcUrls,
                            blockExplorerUrls: [network.blockExplorer]
                        }],
                    });
                } else {
                    throw switchError;
                }
            }

            // Poczekaj na zmianę sieci
            await new Promise(resolve => setTimeout(resolve, 2000));
            
            console.log(`✅ Switched to ${network.name}`);
            statusText.textContent = "Network switched ✅";
            statusText.style.color = "#10b981";

        } catch (error) {
            console.error(`❌ Failed to switch to ${network.name}:`, error);
            statusText.textContent = "Switch failed ❌";
            statusText.style.color = "#ef4444";
        } finally {
            switchBtn.disabled = false;
        }
    }

    async loadNetworkData(network, provider, signer) {
        try {
            const contract = new ethers.Contract(network.contractAddress, GM_ABI, provider);
            
            // Załaduj fee
            const fee = await contract.getGmFee();
            const feeEth = ethers.utils.formatEther(fee);
            network._dom.querySelector(".feeEth").textContent = `${feeEth} ${network.currency}`;

            // Załaduj statystyki użytkownika jeśli jest podłączony
            if (signer) {
                try {
                    const address = await signer.getAddress();
                    const stats = await contract.getUserStats(address);
                    network._dom.querySelector(".streak").textContent = stats[0].toString();
                    network._dom.querySelector(".totalGm").textContent = stats[1].toString();
                } catch (statsError) {
                    console.log(`No stats available for ${network.name}`);
                }
            }

        } catch (error) {
            console.error(`Error loading data for ${network.name}:`, error);
        }
    }

    async fetchFee(network) {
        const fetchBtn = network._dom.querySelector(".fetchFeeBtn");
        const statusText = network._dom.querySelector(".statusText");
        
        try {
            fetchBtn.disabled = true;
            statusText.textContent = "Loading fee...";
            statusText.style.color = "#f59e0b";

            const provider = walletConnector.getProvider();
            if (!provider) throw new Error("No provider available");

            const contract = new ethers.Contract(network.contractAddress, GM_ABI, provider);
            const fee = await contract.getGmFee();
            const feeEth = ethers.utils.formatEther(fee);
            
            network._dom.querySelector(".feeEth").textContent = `${feeEth} ${network.currency}`;
            statusText.textContent = "Fee loaded ✅";
            statusText.style.color = "#10b981";

            console.log(`✅ ${network.name} fee: ${feeEth} ${network.currency}`);

        } catch (error) {
            console.error(`❌ Fee fetch failed for ${network.name}:`, error);
            statusText.textContent = "Fee error ❌";
            statusText.style.color = "#ef4444";
            network._dom.querySelector(".feeEth").textContent = "Error";
        } finally {
            fetchBtn.disabled = false;
        }
    }

    async sayGM(network) {
        const sayBtn = network._dom.querySelector(".sayGmBtn");
        const statusText = network._dom.querySelector(".statusText");
        const txStatus = network._dom.querySelector(".txStatus");
        
        try {
            sayBtn.disabled = true;
            statusText.textContent = "Checking balance...";
            statusText.style.color = "#f59e0b";
            txStatus.textContent = "";

            const provider = walletConnector.getProvider();
            const signer = walletConnector.getSigner();
            
            if (!provider || !signer) {
                throw new Error("Wallet not connected");
            }

            // Sprawdź balans
            const address = await signer.getAddress();
            const balance = await provider.getBalance(address);
            const contract = new ethers.Contract(network.contractAddress, GM_ABI, provider);
            const fee = await contract.getGmFee();
            
            const balanceBN = ethers.BigNumber.from(balance);
            const feeBN = ethers.BigNumber.from(fee);

            if (balanceBN.lt(feeBN)) {
                const balanceEth = ethers.utils.formatEther(balance);
                const feeEth = ethers.utils.formatEther(fee);
                throw new Error(`Insufficient funds. Need ${feeEth} ${network.currency} but have ${balanceEth} ${network.currency}`);
            }

            // Wyślij transakcję
            statusText.textContent = "Sending GM...";
            console.log(`📝 Sending GM on ${network.name}...`);

            const tx = await contract.connect(signer).sayGM({ value: fee });
            txStatus.textContent = `Tx sent: ${tx.hash}`;
            console.log(`📤 Tx sent: ${tx.hash}`);

            statusText.textContent = "Waiting for confirmation...";
            const receipt = await tx.wait();
            
            statusText.textContent = "GM sent ✅";
            statusText.style.color = "#10b981";
            txStatus.textContent = `Confirmed: ${tx.hash}`;
            console.log(`✅ GM confirmed on ${network.name}`);

            // Odśwież statystyki
            await this.loadNetworkData(network, provider, signer);

        } catch (error) {
            console.error(`❌ GM failed on ${network.name}:`, error);
            statusText.textContent = "Tx failed ❌";
            statusText.style.color = "#ef4444";
            txStatus.textContent = `Error: ${error.message}`;
        } finally {
            sayBtn.disabled = false;
        }
    }

    disconnect() {
        // Zresetuj wszystkie karty
        this.networks.forEach(net => {
            const root = net._dom;
            root.querySelector(".statusText").textContent = "Disconnected";
            root.querySelector(".statusText").style.color = "#6b7280";
            root.querySelector(".feeEth").textContent = "—";
            root.querySelector(".streak").textContent = "—";
            root.querySelector(".totalGm").textContent = "—";
            root.querySelector(".txStatus").textContent = "—";
            
            const networkIndicator = root.querySelector(".networkIndicator");
            networkIndicator.className = "networkIndicator badge bg-secondary ms-2";
            networkIndicator.textContent = "Switch Network";
        });
    }
}

// Initialize GM Hub
const gmHub = new GMHub();