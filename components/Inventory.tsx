
import React, { useEffect } from 'react';
import type { BlockType } from '../types';

interface InventoryProps {
  blockTypes: readonly BlockType[];
  selectedBlock: BlockType;
  onSelectBlock: (blockType: BlockType) => void;
}

const blockColors: Record<BlockType, string> = {
    grass: 'bg-green-600',
    dirt: 'bg-yellow-900',
    stone: 'bg-gray-500',
    water: 'bg-blue-500',
    wood: 'bg-yellow-700',
    leaves: 'bg-green-700',
    sand: 'bg-yellow-400',
};

export const Inventory: React.FC<InventoryProps> = ({ blockTypes, selectedBlock, onSelectBlock }) => {
  useEffect(() => {
    const handleWheel = (e: WheelEvent) => {
      const currentIndex = blockTypes.indexOf(selectedBlock);
      const direction = e.deltaY > 0 ? 1 : -1;
      const nextIndex = (currentIndex + direction + blockTypes.length) % blockTypes.length;
      onSelectBlock(blockTypes[nextIndex]);
    };

    window.addEventListener('wheel', handleWheel);
    return () => window.removeEventListener('wheel', handleWheel);
  }, [blockTypes, selectedBlock, onSelectBlock]);
  
  return (
    <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-10 flex gap-2 bg-black bg-opacity-50 p-2 rounded-lg backdrop-blur-sm border border-gray-700">
      {blockTypes.map((type) => (
        <div
          key={type}
          onClick={() => onSelectBlock(type)}
          className={`w-14 h-14 border-2 rounded-md cursor-pointer transition-all duration-200 ${
            selectedBlock === type
              ? 'border-cyan-400 scale-110 shadow-lg shadow-cyan-500/50'
              : 'border-gray-600 hover:border-cyan-300'
          } ${blockColors[type]}`}
        ></div>
      ))}
    </div>
  );
};
