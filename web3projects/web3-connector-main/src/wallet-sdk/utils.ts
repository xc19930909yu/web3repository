import { ethers } from 'ethers';

/**
 * Truncates an Ethereum address to a displayable format
 * @param address Full Ethereum address
 * @param startLength Number of characters to show at start
 * @param endLength Number of characters to show at end
 * @returns Truncated address string
 */
export const truncateAddress = (
  address: string,
  startLength = 4,
  endLength = 4
): string => {
  if (!address) return '';
  
  const start = address.substring(0, startLength + 2);
  const end = address.substring(address.length - endLength);
  
  return `${start}...${end}`;
};

/**
 * Format ETH value to readable format
 * @param value Value in wei
 * @param decimals Number of decimals to display
 * @returns Formatted ETH value with symbol
 */
export const formatEther = (
  value: string | number,
  decimals = 4
): string => {
  if (!value) return '0 ETH';
  
  const formatted = parseFloat(ethers.formatEther(value.toString()))
    .toFixed(decimals)
    .replace(/\.?0+$/, ''); // Remove trailing zeros
  
  return `${formatted} ETH`;
};

/**
 * Gets local storage value with expiry check
 * @param key Storage key
 * @returns Stored value or null if expired/not found
 */
export const getStorageItem = <T>(key: string): T | null => {
  const item = localStorage.getItem(key);
  if (!item) return null;
  
  try {
    const { value, expiry } = JSON.parse(item);
    if (expiry && new Date().getTime() > expiry) {
      localStorage.removeItem(key);
      return null;
    }
    return value as T;
  } catch (e) {
    return null;
  }
};

/**
 * Sets local storage value with optional expiry
 * @param key Storage key
 * @param value Value to store
 * @param expiryInHours Optional expiry in hours
 */
export const setStorageItem = <T>(
  key: string,
  value: T,
  expiryInHours?: number
): void => {
  const item = {
    value,
    expiry: expiryInHours
      ? new Date().getTime() + expiryInHours * 60 * 60 * 1000
      : null,
  };
  
  localStorage.setItem(key, JSON.stringify(item));
};

/**
 * Detects if MetaMask is installed
 * @returns Boolean indicating if MetaMask is available
 */
export const isMetaMaskInstalled = (): boolean => {
  return typeof window !== 'undefined' && 
    typeof window.ethereum !== 'undefined' && 
    window.ethereum.isMetaMask === true;
};

/**
 * EIP-1193 provider shape used for Coinbase Wallet detection and connection.
 * Multi-injected wallets: Coinbase may appear on `ethereum.providers[]` while another wallet is default.
 */
export type CoinbaseEip1193Provider = {
  isCoinbaseWallet?: boolean;
  /** Some Coinbase / Base builds expose this instead of `isCoinbaseWallet` on the injected handle */
  isCoinbaseBrowserWallet?: boolean;
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on: (event: string, callback: (...args: unknown[]) => void) => void;
  providers?: CoinbaseEip1193Provider[];
};

const COINBASE_WALLET_RDNS = 'com.coinbase.wallet';

function hasCoinbaseWalletMarker(p: object | undefined): boolean {
  if (!p || typeof p !== 'object') return false;
  const o = p as CoinbaseEip1193Provider;
  return o.isCoinbaseWallet === true || o.isCoinbaseBrowserWallet === true;
}

function readEthereumRoot(): CoinbaseEip1193Provider | null {
  if (typeof window === 'undefined' || !window.ethereum) {
    return null;
  }
  return window.ethereum as unknown as CoinbaseEip1193Provider;
}

function isUsableCoinbaseProvider(p: CoinbaseEip1193Provider | undefined): p is CoinbaseEip1193Provider {
  return !!p?.request && typeof p.on === 'function' && hasCoinbaseWalletMarker(p);
}

/**
 * Resolve Coinbase Wallet’s injected provider synchronously (no EIP-6963 wait).
 */
export const getCoinbaseWalletInjectedProviderSync = (): CoinbaseEip1193Provider | null => {
  const root = readEthereumRoot();
  if (!root?.request || typeof root.on !== 'function') {
    return null;
  }
  if (isUsableCoinbaseProvider(root)) {
    return root;
  }
  const { providers } = root;
  if (!Array.isArray(providers)) {
    return null;
  }
  for (const p of providers) {
    if (isUsableCoinbaseProvider(p)) {
      return p;
    }
  }
  return null;
};

/**
 * Sync scan first, then EIP-6963 discovery with timeout (covers wallets that only announce via 6963).
 */
export const resolveCoinbaseWalletInjectedProvider = async (
  timeoutMs = 800
): Promise<CoinbaseEip1193Provider | null> => {
  const immediate = getCoinbaseWalletInjectedProviderSync();
  if (immediate) {
    return immediate;
  }
  if (typeof window === 'undefined' || !window.addEventListener || !window.dispatchEvent) {
    return null;
  }
  return new Promise((resolve) => {
    let settled = false;
    const done = (provider: CoinbaseEip1193Provider | null) => {
      if (settled) return;
      settled = true;
      window.removeEventListener('eip6963:announceProvider', onAnnounce);
      clearTimeout(timer);
      resolve(provider);
    };
    const onAnnounce = (event: Event) => {
      const ce = event as CustomEvent<{
        info: { rdns?: string };
        provider: CoinbaseEip1193Provider;
      }>;
      const detail = ce.detail;
      if (!detail?.provider?.request || typeof detail.provider.on !== 'function') {
        return;
      }
      const { provider, info } = detail;
      const rdns = info?.rdns ?? '';
      if (
        hasCoinbaseWalletMarker(provider) ||
        rdns === COINBASE_WALLET_RDNS
      ) {
        done(provider as CoinbaseEip1193Provider);
      }
    };
    const timer = window.setTimeout(() => done(null), timeoutMs);
    window.addEventListener('eip6963:announceProvider', onAnnounce);
    window.dispatchEvent(new Event('eip6963:requestProvider'));
  });
};

/** Sync-only: Coinbase visible on `ethereum` or `ethereum.providers` */
export const isCoinbaseWalletInstalled = (): boolean => {
  return getCoinbaseWalletInjectedProviderSync() !== null;
};

/**
 * Detect Coinbase after EIP-6963 announcements (and longer timeout than sync-only).
 * Use this for UI so we do not treat an installed wallet as missing when only 6963 exposes it.
 */
export const isCoinbaseWalletInstalledAsync = (
  timeoutMs = 1200
): Promise<boolean> =>
  resolveCoinbaseWalletInjectedProvider(timeoutMs).then((p) => p !== null);

/**
 * Check if we're in a mobile browser
 * @returns Boolean indicating if browser is mobile
 */
export const isMobileBrowser = (): boolean => {
  return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent
  );
};

/**
 * Get network name from chain ID
 * @param chainId Ethereum chain ID
 * @returns Network name
 */
export const getNetworkName = (chainId: number): string => {
  const networks: Record<number, string> = {
    1: 'Ethereum',
    5: 'Goerli',
    11155111: 'Sepolia',
    137: 'Polygon',
    80001: 'Mumbai',
    42161: 'Arbitrum',
    10: 'Optimism',
    56: 'BSC',
    43114: 'Avalanche',
  };
  
  return networks[chainId] || `Chain ${chainId}`;
};