// ──────────────────────────────────────────────────────────────────────────────
// app.js – Wallet Connect Demo using ethers.js v5
// ──────────────────────────────────────────────────────────────────────────────

(() => {
  'use strict';

  // DOM refs 
  const $ = (id) => document.getElementById(id);

  const stateDisconnected = $('stateDisconnected');
  const stateConnecting   = $('stateConnecting');
  const stateConnected    = $('stateConnected');
  const stateError        = $('stateError');

  const connectBtn    = $('connectBtn');
  const disconnectBtn = $('disconnectBtn');
  const retryBtn      = $('retryBtn');

  const networkBadge  = $('networkBadge');
  const networkName   = $('networkName');
  const walletAddress = $('walletAddress');
  const walletBalance = $('walletBalance');
  const walletNetwork = $('walletNetwork');
  const successMessage = $('successMessage');
  const errorMessage  = $('errorMessage');

  // State 
  let provider = null;
  let signer   = null;

  // Helpers 

  // Show one state, hide the rest 
  function showState(stateName) {
    [stateDisconnected, stateConnecting, stateConnected, stateError]
      .forEach((el) => el.classList.add('hidden'));

    const map = {
      disconnected: stateDisconnected,
      connecting:   stateConnecting,
      connected:    stateConnected,
      error:        stateError,
    };

    map[stateName]?.classList.remove('hidden');
  }

  // Get current time string 
  function timeStr() {
    return new Date().toLocaleTimeString('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  }

  // Append a line to the on-page console log AND the real console 
  function log(message, level = 'info') {
    // Real console
    const consoleFn = { info: 'log', success: 'log', error: 'error', warn: 'warn' };
    console[consoleFn[level] || 'log'](`[WalletConnect] ${message}`);
  }

  // Basic HTML escape 
  function escapeHTML(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  // Shorten an Ethereum address for display 
  function shortenAddress(addr) {
    return `${addr.slice(0, 6)}…${addr.slice(-4)}`;
  }

  // Get a human-readable network name 
  function getNetworkDisplayName(network) {
    const names = {
      1: 'Ethereum Mainnet',
      5: 'Goerli Testnet',
      11155111: 'Sepolia Testnet',
      137: 'Polygon',
      80001: 'Mumbai Testnet',
      56: 'BNB Smart Chain',
      42161: 'Arbitrum One',
      10: 'Optimism',
      43114: 'Avalanche C-Chain',
      8453: 'Base',
      59144: 'Linea',
    };
    const chainId = Number(network.chainId);
    return names[chainId] || network.name || `Chain ${chainId}`;
  }

  // Core: Connect Wallet 
  async function connectWallet() {
    // Check for injected provider (MetaMask, etc.)
    if (typeof window.ethereum === 'undefined') {
      showState('error');
      errorMessage.textContent = 'No wallet detected. Please install MetaMask or another EVM wallet.';
      log('No wallet extension detected!', 'error');
      return;
    }

    try {
      showState('connecting');
      log('Requesting wallet connection…');

      // Request accounts explicitly
      await window.ethereum.request({ method: 'eth_requestAccounts' });

      // Create provider + get signer (ethers v5 API)
      provider = new ethers.providers.Web3Provider(window.ethereum);
      signer = provider.getSigner();
      const address = await signer.getAddress();

      log(`Wallet connected: ${address}`, 'success');

      // Fetch balance
      const balanceBigInt = await provider.getBalance(address);
      const balanceEth = ethers.utils.formatEther(balanceBigInt);
      log(`Balance: ${parseFloat(balanceEth).toFixed(4)} ETH`, 'info');

      // Get network
      const network = await provider.getNetwork();
      const netName = getNetworkDisplayName(network);
      log(`Network: ${netName} (Chain ID: ${network.chainId})`, 'info');

      // ── Update UI ──
      walletAddress.textContent  = shortenAddress(address);
      walletAddress.title        = address;
      walletBalance.textContent  = `${parseFloat(balanceEth).toFixed(4)} ETH`;
      walletNetwork.textContent  = netName;
      successMessage.textContent = `Successfully connected to ${netName}.`;

      networkBadge.classList.add('connected');
      networkName.textContent = netName;

      showState('connected');
      log('✅ SUCCESS – Wallet is now connected!', 'success');

    } catch (err) {
      showState('error');

      if (err.code === 4001 || err.code === 'ACTION_REJECTED') {
        errorMessage.textContent = 'Connection request was rejected by the user.';
        log('User rejected the connection request.', 'warn');
      } else {
        errorMessage.textContent = err.message || 'An unexpected error occurred.';
        log(`Error: ${err.message}`, 'error');
      }

      console.error('[WalletConnect] Connection error:', err);
    }
  }

  // ─── Core: Disconnect (reset UI) ──────────────────────────────────────────
  function disconnect() {
    provider = null;
    signer   = null;

    networkBadge.classList.remove('connected');
    networkName.textContent = 'Not Connected';

    showState('disconnected');
    log('Wallet disconnected.', 'warn');
  }

  // Event Listeners 
  connectBtn.addEventListener('click', connectWallet);
  disconnectBtn.addEventListener('click', disconnect);
  retryBtn.addEventListener('click', connectWallet);

  // Listen for account & chain changes from the wallet
  if (window.ethereum) {
    window.ethereum.on('accountsChanged', (accounts) => {
      if (accounts.length === 0) {
        disconnect();
        log('Wallet locked or disconnected by user.', 'warn');
      } else {
        log(`Account changed to ${accounts[0]}`, 'info');
        connectWallet(); // re-connect with new account
      }
    });

    window.ethereum.on('chainChanged', (_chainId) => {
      log(`Network changed to chain ID: ${parseInt(_chainId, 16)}`, 'info');
      connectWallet(); // re-connect on new chain
    });
  }
})();
