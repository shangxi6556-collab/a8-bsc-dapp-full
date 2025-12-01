// lib/wagmi.ts
import { getDefaultConfig } from '@rainbow-me/rainbowkit';
import { bsc } from 'wagmi/chains';

export const config = getDefaultConfig({
  appName: 'A8 四叶草彩票',
  projectId: 'YOUR_WALLET_CONNECT_ID', // 去 https://cloud.walletconnect.com 免费注册一个
  chains: [bsc],
  ssr: true,
});