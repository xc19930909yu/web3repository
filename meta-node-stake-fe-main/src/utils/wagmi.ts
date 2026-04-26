import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { http } from 'viem';
import {
  sepolia,
} from 'wagmi/chains';
// from https://cloud.walletconnect.com/
const ProjectId = '0d0e1ada58e7e499623da851a1ed57ba'

export const config = getDefaultConfig({
  appName: 'Meta Node Stake',
  projectId: ProjectId,
  chains: [
    sepolia
  ],
  transports: {
    // 替换之前 不可用的 https://rpc.sepolia.org/  https://ethereum-sepolia-rpc.publicnode.com -  https://sepolia.infura.io/v3/d8ed0bd1de8242d998a1405b6932ab33 
    [sepolia.id]: http('https://sepolia.infura.io/v3/b87dc99cc3b6428e9dd7d1c2cbc27969')
  },
  ssr: true,
});

export const defaultChainId: number = sepolia.id