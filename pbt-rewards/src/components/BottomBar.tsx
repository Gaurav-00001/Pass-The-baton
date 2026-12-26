import React from 'react';
import { Home, PlusCircle, Users, Gift } from 'lucide-react';
import type { Screen } from '../types.ts';

interface BottomBarProps {
  activeScreen: Screen;
  onNavigate: (screen: Screen) => void;
}

export const BottomBar: React.FC<BottomBarProps> = ({
  activeScreen,
  onNavigate,
}) => {
  const items: Array<{
    id: Screen;
    label: string;
    icon: React.ReactNode;
    active: boolean;
  }> = [
    {
      id: 'home',
      label: 'Home',
      icon: <Home className="h-[18px] w-[18px]" strokeWidth={2.2} />,
      active: activeScreen === 'home',
    },
    {
      id: 'addactivity',
      label: 'Log',
      icon: <PlusCircle className="h-[18px] w-[18px]" strokeWidth={2.2} />,
      active: activeScreen === 'addactivity',
    },
    {
      id: 'rewards',
      label: 'Rewards',
      icon: <Gift className="h-[18px] w-[18px]" strokeWidth={2.2} />,
      active: activeScreen === 'rewards',
    },
    {
      id: 'crew',
      label: 'Crew',
      icon: <Users className="h-[18px] w-[18px]" strokeWidth={2.2} />,
      active: activeScreen === 'crew',
    },
  ];

  return (
    <div className="pointer-events-none fixed bottom-0 left-0 right-0 z-30 flex justify-center px-4 pb-[max(14px,env(safe-area-inset-bottom))]">
      <nav
        aria-label="Primary navigation"
        className="glass-bar pointer-events-auto flex w-full max-w-[392px] items-center justify-between gap-1 rounded-[22px] p-1.5"
      >
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            aria-current={item.active ? 'page' : undefined}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-[16px] px-2 py-2.5 text-[11px] font-bold transition-all duration-150 ${
              item.active
                ? 'bg-[#B7FF00] text-[#101800] shadow-[0_6px_18px_rgba(183,255,0,0.22)]'
                : 'text-[#A4AEA5] hover:bg-white/[0.06] hover:text-[#F4F7F2]'
            }`}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
};
