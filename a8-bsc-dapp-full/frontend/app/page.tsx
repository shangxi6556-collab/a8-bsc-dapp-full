'use client';

import { useState } from 'react';
import { formatEther, parseEther } from 'viem';
import { useAccount, useBalance, useReadContract, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { ConnectButton } from '@rainbow-me/rainbowkit';
import { Ticket, Trophy, Timer, Wallet } from 'lucide-react';

// ========== 填这里！==========
const LOTTERY_ADDRESS = "0x你的A8Lottery合约地址";   // 部署后填
const MEME_ADDRESS = "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85";

const LOTTERY_ABI = [ /* 把下面这整段 ABI 直接复制你的合约编译后生成的完整 ABI */ ] as const;

export default function Home() {
  const { address, isConnected } = useAccount();
  const [amount, setAmount] = useState('1');

  const { data: round } = useReadContract({
    address: LOTTERY_ADDRESS,
    abi: LOTTERY_ABI,
    functionName: 'getCurrentRoundInfo',
  });

  const { data: pool } = useReadContract({
    address: LOTTERY_ADDRESS,
    abi: LOTTERY_ABI,
    functionName: 'getPrizePool',
  });

  const { data: balance } = useBalance({
    address,
    token: MEME_ADDRESS,
  });

  const { writeContract: approve, data: hash1 } = useWriteContract();
  const { writeContract: buy, data: hash2 } = useWriteContract();

  const { isLoading: approving } = useWaitForTransactionReceipt({ hash: hash1 });
  const { isLoading: buying } = useWaitForTransactionReceipt({ hash: hash2 });

  const cost = Number(amount) * 1000;

  return (
    <>
      <div className="min-h-screen bg-gradient-to-br from-purple-900 via-black to-pink-900">
        {/* Header */}
        <div className="container mx-auto px-4 pt-8">
          <div className="flex justify-between items-center mb-12">
            <h1 className="text-5xl md:text-7xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-yellow-400 to-pink-500">
              A8 四叶草彩票
            </h1>
            <ConnectButton />
          </div>

          {/* 奖池 + 倒计时
          <div className="grid md:grid-cols-3 gap-6 mb-12">
            <div className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 text-center">
              <Trophy className="w-12 h-12 mx-auto mb-4 text-yellow-400" />
              <p className="text-gray-300">当前奖池</p>
              <p className="text-5xl font-bold text-yellow-400">
                {(pool ? Number(formatEther(pool)) : 0).toLocaleString()} 4.MEME
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 text-center">
              <Timer className="w-12 h-12 mx-auto mb-4 text-cyan-400" />
              <p className="text-gray-300">本期结束倒计时</p>
              <p className="text-4xl font-bold">
                {round ? (() => {
                  const left = Number(round.endTime) - Date.now() / 1000;
                  if (left <= 0) return "00:00:00";
                  const h = Math.floor(left / 3600).toString().padStart(2, '0');
                  const m = Math.floor((left % 3600) / 60).toString().padStart(2, '0');
                  const s = Math.floor(left % 60).toString().padStart(2, '0');
                  return `${h}:${m}:${s}`;
                })() : "--:--:--"}
              </p>
            </div>

            <div className="bg-white/10 backdrop-blur-lg rounded-3xl p-8 text-center">
              <Ticket className="w-12 h-12 mx-auto mb-4 text-green-400" />
              <p className="text-gray-300">期号</p>
              <p className="text-5xl font-bold">#{round ? Number(round.startTime) : '-'}</p>
            </div>
          </div>

          {/* 购买卡片 */}
          {isConnected ? (
            <div className="max-w-2xl mx-auto">
              <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 shadow-2xl">
                <div className="flex items-center gap-3 mb-6">
                  <Wallet className="w-8 h-8" />
                  <div>
                    <p className="text-gray-400">4.MEME 余额</p>
                    <p className="text-2xl font-bold">
                      {balance ? Number(formatEther(balance.value)).toFixed(2) : '0.00'} 4.MEME
                    </p>
                  </div>
                </div>

                <input
                  type="number"
                  min="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value || '1')}
                  className="w-full text-center text-5xl font-bold bg-white/20 rounded-2xl py-6 mb-6 focus:outline-none"
                  placeholder="1"
                />

                <p className="text-center text-2xl mb-8">
                  总计 <span className="text-yellow-400">{cost.toLocaleString()}</span> 4.MEME
                </p>

                <div className="grid grid-cols-2 gap-4">
                  <button
                    disabled={approving || cost === 0}
                    onClick={() => approve({
                      address: MEME_ADDRESS,
                      abi: [{"inputs":[{"internalType":"address","name":"spender","type":"address"},{"internalType":"uint256","name":"amount","type":"uint256"}],"name":"approve","outputs":[{"internalType":"bool","name":"","type":"bool"}],"stateMutability":"nonpayable","type":"function"}],
                      functionName: 'approve',
                      args: [LOTTERY_ADDRESS, parseEther(cost.toString())],
                    })}
                    className="py-5 rounded-2xl bg-gradient-to-r from-orange-600 to-red-600 font-bold text-xl disabled:opacity-50"
                  >
                    {approving ? '授权中...' : '1. Approve'}
                  </button>

                  <button
                    disabled={buying}
                    onClick={() => buy({
                      address: LOTTERY_ADDRESS,
                      abi: LOTTERY_ABI,
                      functionName: 'buyTickets',
                      args: [BigInt(amount)],
                    })}
                    className="py-5 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 font-bold text-xl disabled:opacity-50"
                  >
                    {buying ? '购买中...' : '2. 立即购买'}
                  </button>
                </div>
              </div>

              <p className="text-center mt-10 text-gray-400 text-sm">
                50% 大奖 │ 45% 滚存 │ 5% 社区金库 │ Chainlink VRF 公平随机
              </p>
            </div>
          ) : (
            <div className="text-center py-20">
              <ConnectButton.Custom>
                {({ openConnectModal }) => (
                  <button onClick={openConnectModal} className="px-12 py-6 bg-gradient-to-r from-purple-600 to-pink-600 rounded-full text-2xl font-bold">
                    连接钱包开始抽奖
                  </button>
                )}
              </ConnectButton.Custom>
            </div>
          )}
        </div>
      </div>
    </>
  );
}