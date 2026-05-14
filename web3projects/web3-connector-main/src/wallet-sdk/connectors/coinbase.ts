import { Wallet } from '../types';
import { ethers } from 'ethers';
import {
  resolveCoinbaseWalletInjectedProvider,
  isCoinbaseWalletInstalledAsync,
} from '../utils';

const COINBASE_RESOLVE_TIMEOUT_MS = 1200;

const coinbaseInstalledAsync = (): Promise<boolean> =>
  isCoinbaseWalletInstalledAsync(COINBASE_RESOLVE_TIMEOUT_MS);

/**
 * Coinbase connector resolves the EIP-1193 instance via:
 * 1) `window.ethereum` when it is Coinbase, 2) `ethereum.providers[]` when another wallet is default,
 * 3) EIP-6963 announce as fallback. Events are bound to that instance (not `BrowserProvider`).
 */
const connectCoinbaseWallet = async (): Promise<any> => {
  try {
    const injected = await resolveCoinbaseWalletInjectedProvider(
      COINBASE_RESOLVE_TIMEOUT_MS
    );

    if (!injected) {
      throw new Error('Coinbase Wallet is not installed');
    }

    const accounts = await injected.request({
      method: 'eth_requestAccounts',
    });

    if (!Array.isArray(accounts) || accounts.length === 0) {
      throw new Error('No accounts found');
    }

    const provider = new ethers.BrowserProvider(injected);
    const signer = await provider.getSigner();
    const address = await signer.getAddress();
    const { chainId } = await provider.getNetwork();

    injected.on('accountsChanged', (newAccounts: string[]) => {
      if (newAccounts.length === 0) {
        window.dispatchEvent(new CustomEvent('wallet_disconnected'));
      } else {
        window.dispatchEvent(
          new CustomEvent('wallet_accountsChanged', {
            detail: { accounts: newAccounts },
          })
        );
      }
    });

    injected.on('chainChanged', (chainIdHex: string) => {
      const newChainId = parseInt(chainIdHex, 16);
      window.dispatchEvent(
        new CustomEvent('wallet_chainChanged', {
          detail: { chainId: newChainId },
        })
      );
    });

    return {
      provider,
      signer,
      address,
      chainId,
    };
  } catch (error) {
    console.error('Coinbase Wallet connection error:', error);
    throw error;
  }
};

export const coinbaseWallet: Wallet = {
  id: 'coinbase',
  name: 'Coinbase Wallet',
  icon: () => null, // This will be replaced with the actual icon component
  connector: connectCoinbaseWallet,
  isInstalledAsync: coinbaseInstalledAsync,
  description: 'Connect to Coinbase Wallet',
  downloadUrl: 'https://www.coinbase.com/wallet',
};

export default coinbaseWallet;
