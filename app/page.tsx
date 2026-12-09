'use client';

import dynamic from 'next/dynamic';

const GameCanvas = dynamic(() => import('@/components/game/game-canvas'), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center min-h-screen bg-[#1a1a2e]">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-[#39FF14] font-mono mb-4">GREY FILTER</h1>
        <p className="text-[#00E5FF] font-mono">TANK EAT TANK</p>
        <div className="mt-8">
          <div className="w-8 h-8 border-2 border-[#39FF14] border-t-transparent rounded-full animate-spin mx-auto" />
        </div>
      </div>
    </div>
  ),
});

export default function Page() {
  return <GameCanvas />;
}
